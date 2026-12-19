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
aliases: [CAP theorem, PACELC, Consistency models, Linearizability, Eventual consistency, Read your writes]
tags: [system-design, consistency, distributed-systems, cap]
---

# System Design Consistency and CAP

> [!abstract] In one breath
> As soon as data has copies (replicas, caches, a search index), readers can see different versions. A **consistency model** says which versions a reader is allowed to see. **CAP** says that during a network partition you must pick between strict consistency and availability; **PACELC** adds that even without a partition, you trade consistency against latency.

## The story

An employer changes a job's salary from "€60k" to "€70k", clicks Save, and the page reloads showing **€60k**.
The write went to the Postgres primary; the reload read from a replica 200 ms behind. Nothing crashed, yet the employer thinks the save failed and edits again.
Meanwhile, a candidate seeing the old salary for a few seconds is harmless. Same data, two different consistency needs.

## The picture

```mermaid
flowchart TD
  Q{"Network partition<br/>between replicas?"}
  Q -->|"yes (P)"| PA["Choose:<br/>Availability: answer, maybe stale<br/>or Consistency: refuse or wait"]
  Q -->|"no: Else (E)"| EL["Choose:<br/>Latency: answer from the nearest copy<br/>or Consistency: coordinate first"]
```
*PACELC: if Partition, trade A vs C; Else, trade L vs C. CAP only covers the top branch.*[^1]

## How it works

### 1. Consistency models, strongest to weakest (the ones you'll meet)

| Model | Promise | Job board use |
|---|---|---|
| **Linearizable** | every operation appears to happen at one instant, in real-time order[^2] | the "is this job still open?" check before accepting an application |
| **Serializable** | "transactions appear to have occurred in some total order"[^2] | moving an application `reviewing → offer` exactly once |
| **Read your writes** | a process that wrote *w* then reads sees *w*'s effects[^3] | the employer sees their own edit |
| **Eventual** | if writes stop, copies converge (no timing promise) | search results, view counts, the CDN copy |

Linearizability, informally: "If operation B started after operation A successfully completed, then operation B must see the system in the same state as it was on completion of operation A, or a newer state."[^4]

> [!tip] Read your writes covers only your own writes
> Jepsen stresses it "does not apply to operations performed by *different* processes".[^3] The employer sees their edit; a candidate may still see the old salary. For the job board, that's exactly right.

### 2. CAP, stated precisely
Martin Kleppmann's reading of the proof:[^4]
- **C** means *linearizability*, which "has got nothing to do with the C in ACID".
- **A** means "every request received by a non-failing [database] node in the system must result in a [non-error] response".
- **P**, partition tolerance, just means the network "may delay or drop messages". Every real network does, so P isn't optional.

So the real choice is: **when the network splits, does a cut-off replica keep answering (stale) or refuse?**

**In the job board:** two regions with async replication, and the link between them drops.
- Keep both writable → both stay available, but the copies diverge: not linearizable.
- Send all writes to the leader region → linearizable, but the other region must refuse writes: not CAP-available.[^4]

### 3. What CAP doesn't tell you
Kleppmann lists the gaps: CAP models "a single, read-write register", considers only partitions (not crashes or full disks), and "says nothing about latency".[^4]
His opinion: "The CAP theorem is too simplistic and too widely misunderstood to be of much use for characterizing systems."[^4]

### 4. PACELC: the everyday trade-off
Daniel Abadi: "if there is a partition (P), how does the system trade off availability and consistency (A and C); else (E), when the system is running normally … how does the system trade off latency (L) and consistency (C)?"[^1]
Partitions are rare; the latency/consistency trade-off is "present at all times during system operation".[^1]

**In the job board,** every day, without any failure:
- Read from the nearest replica → fast (L), maybe stale.
- Read from the primary → consistent (C), slower and more load on one box.

### 5. Getting read-your-writes on top of async replicas
**Pattern:** after a user writes, route *that user's* reads to the primary for a short window.

**In the job board** (`apps/api/src/db/pick-pool.ts`)
```ts
// after a write, remember "this user wrote at t"; for ~5 s, read from the primary
const recentWriters = new Map<string, number>()          // userId → time of last write

export function markWrote(userId: string, now = Date.now()) {
  recentWriters.set(userId, now)
}
export function poolFor(userId: string, now = Date.now()): "primary" | "replica" {
  const t = recentWriters.get(userId)
  return t !== undefined && now - t < 5_000 ? "primary" : "replica"  // 5 s > the replica lag we measure
}
```
The 5 s window is our pick: it must exceed the replica lag you observe in monitoring.

> [!ai] Added context, not from a source
> With many API servers, keep the "wrote at" marker where every server can see it: a cookie on the user's browser works well and needs no shared store. Postgres exposes replay progress on a standby (`pg_last_wal_replay_lsn()`, the `pg_stat_wal_receiver` view), so the window can be based on measured lag.

## Use it when / skip it when

| Pay for strong consistency when | Accept eventual consistency when |
|---|---|
| money, inventory, "exactly one offer", unique usernames | feeds, search, counters, recommendations |
| a stale read causes a wrong **action** | a stale read only causes a slightly old **view** |

## Gotchas

> [!warning] "We're CP" or "we're AP" says almost nothing
> Many systems are "neither linearizable nor CAP-available", for example a single-leader DB with async replicas.[^4] Ask the precise question: which consistency model, under which failure, at what latency?

> [!warning] Caches and search indexes are replicas too
> A Redis copy or a search index is just another eventually consistent replica. Your read-your-writes fix must cover them too, or the employer's edit "vanishes" from search.

## Check yourself

> [!question]- What does "C" in CAP mean, and how is it different from the C in ACID?
> Linearizability (one-copy, real-time order). ACID's C is about transactions keeping invariants (constraints). They're unrelated.

> [!question]- Why does PACELC matter more day to day than CAP?
> Partitions are rare, but every read on a replicated system picks between latency and consistency, all the time.

> [!question]- Which model does an employer viewing their own edit need?
> Read your writes. Other users can stay eventually consistent.

> [!ai] Verified (2026-11-29, TypeScript 7.0.2)
> `pick-pool.ts` passes `tsc --strict`, and a `node:test` test confirmed `primary` within 5 s of `markWrote`, `replica` after it and for other users (with an injected time). `pg_last_wal_replay_lsn` appears in the PostgreSQL 19 replication docs (26.2.5); the lag-window idea itself is ours.

## Related

[[System Design Databases and Sharding]] · [[System Design Caching and CDNs]] · [[System Design Search]] · [[_PostgreSQL|PostgreSQL]]

[^1]: [[src 2026-11-29 system-design docs]]: Abadi, "Consistency Tradeoffs in Modern Distributed Database System Design" (PACELC section)
[^2]: [[src 2026-11-29 system-design docs]]: Jepsen, consistency models (Linearizable, Serializable)
[^3]: [[src 2026-11-29 system-design docs]]: Jepsen, Read Your Writes
[^4]: [[src 2026-11-29 system-design docs]]: Kleppmann, "Please stop calling databases CP or AP" (CAP definitions, linearizability, partition example)

> [!lesson-nav] System Design · 6 of 13
> [[System Design Databases and Sharding|← Previous]] · [[_System Design|Topic map]] · [[System Design Queues and Events|Next → Queues and Events]]
