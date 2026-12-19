---
type: map
status: draft
sources: ["[[src 2026-12-15 postgresql server and operations]]", "[[src 2026-12-15 sql language and queries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [senior]
aliases: ["PostgreSQL", "Postgres"]
tags: [postgresql, enriched, map]
---

# PostgreSQL

> [!abstract] Senior engineering on the Job Board
> Start with [[_SQL|SQL]] for the language. Here the same jobs and applications face concurrent recruiters, skewed tenants, online changes and replica lag. [[PostgreSQL What Is New]] separates release changes from established behavior.

## Start here if you are learning

The 20 server lessons assume SQL experience. Use these three checkpoints to decide where to start. Return to the reading order below once you can explain the second checkpoint.

1. **Junior · Read a job listing.** Follow [[_SQL#Learn in three passes]] from tables through joins. Predict which jobs survive a left join and why a job with no applicants can produce one output row. Test yourself with [[SQL Interview - Integrity and Relationships]] Q1–3.
2. **Mid · Change a job safely.** Run [[SQL Data Modification#Change only the intended state]] and [[SQL Transactions and Isolation#Distinguish stale decisions from lost writes]]. Repeat an update with the original revision. Explain why the second attempt returns nothing and what the app should do next. Check [[SQL Interview - Serving and Change]] Q3.
3. **Senior · Protect a rule across rows.** Compare [[PostgreSQL MVCC and Snapshots#Two connections, one decision]] with [[PostgreSQL Serializable Transactions and Retries#Reproduce write skew]]. Predict the outcome before running it. You’re ready when you can choose between a constraint and a whole-transaction retry and explain what changes if the limit becomes two offers. Try [[PostgreSQL Interview - Concurrent Decisions]] Q4–12.

## The journey

```mermaid
flowchart TD
  A["SQL Transactions and Isolation"] --> B["PostgreSQL MVCC and Snapshots"]
  B --> C["PostgreSQL Serializable Transactions and Retries"]
  B --> D["PostgreSQL Vacuum and Freezing"]
  D --> E["PostgreSQL Index Methods and Visibility"]
  E --> F["PostgreSQL Explain Analyze and Buffers"]
  F --> G["PostgreSQL Statistics and Selectivity"]
  G --> H["PostgreSQL Prepared Plans"]
  C --> I["PostgreSQL Locks and Deadlocks"]
  I --> J["PostgreSQL Online Schema Changes"]
  J --> K["PostgreSQL WAL and Point in Time Recovery"]
  K --> L["PostgreSQL Physical Replication and Failover"]
  L --> M["PostgreSQL Standby Reads and WAIT"]
  class A,B,C,D,E,F,G,H,I,J,K,L,M internal-link
```
*Click a node for the lesson. The branches connect visibility to query cost and safe writes to recovery.*[^1]

## Reading order

| # | Lesson | Decision | SQL foundation |
|---|---|---|---|
| 1 | [[PostgreSQL MVCC and Snapshots]] | Why a second read changed | [[SQL Transactions and Isolation]] |
| 2 | [[PostgreSQL Serializable Transactions and Retries]] | Prove the invariant under contention | [[SQL Transactions and Isolation]] |
| 3 | [[PostgreSQL Locks and Deadlocks]] | Trace a blocked writer | [[SQL Transactions and Isolation]] |
| 4 | [[PostgreSQL Vacuum and Freezing]] | Explain growth after a purge | [[SQL Indexes]] |
| 5 | [[PostgreSQL Explain Analyze and Buffers]] | Find the first expensive mistake | [[SQL Indexes]] |
| 6 | [[PostgreSQL Statistics and Selectivity]] | Repair a correlated estimate | [[SQL Aggregation]] |
| 7 | [[PostgreSQL Index Methods and Visibility]] | Match the operator before the column | [[SQL Indexes]] |
| 8 | [[PostgreSQL Prepared Plans]] | Reproduce parameter-sensitive latency | [[SQL Indexes]] |
| 9 | [[PostgreSQL Partitioning and Retention]] | Design around the deletion boundary | [[SQL Tables and Keys]] |
| 10 | [[PostgreSQL Ranges and Temporal Keys]] | Prove continuous coverage | [[SQL Constraints]] |
| 11 | [[PostgreSQL JSONB and GIN]] | Choose an indexable document shape | [[SQL Nulls and Predicates]] |
| 12 | [[PostgreSQL Full Text Search]] | Separate matching from ranking | [[SQL Ordering and Pagination]] |
| 13 | [[PostgreSQL Roles and Row Security]] | Test as the application role | [[SQL Views and Materialized Views]] |
| 14 | [[PostgreSQL Connection Pools and Session State]] | Budget backends across the fleet | [[SQL Transactions and Isolation]] |
| 15 | [[PostgreSQL Monitoring and Incident Triage]] | Follow the wait chain | [[SQL Transactions and Isolation]] |
| 16 | [[PostgreSQL Online Schema Changes]] | Stage validation and bound waiting | [[SQL Migrations]] |
| 17 | [[PostgreSQL WAL and Point in Time Recovery]] | Prove a recovery target is reachable | [[SQL Transactions and Isolation]] |
| 18 | [[PostgreSQL Physical Replication and Failover]] | Choose what commit must wait for | [[SQL Transactions and Isolation]] |
| 19 | [[PostgreSQL Standby Reads and WAIT]] | Carry a commit position across requests | [[SQL Transactions and Isolation]] |
| 20 | [[PostgreSQL Logical Replication and Cutovers]] | Move selected data without losing identity | [[SQL Tables and Keys]] |

## Start from a symptom

- **Two offers escaped** · [[PostgreSQL Serializable Transactions and Retries#Reproduce write skew]] → [[PostgreSQL Locks and Deadlocks#Claim one queue item]]. Decide whether the invariant belongs in a unique index or in a transaction.
- **One employer gets a slow feed** · [[PostgreSQL Explain Analyze and Buffers#Walk this plan upward]] → [[PostgreSQL Statistics and Selectivity#Compare the same predicate]] → [[PostgreSQL Prepared Plans#Evidence from the same parameter]].
- **A job disappears after posting** · [[PostgreSQL Standby Reads and WAIT#Verify the stale read]] → [[PostgreSQL Physical Replication and Failover#Promotion is a change of authority]]. Check replay and routing before treating the row as lost.

## Practice

| Kind | Note | Trains |
|---|---|---|
| Interview | [[_PostgreSQL Interview\|PostgreSQL interview bank]] | 132 questions in 11 sets, including 99 hard or expert |
| Prerequisites | [[_SQL Interview\|SQL interview bank]] | 72 questions on the language and modeling |

## Coverage

- 2026-12-15 · PostgreSQL 19.0, 20 senior application and operations lessons. [[PostgreSQL What Is New]] is the release checkpoint. Use a disposable database for the fixtures. Single-server examples do not constitute a full restore, failover or production load test.
- The scope excludes extension development, server source internals and exhaustive configuration reference. See the [server manual](https://www.postgresql.org/docs/19/) for those details.

[^1]: [[src 2026-12-15 postgresql server and operations]]

> [!lesson-nav] PostgreSQL
> [[SQL Interview - Serving and Change|← Previous]] · [[index|All topics]] · [[PostgreSQL MVCC and Snapshots|Next → MVCC and Snapshots]]
