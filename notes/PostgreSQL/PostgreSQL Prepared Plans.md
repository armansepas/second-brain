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

# PostgreSQL Prepared Plans

> [!abstract] Job Board
> The same endpoint serves one huge employer and many tiny ones.[^lab19]

## Reproduce parameter-sensitive latency

A prepared statement separates parsing and analysis from execution. A custom plan considers supplied values. A generic plan avoids repeated planning but must work for any parameter.

Under PostgreSQL 19 auto mode, a parameterized query normally gets five initial custom executions. PostgreSQL compares their average estimated cost with a generic alternative. This heuristic uses estimates. A slow sixth call is a clue, not proof. Inspect pg_prepared_statements counters on the owning backend.

### Partial-index proof
The planner must prove the query implies the partial predicate. A generic state parameter cannot establish that the state is always open. A custom plan for open may use that index. Compare forced modes locally before changing query text or fleet-wide settings.[^lab19]

**Pattern** · Hold the data fixed and vary only planning mode. Save the example as `postgresql-prepared-plans.sql` and run it in a fresh scratch session.

```sql
-- Hold the data fixed and vary only planning mode.
BEGIN;
CREATE TEMP TABLE jobs AS SELECT i id, CASE WHEN i%100=0 THEN 'open' ELSE 'closed' END state
FROM generate_series(1,10000) g(i);
CREATE INDEX live ON jobs(id) WHERE state='open';
ANALYZE jobs;
PREPARE feed(text) AS SELECT id FROM jobs WHERE state=$1 ORDER BY id LIMIT 5;
SET LOCAL plan_cache_mode=force_custom_plan;
EXPLAIN EXECUTE feed('open');
SET LOCAL plan_cache_mode=force_generic_plan;
EXPLAIN EXECUTE feed('open');
DEALLOCATE feed;
ROLLBACK;
```

**Read the result** · Look for a literal or a parameter placeholder in the plan. The custom plan can scan live. The generic plan must cover closed rows too. A dedicated open-only query can keep that predicate literal while still binding the company id.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1).

## Evidence from the same parameter

> [!ai] Observed on PostgreSQL 19.0
> The forced custom plan used an Index Only Scan on `live` and estimated 100 matching jobs. The forced generic plan estimated 5,000 and used a sequential scan followed by a sort. The placeholder `$1` was still present. This experiment forces the comparison and makes no claim that auto mode will switch.

## Check yourself

> [!question]- What planning work does a generic plan save?
> One plan can be reused for different parameter values instead of planning every execution.

> [!question]- Does an auto plan switch prove that observed latency improved?
> No. The decision compares estimated costs. Verify actual work for common and rare parameters separately.

## Related

[[SQL Indexes]] · [[PostgreSQL Statistics and Selectivity]]

[^lab19]: [[src 2026-12-15 postgresql server and operations]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] PostgreSQL · 8 of 21
> [[PostgreSQL Index Methods and Visibility|← Previous]] · [[_PostgreSQL|Topic map]] · [[PostgreSQL Partitioning and Retention|Next → Partitioning and Retention]]
