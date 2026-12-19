---
type: concept
status: draft
sources: ["[[src 2026-12-15 postgresql server and operations]]", "[[src 2026-12-15 sql language and queries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [senior]
aliases: []
tags: [postgresql, enriched, concept]
---

# PostgreSQL MVCC and Snapshots

> [!abstract] Job Board
> A recruiter sees six applications and exports seven inside the same transaction.[^lab19]

## Why a second read changed

Multiversion concurrency control (MVCC) keeps row versions so ordinary reads can use a snapshot of committed data while writers work. At Read Committed each statement takes a new snapshot. The session also sees its own earlier changes.

A reads six, B inserts and commits, then A reads again. At Read Committed A sees seven. At Repeatable Read A sees six if its first query preceded B. BEGIN alone does not fix that snapshot. PostgreSQL treats Read Uncommitted like Read Committed.

### The writer exception
An UPDATE can find an old qualifying version and wait for its writer. At Read Committed it rechecks the predicate against the committed replacement. A guarded close can therefore affect zero rows. At Repeatable Read a concurrent change to the target since the snapshot can instead abort the transaction with 40001.[^lab19]

**Pattern** · Compare snapshot identifiers inside a stable report. Save the example as `postgresql-mvcc-and-snapshots.sql` and run it in a fresh scratch session.

```sql
-- Compare snapshot identifiers inside a stable report.
BEGIN ISOLATION LEVEL REPEATABLE READ;
SELECT pg_current_snapshot();
SELECT pg_current_snapshot();
ROLLBACK;
```

**Read the result** · The two snapshots agree. For a two-session test, insert a job in B between A’s counts and commit B. Compare counts under both levels. Keep long exports bounded because their snapshots can delay cleanup.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1).

## Two connections, one decision

```mermaid
sequenceDiagram
  participant A as Recruiter A
  participant B as Recruiter B
  A->>A: Count offers, zero
  B->>B: Count offers, zero
  A->>A: Offer row 1 and commit
  B->>B: Count again, then act on original decision
```
*The second count observes a newer commit only at Read Committed in this test.*[^lab19]

> [!ai] Two-session result · PostgreSQL 19.0
> Both sessions read zero offers in an unconstrained two-row table. After A committed, B’s second count was 1 at Read Committed and 0 at Repeatable Read and Serializable. B deliberately acted on the original decision in all three runs. See [[PostgreSQL Serializable Transactions and Retries#Reproduce write skew]].

## Check yourself

> [!question]- What does an MVCC snapshot decide?
> Which versions are visible to a statement. An ordinary reader can see an older committed version while a writer works.

> [!question]- Why might raising isolation break an edit that previously waited successfully?
> Repeatable Read cannot silently adopt a target version changed since its snapshot. Handle 40001 by reconsidering the transaction.

## Related

[[SQL Transactions and Isolation]] · [[PostgreSQL Vacuum and Freezing]]

[^lab19]: [[src 2026-12-15 postgresql server and operations]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] PostgreSQL · 1 of 21
> [[_PostgreSQL|← Previous]] · [[_PostgreSQL|Topic map]] · [[PostgreSQL Serializable Transactions and Retries|Next → Serializable Transactions and Retries]]
