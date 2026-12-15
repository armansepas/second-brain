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

# PostgreSQL Statistics and Selectivity

> [!abstract] Job Board
> A job query selects a company and city together.[^lab19]

## Repair a correlated estimate

If every company posts in one city, treating the filters as independent multiplies two probabilities and can badly underestimate matches. Find the first estimate error before changing join settings.

ANALYZE samples rows. Inspect pg_stats for null fractions, distinct counts, common values and histograms. Increase a column statistics target when a skewed tail matters, accepting extra sampling and planning cost. PostgreSQL collects extended statistics only after a statistics object exists and ANALYZE runs.



### Choose the statistic by the error
Dependencies help correlated equality and constant IN filters. They assume compatible conditions and do poorly at proving impossible pairs. Multivariate most-common-values lists describe frequent combinations. Distinct counts across columns help estimate grouped output. These objects do not generally correct join selectivity across tables.[^lab19]

**Pattern** · Each company maps to exactly one city. Run `postgresql-statistics-and-selectivity.sql` in a fresh scratch session.

```sql
-- Each company maps to exactly one city.
CREATE TEMP TABLE jobs AS SELECT i%100 AS company,i%10 AS city
FROM generate_series(1,10000) g(i);
ANALYZE jobs;
EXPLAIN ANALYZE SELECT * FROM jobs WHERE company=7 AND city=7;
CREATE STATISTICS job_pair (dependencies,mcv,ndistinct) ON company,city FROM jobs;
ANALYZE jobs;
EXPLAIN ANALYZE SELECT * FROM jobs WHERE company=7 AND city=7;
```

**Read the result** · Each plan returns 100 rows. Compare the estimates before and after. The scan method can remain unchanged even when selectivity improves. Test an impossible pair and a grouped query separately to identify which statistic paid for itself.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). The single-session example illustrates the mechanism. Operational scenarios below are reasoning exercises.

## Check yourself

> [!question]- What is selectivity?
> The fraction of input rows that pass a condition. The planner uses it to predict result size.

> [!question]- Will a same-table statistics object fix every join estimate?
> No. Cross-table join selectivity is a separate limitation. Locate the first error and validate the changed estimate.

## Related

[[SQL Aggregation]] · [[PostgreSQL Prepared Plans]]

[^lab19]: [[src 2026-12-15 postgresql server and operations]] · PostgreSQL 19.0, checked 2026-12-15.
