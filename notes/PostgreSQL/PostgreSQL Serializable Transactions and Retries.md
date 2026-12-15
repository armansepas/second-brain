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

# PostgreSQL Serializable Transactions and Retries

> [!abstract] Job Board
> Two recruiters each see no offer and promote different applications.[^lab19]

## Prove the invariant under contention

Even a stable snapshot lets each transaction miss the other’s write. This write skew breaks the one-offer rule without overwriting the same row.

Use a partial unique index for a simple per-job maximum of one. For a cross-row budget that cannot be expressed this way, have every participating transaction use Serializable. PostgreSQL tracks read/write dependencies with nonblocking predicate locks and may cancel a transaction when it cannot prove a serial order.



### Retry boundary
At SQLSTATE 40001 discard the result, roll back and rerun every read, decision and write in a fresh transaction. Commit can be the failing step. Bound retries and defer irreversible actions until the result is durable. A 23505 unique violation can be a genuine duplicate, so classify it against the business key.[^lab19]

**Pattern** · The index is the final authority even for other writers. Run `postgresql-serializable-transactions-and-retries.sql` in a fresh scratch session.

```sql
-- The index is the final authority even for other writers.
CREATE TEMP TABLE applications(id int PRIMARY KEY,job_id int,state text);
CREATE UNIQUE INDEX one_offer ON applications(job_id) WHERE state='offer';
INSERT INTO applications VALUES (1,7,'offer');
INSERT INTO applications VALUES (2,7,'offer')
ON CONFLICT (job_id) WHERE state='offer' DO NOTHING RETURNING id;
```

**Read the result** · The second insert returns no id. The invariant holds even if a caller skips the preflight read. A competing uncommitted insert can still make the caller wait. For a budget of several offers use a shared locked job row or a serializable read of the budget.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). The single-session example illustrates the mechanism. Operational scenarios below are reasoning exercises.

## Check yourself

> [!question]- Why can independent row updates violate a shared rule?
> Both decisions can rely on an earlier empty result. Different write targets allow write skew.

> [!question]- Should every 23505 enter the serialization retry loop?
> No. A committed conflicting offer may permanently invalidate the request. Classify the constraint and refresh the business decision.

## Related

[[SQL Transactions and Isolation]] · [[PostgreSQL Locks and Deadlocks]]

[^lab19]: [[src 2026-12-15 postgresql server and operations]] · PostgreSQL 19.0, checked 2026-12-15.
