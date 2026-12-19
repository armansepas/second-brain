---
type: concept
status: draft
sources: ["[[src 2026-12-15 sql language and queries]]", "[[src 2026-11-29 sql docs]]"]
created: 2026-11-29
updated: 2026-12-15
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [transaction, BEGIN, COMMIT, ROLLBACK, SAVEPOINT, isolation level, SERIALIZABLE, READ COMMITTED, write skew, SELECT FOR UPDATE]
tags: [enriched, sql, transactions, concurrency, postgresql, drizzle]
---

# SQL Transactions and Isolation

> [!abstract] In one breath
> A **transaction** groups statements into one all-or-nothing unit. Its **isolation level** decides how much concurrent transactions can see of each other.
> PostgreSQL defaults to Read Committed. Stronger levels prevent more anomalies, but you must be ready to **retry**.

## The story

Applying to a job writes an `applications` row **and** its `application_experiences` rows. If the second insert fails, a half-written application must not stay behind.
Separately, two recruiters open job 1 at the same moment. Each checks "no offer yet" and makes an offer to a different candidate. The rule "one offer per job" is now broken, even though each recruiter checked it.
The first problem is **atomicity**, the second **isolation**.

## The picture

```mermaid
sequenceDiagram
  participant A as Recruiter A
  participant DB as PostgreSQL
  participant B as Recruiter B
  A->>DB: BEGIN, count offers for job 1
  DB-->>A: 0
  B->>DB: BEGIN, count offers for job 1
  DB-->>B: 0
  A->>DB: UPDATE application 1 → offer
  B->>DB: UPDATE application 5 → offer
  A->>DB: COMMIT ✅
  B->>DB: COMMIT
  Note over DB: READ COMMITTED / REPEATABLE READ → ✅ 2 offers (rule broken)<br/>SERIALIZABLE → ❌ 40001, retry
```
*A **write skew**: two transactions read the same fact, then write different rows based on it. Real outcome per level, from a scripted run.*[^1]

## How it works

### 1. BEGIN … COMMIT / ROLLBACK
"The essential point of a transaction is that it bundles multiple steps into a single, all-or-nothing operation." Other sessions don't see its changes until it commits, then see them all at once.[^2]

**Pattern**
```sql
START TRANSACTION;    -- standard; PostgreSQL's BEGIN means the same
...statements...
COMMIT;               -- or ROLLBACK to discard everything
```
[^3]

**In the job board:** submit an application with its experience
```sql
BEGIN;
INSERT INTO applications (job_id, user_id, name, email)
VALUES (2, 2, 'Omid', 'omid@example.com') RETURNING id;          -- RETURNING: PostgreSQL extension
INSERT INTO application_experiences (application_id, company, role, start_date, end_date)
VALUES (8, 'DataCo', 'Data Engineer', '2021-05-01', '2020-01-01'); -- end before start!
-- ERROR:  new row … violates check constraint "experience_dates"
SELECT 1;
-- ERROR:  current transaction is aborted, commands ignored until end of transaction block
ROLLBACK;
-- the application row from the first INSERT is gone too (verified: 0 rows)
```
After an error, the transaction is **aborted** and only accepts `ROLLBACK`.[^2] Without `BEGIN`, every statement is its own transaction.[^2]

### 2. Savepoints: undo part of a transaction
```sql
BEGIN;
INSERT INTO saved_jobs (user_id, job_id) VALUES (3, 2);
SAVEPOINT before_dup;
INSERT INTO saved_jobs (user_id, job_id) VALUES (3, 1);   -- duplicate → error
ROLLBACK TO SAVEPOINT before_dup;                         -- undo only that part
INSERT INTO saved_jobs (user_id, job_id) VALUES (3, 4);
COMMIT;                                                   -- job 2 and job 4 saved (verified)
```
[^2]

### 3. Isolation levels
The standard defines four levels by which **phenomena** they forbid:[^1]

- **dirty read:** you see another transaction's *uncommitted* data
- **nonrepeatable read:** you re-read a row and it changed, because someone committed in between
- **phantom read:** you re-run a query and the *set* of matching rows changed
- **serialization anomaly:** the combined result matches no one-at-a-time order (the write skew above)

| Level | Dirty | Nonrepeatable | Phantom | Serialization anomaly |
|---|---|---|---|---|
| Read uncommitted | allowed, **not in PostgreSQL** | possible | possible | possible |
| **Read committed** (PostgreSQL default) | — | possible | possible | possible |
| Repeatable read | — | — | allowed, **not in PostgreSQL** | possible |
| Serializable (standard's default) | — | — | — | — |

[^1][^4]

**PostgreSQL specifics:** it accepts all four names but implements three, because Read Uncommitted behaves like Read Committed. Its Repeatable Read is *snapshot isolation*, so it also prevents phantoms.[^1]

| Level in PostgreSQL | What one transaction sees |
|---|---|
| Read Committed | each **statement** sees data committed before that statement started[^5] |
| Repeatable Read | the whole transaction sees one snapshot, from its first statement; conflicting updates fail[^6] |
| Serializable | like Repeatable Read, plus monitoring that aborts transactions that couldn't have run in some serial order[^7] |

```sql
START TRANSACTION ISOLATION LEVEL SERIALIZABLE;   -- or: SET TRANSACTION ISOLATION LEVEL … as the first statement
```

### 4. Retry on serialization failure
Repeatable Read and Serializable can fail with SQLSTATE **`40001`** (`serialization_failure`). Retry the **whole** transaction, including the reads and logic that chose what to write. PostgreSQL has no automatic retry.[^8]
Deadlocks (`40P01`) are often worth retrying too.[^8]

```ts
// apps/api/src/lib/withRetry.ts: retry the whole unit of work on 40001
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function withRetry<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try { return await db.transaction(work, { isolationLevel: "serializable" }) }   // work re-runs from its first read
    catch (e) { if ((e as any).cause?.code !== "40001" || attempt === 5) throw e }   // retry only serialization failures
  }
}
```

Real run: two concurrent offers on job 1 through this loop. One failed once with `DrizzleQueryError`, whose `cause.code` was `40001`. On the retry it saw the other offer and skipped, so job 1 ended with exactly 1 offer.

> [!ai] Added context, not from a source
> The loop is this topic's own code, not from the docs. The 5-attempt cap is a choice. `cause.code` is how drizzle-orm 1.0.0-rc.6 with node-postgres exposed the SQLSTATE in this run; other drivers may differ.

### 5. Three ways to protect "one offer per job"
Each was run against the real database:

| Fix | How | Result |
|---|---|---|
| **SERIALIZABLE** | both recruiters run at Serializable | B fails: `40001 could not serialize access due to read/write dependencies among transactions`; 1 offer |
| **lock the parent row** | `SELECT … FROM jobs WHERE id = 1 FOR UPDATE` first, at Read Committed | B waits for A, then sees 1 offer and stops; 1 offer |
| **a constraint** | `CREATE UNIQUE INDEX … ON applications (job_id) WHERE status = 'offer'` | B's update waits, then fails `23505 duplicate key`; 1 offer |

The constraint is the strongest: it holds for every writer and needs no isolation discipline. `FOR UPDATE` is a **PostgreSQL** extension in plain `SELECT`s; the standard only allows it with cursors.[^9]

## Drizzle mirror

```ts
// apps/api/src/applications/submit.ts
await db.transaction(async (tx) => {
  await tx.update(applications).set({ status: "offer" }).where(eq(applications.id, 1));
  const [{ n }] = await tx.select({ n: count() }).from(applications)
    .where(and(eq(applications.jobId, 1), eq(applications.status, "offer")));
  if (n > 1) tx.rollback();                        // throws → whole transaction rolled back
}, { isolationLevel: "serializable" });            // also: accessMode, deferrable
```
Nested `tx.transaction(...)` calls become **savepoints**.[^10] A thrown error rolls back too: application 1 stayed `reviewing` after the demo threw (real run).

## Gotchas

> [!warning] Sequences ignore ROLLBACK
> Identity and `serial` counters aren't rolled back, so ids have gaps.[^1] The rolled-back application above still used id 8.

> [!warning] Long transactions hold locks
> A transaction keeps its locks until it ends.[^11] An open transaction that read `jobs` blocks an `ALTER TABLE jobs` (see [[SQL Migrations]]). Keep transactions short, and never wait for user input inside one.

## Distinguish stale decisions from lost writes

#level/senior Two sessions can read the same draft and both decide to publish. A single conditional update protects one row. Two separate rows can each pass a local check and jointly violate a shared limit. This is write skew. Protect the predicate with a constraint, a common locked parent or serializable transactions with whole-unit retries.[^lab19]

**PostgreSQL 19.0 example** · The version check turns a stale edit into a detectable miss. Save the example as `sql-transactions-and-isolation.sql` and run it in a fresh scratch session.

```sql
-- The version check turns a stale edit into a detectable miss.
CREATE TEMP TABLE jobs(id int PRIMARY KEY,revision int);
INSERT INTO jobs VALUES (1,3);
UPDATE jobs SET revision=revision+1 WHERE id=1 AND revision=3 RETURNING revision;
UPDATE jobs SET revision=revision+1 WHERE id=1 AND revision=3 RETURNING revision;
```

**Read the result** · Only the first edit returns 4. On a miss reload and reconsider the operation. Replacing the expected version blindly can overwrite another decision.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). The fixture is independent of the full Job Board seed.

See [[SQL Data Modification]].

## Check yourself

> [!question]- What does PostgreSQL do with `READ UNCOMMITTED`?
> It accepts the name, but the transaction behaves like Read Committed. Dirty reads never happen.

> [!question]- Both recruiters checked "no offers yet" and both committed an offer. Which levels allow that?
> Read Committed and Repeatable Read. Only Serializable detects this write skew and aborts one transaction with 40001.

> [!question]- Your transaction failed with 40001. What do you retry?
> The whole transaction, from its first read, because the decision was based on data that changed.

> [!ai] Verified (2026-11-29, PostgreSQL 19.0, psycopg 3.3.9, drizzle-orm 1.0.0-rc.6)
> The aborted-transaction, savepoint and default-isolation outputs are real psql output. The write-skew table comes from a Python script with two real connections: Read Committed and Repeatable Read both ended with 2 offers, Serializable raised 40001 and ended with 1. `FOR UPDATE` blocking was confirmed with `lock_timeout` (`55P03`), and the partial unique index raised `23505` after B waited about 1 s. The Drizzle transaction and the retry loop type-check and ran against the seeded database.

## Related

[[SQL Constraints]] · [[SQL Indexes]] (partial unique index) · [[SQL Migrations]] · [[_PostgreSQL|PostgreSQL]] (MVCC, locks) · [[_Node Backend|Node Backend]] · [[src 2026-11-29 sql docs|Drizzle ORM sources]]

[^1]: [[src 2026-11-29 sql docs]]: postgres `mvcc` (Transaction Isolation: phenomena, levels table, sequence note)
[^2]: [[src 2026-11-29 sql docs]]: postgres `advanced` (tutorial: Transactions, savepoints, aborted state)
[^3]: [[src 2026-11-29 sql docs]]: postgres `BEGIN` (Compatibility)
[^4]: [[src 2026-11-29 sql docs]]: postgres `SET TRANSACTION` (Compatibility: SERIALIZABLE is the standard's default)
[^5]: [[src 2026-11-29 sql docs]]: postgres `mvcc` (Read Committed Isolation Level)
[^6]: [[src 2026-11-29 sql docs]]: postgres `mvcc` (Repeatable Read Isolation Level)
[^7]: [[src 2026-11-29 sql docs]]: postgres `mvcc` (Serializable Isolation Level)
[^8]: [[src 2026-11-29 sql docs]]: postgres `mvcc` (Serialization Failure Handling)
[^9]: [[src 2026-11-29 sql docs]]: postgres `SELECT` (Compatibility: FOR UPDATE)
[^10]: [[src 2026-11-29 sql docs]]: drizzle `pg/transactions`
[^11]: [[src 2026-11-29 sql docs]]: postgres `mvcc` (Table-Level Locks: held until end of transaction)

[^lab19]: [[src 2026-12-15 sql language and queries]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] SQL · 16 of 20
> [[SQL Indexes|← Previous]] · [[_SQL|Topic map]] · [[SQL Data Modification|Next → Data Modification]]
