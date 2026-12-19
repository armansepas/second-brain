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

# PostgreSQL Index Methods and Visibility

> [!abstract] Job Board
> The feed needs ordered jobs, tags need membership tests, and an append-only log needs date ranges.[^lab19]

## Match the operator before the column

An operator class tells an index method which operations it can accelerate. Start with the predicate and requested order, then measure extra storage and write work.

B-tree supports equality, ranges and ordered retrieval. Hash focuses on equality. GIN maps components to matching rows, useful for arrays, documents and text. GiST supports strategies such as overlap and nearest neighbors for suitable types. SP-GiST partitions a search space, for example for points. BRIN summarizes consecutive physical block ranges and benefits from correlation with storage order.

### When a covering index still fetches rows
INCLUDE adds return values without changing key order or uniqueness. An index-only scan requires a capable method, all required values and visibility checks. It can skip a heap visit only where the visibility map proves the page all-visible. GIN generally stores fragments and cannot reconstruct the original document for an index-only scan.[^lab19]

**Pattern** · A selective ordered lookup can stop after five matches. Save the example as `postgresql-index-methods-and-visibility.sql` and run it in a fresh scratch session.

```sql
-- A selective ordered lookup can stop after five matches.
CREATE TEMP TABLE jobs AS SELECT i AS id,i%50 AS company,'QA' AS title
FROM generate_series(1,20000) g(i);
CREATE INDEX feed ON jobs(company,id DESC) INCLUDE(title);
VACUUM ANALYZE jobs;
EXPLAIN (ANALYZE, BUFFERS) SELECT id,title FROM jobs
WHERE company=7 ORDER BY id DESC LIMIT 5;
```

**Read the result** · Inspect Heap Fetches if the plan is index-only. Update titles and rerun before vacuum. Extra payload widens each leaf entry and changing it increases maintenance. A BRIN range that overlaps a predicate still requires heap rechecks.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1).

## Check visibility independently

> [!ai] Observed on PostgreSQL 19.0
> The scan returned five rows with one index search and zero heap fetches after VACUUM. The index condition used company 7. Title appeared only as payload. This is evidence for a freshly vacuumed fixture, not a prediction for a busy production feed.

## Check yourself

> [!question]- Which method naturally serves an ordered job feed?
> B-tree can provide sorted output and stop when LIMIT is satisfied.

> [!question]- Why is GIN a poor way to return an entire document without heap access?
> Its entries normally describe components. They cannot reconstruct the complete original datum required for an index-only result.

## Related

[[SQL Indexes]] · [[PostgreSQL JSONB and GIN]]

[^lab19]: [[src 2026-12-15 postgresql server and operations]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] PostgreSQL · 7 of 21
> [[PostgreSQL Statistics and Selectivity|← Previous]] · [[_PostgreSQL|Topic map]] · [[PostgreSQL Prepared Plans|Next → Prepared Plans]]
