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

# PostgreSQL Explain Analyze and Buffers

> [!abstract] Job Board
> A dashboard returns ten jobs after reading thousands of candidates.[^lab19]

## Find the first expensive mistake

Read the plan from the leaves upward. Each node reports estimated output rows and cumulative cost in planner units. Compare actual rows at the same node before attributing latency to its parent.

A nested loop probes its inner child for each outer row. A hash join builds a lookup table and probes it, potentially batching to disk. A merge join consumes ordered streams, possibly paying for sorts. The cheapest choice changes with cardinality, row width and available memory.

### Read the counters correctly
Actual rows and times are averages per loop. Multiply by loops to estimate total work at that node. Parent time and buffer counters include child work, so summing the tree double counts. Shared hits found blocks in PostgreSQL buffers. Reads may still come from the OS cache. Temp blocks and an external sort point to spill.[^lab19]

**Pattern** · Keep row counts while avoiding per-node clock overhead. Save the example as `postgresql-explain-analyze-and-buffers.sql` and run it in a fresh scratch session.

```sql
-- Keep row counts while avoiding per-node clock overhead.
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF)
SELECT j.id,count(a.id) FROM generate_series(1,100) j(id)
LEFT JOIN generate_series(1,1000) a(id) ON a.id%100=j.id-1
GROUP BY j.id ORDER BY j.id LIMIT 10;
```

**Read the result** · The root emits ten rows. Inspect how many joined rows fed the aggregate before LIMIT. Compare two plans using the same parameters and cache conditions. EXPLAIN ANALYZE executes writes. Use a disposable fixture because sequence advances can survive rollback.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1).

## Walk this plan upward

```mermaid
flowchart TB
  A["100 job ids"] --> C["Hash right join · 1000 rows"]
  B["1000 applications"] --> C
  C --> D["Aggregate · 100 groups"] --> E["Top N sort"] --> F["Limit · 10"]
```
*Observed plan on PostgreSQL 19.0 for the fixture above. The join estimate was 500 and its actual output was 1,000.*[^lab19]

> [!ai] Reading the evidence
> The sort used a top-N heapsort. It emitted ten rows after the aggregate had already formed 100 groups. Optimizing the final sort alone would leave the join work intact.

## Check yourself

> [!question]- What does the rows estimate describe?
> Rows emitted by the node per execution. Rows scanned and then filtered can be much larger.

> [!question]- Is wrapping EXPLAIN ANALYZE of an insert in rollback completely harmless?
> The insert runs and may advance sequences even if table changes roll back. Use an isolated fixture.

## Related

[[SQL Indexes]] · [[PostgreSQL Statistics and Selectivity]]

[^lab19]: [[src 2026-12-15 postgresql server and operations]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] PostgreSQL · 5 of 21
> [[PostgreSQL Vacuum and Freezing|← Previous]] · [[_PostgreSQL|Topic map]] · [[PostgreSQL Statistics and Selectivity|Next → Statistics and Selectivity]]
