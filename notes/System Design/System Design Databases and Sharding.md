---
type: concept
status: draft
sources: ["[[src 2026-11-29 system-design docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2028-11-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [SQL vs NoSQL, Replication, Read replicas, Partitioning, Sharding, Consistent hashing, Database indexes]
tags: [system-design, databases, replication, sharding, postgresql]
---

# System Design Databases and Sharding

> [!abstract] In one breath
> One database grows in four steps, cheapest first: **index** the hot queries, add **read replicas** for read load, **partition** big tables inside one server, and only then **shard** (split data across servers). SQL vs NoSQL is a choice about data model and access patterns, not about "scale" alone.

## The story

The job board has ~1 GB of open jobs, ~180 GB of applications per year, and about 600 reads per write ([[System Design Requirements and Estimates]]).
The first slowdown is boring: "open jobs for company 42" scans 200,000 rows.
Later, read traffic outgrows one box, and years of applications make deletes and vacuums slow. Each problem has a different fix.

## The picture

```mermaid
flowchart TD
  S["Slow or overloaded database"] --> Q1{"Slow queries?"}
  Q1 -->|"yes"| IDX["1. Add the right index"]
  Q1 -->|"no"| Q2{"Too many reads?"}
  Q2 -->|"yes"| REP["2. Read replicas + cache"]
  Q2 -->|"no"| Q3{"One table huge?<br/>bigger than RAM"}
  Q3 -->|"yes"| PART["3. Partition inside one server"]
  Q3 -->|"no"| Q4{"Writes or data exceed<br/>one primary?"}
  Q4 -->|"yes"| SH["4. Shard across servers"]
  Q4 -->|"no"| UP["Scale the box up"]
```
*Each step is more expensive to undo than the one before. Stop at the first one that fixes the measured problem.*[^1]

## How it works

### 1. SQL vs NoSQL

| | Relational (PostgreSQL) | Key-value / document NoSQL (e.g. DynamoDB) |
|---|---|---|
| Data model | "well-defined schema", normalized tables, relationships[^2] | "schemaless" apart from the primary key[^2] |
| Queries | ad hoc SQL, joins | designed up front around known access patterns |
| Scaling | "easiest to scale up with faster hardware"[^2] | "designed to scale out using distributed clusters"[^2] |
| Fits the job board? | **yes**: jobs ↔ companies ↔ applications are relational, filters are ad hoc | for one narrow, huge, key-based workload (e.g. view counters) |

> [!ai] Added context, not from a source
> "NoSQL scales, SQL doesn't" is a myth with a grain of truth. The real trade: NoSQL makes you pick the partition key and access patterns up front, and in return spreads load automatically. Postgres keeps queries flexible and asks you to shard by hand if you ever need to. At ~1 write/s, the job board never gets near that point.

### 2. Indexes
Without an index the database must "scan the entire table, row by row".[^3] An index is the book's index at the back: look up the term, jump to the page.

**In the job board** (`packages/db/migrations/0005_jobs_company_idx.sql`)
```sql
-- the hot query: a company's open jobs, newest first
CREATE INDEX jobs_company_open_idx
  ON jobs (company_id, posted_at DESC)   -- equality column first, then the sort column
  WHERE status = 'open';                 -- partial index: closed jobs aren't indexed at all
```
On 200,000 rows the plan went from `Parallel Seq Scan` + `Sort` to `Index Scan using jobs_company_open_idx`.

Indexes cost writes: the system "has to keep it synchronized with the table", so unused ones "should be removed".[^3]

### 3. Replication
A **replica** (standby) is a copy that replays the primary's write-ahead log (WAL, the change journal every write goes to first).[^4]

```mermaid
sequenceDiagram
  participant App as API server
  participant P as Primary
  participant R as Replica
  App->>P: INSERT application (commit)
  P-->>App: OK (async: doesn't wait for R)
  P--)R: stream WAL
  App->>R: SELECT my applications
  R-->>App: may miss the row for a moment (lag)
```
*Asynchronous replication answers fast, but a read on the replica can be slightly behind.*[^4]

| Mode | Commit waits for | Risk |
|---|---|---|
| async (PostgreSQL default) | primary only | on primary crash, recent commits "may not have been replicated … causing data loss"[^4] |
| sync | WAL written on primary **and** standby[^4] | every commit is slower; a stuck standby stalls writes |

Replicas scale **reads** and give failover. They don't scale writes: every replica replays every write. Reading your own write from a lagging replica is the classic bug; see [[System Design Consistency and CAP]].

### 4. Partitioning (inside one server)
**Partitioning** splits "what is logically one large table into smaller physical pieces".[^5] Postgres supports range, list and hash partitioning.[^5]

**In the job board** (`packages/db/migrations/0012_applications_partitioned.sql`)
```sql
CREATE TABLE applications (
  id         bigint GENERATED ALWAYS AS IDENTITY,
  job_id     bigint NOT NULL,
  user_id    bigint NOT NULL,
  created_at timestamptz NOT NULL,
  PRIMARY KEY (id, created_at)      -- must include the partition key
) PARTITION BY RANGE (created_at);
CREATE TABLE applications_2026_11 PARTITION OF applications
  FOR VALUES FROM ('2026-11-01') TO ('2026-12-01');   -- one partition per month
```
A query for November reads only `applications_2026_11` (partition pruning). Dropping a whole old month with `DROP TABLE` or `DETACH PARTITION` "is far faster than a bulk operation".[^5]

The docs' rule of thumb: partition when "the size of the table should exceed the physical memory of the database server".[^5]

### 5. Sharding (across servers)
**Sharding** means each server owns a slice of the rows: "Each set can be modified by only one server".[^6] The **shard key** decides the slice.

| Shard key for applications | Spread | Problem |
|---|---|---|
| `created_at` (range) | bad | every new write hits the newest shard: a **hot partition**[^7] |
| `company_id` (hash) | good, if no giant company | one employer's dashboard stays on one shard |
| `user_id` (hash) | good | an employer's "all applications" query hits every shard |

DynamoDB's guide rates "item creation date, rounded" as a **bad** partition key and "user ID, where the application has many users" as **good**.[^7]

**Consistent hashing:** with plain `hash(key) mod N`, changing N moves almost every key. Consistent hashing puts shards on a ring, so adding a node "only affects its immediate neighbors".[^8] **Virtual nodes** (many ring points per server) even out the spread.[^8]

**Pattern** (`packages/db/src/shard-ring.ts`)
```ts
add(shard: string) {
  for (let i = 0; i < this.vnodes; i++)
    this.points.push({ pos: h(`${shard}#${i}`), shard })   // 100 points per shard on a 32-bit ring
  this.points.sort((a, b) => a.pos - b.pos)
}
shardFor(key: string) {
  const k = h(key)
  return (this.points.find((pt) => pt.pos >= k) ?? this.points[0]).shard  // first point clockwise
}
```
Growing 4 → 5 shards over 100,000 company IDs moved **20.3 %** of keys on the ring, vs **80.1 %** with `mod N`. The ideal is 1/5 = 20 %.

> [!example]- `packages/db/src/shard-ring.ts`: the full ring
> ```ts
> import { createHash } from "node:crypto"
>
> // 32-bit position on the ring from a stable hash (md5 is fine: we need spread, not security)
> const h = (s: string) => createHash("md5").update(s).digest().readUInt32BE(0)
>
> export class HashRing {
>   private points: { pos: number; shard: string }[] = []
>   private vnodes: number
>   constructor(shards: string[], vnodes = 100) {
>     this.vnodes = vnodes                 // more virtual nodes → more even spread
>     for (const s of shards) this.add(s)
>   }
>   add(shard: string) {
>     for (let i = 0; i < this.vnodes; i++) this.points.push({ pos: h(`${shard}#${i}`), shard })
>     this.points.sort((a, b) => a.pos - b.pos)
>   }
>   shardFor(key: string): string {
>     const k = h(key)
>     // linear scan keeps the example short; use binary search in real code
>     const p = this.points.find((pt) => pt.pos >= k) ?? this.points[0]
>     return p.shard
>   }
> }
>
> // the naive alternative: changing n remaps almost every key
> export const modShard = (key: string, n: number) => `shard-${h(key) % n}`
> ```

## Gotchas

> [!warning] Sharding is a one-way door
> Cross-shard joins, transactions and unique constraints become your problem. Even inside one server, a partitioned table's unique key must include the partition key, because each partition's index only enforces uniqueness "within their own partitions".[^5] Exhaust indexes, replicas, caching and partitioning first.

> [!warning] Replica lag after a write
> "Submit application → redirect to My applications" can read from a replica that hasn't seen the row. Route a user's reads to the primary for a short time after they write.

## Check yourself

> [!question]- Replicas or shards for a 600:1 read-heavy job board?
> Replicas (plus caching). They multiply read capacity. Shards are for when writes or data size exceed one primary.

> [!question]- Why is `created_at` a bad shard key but a good partition key?
> As a shard key, all new writes land on one server (hot shard). As a partition key inside one server, it makes dropping old months cheap, and the server handles all writes anyway.

> [!question]- What does consistent hashing buy over `mod N`?
> Adding or removing a node moves only ~1/N of keys, not nearly all of them.

> [!ai] Verified (2026-11-29, PostgreSQL 19.0, Node 24.22.3, TypeScript 7.0.2)
> SQL ran on a scratch database with 200,000 generated jobs: `EXPLAIN` showed the Seq Scan → Index Scan change. Inserts routed to the right monthly partition; a November query scanned only `applications_2026_11`. A PK without `created_at` failed with "PRIMARY KEY constraint on partitioned table must include all partitioning columns". The ring passes `tsc --strict`, and the 20.3 % / 80.1 % figures are real output.

## Related

[[_PostgreSQL|PostgreSQL]] · [[_SQL|SQL]] · [[_Drizzle ORM|Drizzle ORM]] · [[System Design Consistency and CAP]] · [[System Design Search]] · [[System Design Caching and CDNs]]

[^1]: [[src 2026-11-29 system-design docs]]: PostgreSQL docs 11.1, 26.1, 26.2, 5.13 (order of steps is our synthesis)
[^2]: [[src 2026-11-29 system-design docs]]: DynamoDB docs, "Choosing between relational (SQL) and NoSQL"
[^3]: [[src 2026-11-29 system-design docs]]: PostgreSQL docs 11.1 (Indexes: Introduction)
[^4]: [[src 2026-11-29 system-design docs]]: PostgreSQL docs 26.1, 26.2.5 (streaming replication), 26.2.8 (synchronous replication)
[^5]: [[src 2026-11-29 system-design docs]]: PostgreSQL docs 5.13 (Table Partitioning: overview, declarative partitioning, limitations)
[^6]: [[src 2026-11-29 system-design docs]]: PostgreSQL docs 26.1 (Data Partitioning)
[^7]: [[src 2026-11-29 system-design docs]]: DynamoDB docs, "Designing partition keys to distribute your workload"
[^8]: [[src 2026-11-29 system-design docs]]: Dynamo paper §4.2 (Partitioning)

> [!lesson-nav] System Design · 5 of 13
> [[System Design Caching and CDNs|← Previous]] · [[_System Design|Topic map]] · [[System Design Consistency and CAP|Next → Consistency and CAP]]
