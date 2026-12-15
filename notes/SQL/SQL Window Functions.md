---
type: concept
status: draft
sources: ["[[src 2026-12-15 sql language and queries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [sql, enriched, concept]
---

# SQL Window Functions

> [!abstract] Job Board
> Rank jobs without collapsing rows.[^lab19]

## Partition order and frame

PARTITION BY resets a calculation, window ORDER BY defines sequence and peers, and the frame selects which neighboring rows feed frame-sensitive functions. ROW_NUMBER assigns distinct positions, RANK leaves gaps after ties and DENSE_RANK counts peer groups.[^lab19]

### Worked query #level/mid

**Pattern** · A tied salary illustrates the default frame. Save the example as `sql-window-functions.sql` and run it in a fresh scratch session.

```sql
-- A tied salary illustrates the default frame.
SELECT id,pay,rank() OVER (ORDER BY pay) AS r,
 sum(pay) OVER (ORDER BY pay) AS peer_sum,
 sum(pay) OVER (ORDER BY pay,id ROWS UNBOUNDED PRECEDING) AS running
FROM (VALUES (1,10),(2,10),(3,20)) j(id,pay) ORDER BY pay,id;
```

### Boundary cases #level/senior

**Read the result** · Ranks are 1,1,3. Peer sums are 20,20,40 and row sums are 10,20,40. RANGE measures values, GROUPS counts peer groups and ROWS counts positions. LAST_VALUE needs an end of UNBOUNDED FOLLOWING for the partition tail. LAG and LEAD access offset rows. Filter window results in an outer query.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). The fixture is independent of the full Job Board seed.

## Check yourself

> [!question]- How many rows does a window remove?
> None on its own. Each input row receives a result.

> [!question]- How can a deterministic tie-breaker spoil a salary rank?
> Adding id makes tied salaries distinct peers. Use separate window orders for salary rank and deterministic row numbering.

## Related

[[SQL Ordering and Pagination]]

[^lab19]: [[src 2026-12-15 sql language and queries]] · PostgreSQL 19.0, checked 2026-12-15.
