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

# PostgreSQL Partitioning and Retention

> [!abstract] Job Board
> Monthly applications expire together.[^lab19]

## Design around the deletion boundary

Range partitions let an operator detach a month and archive it separately. List partitioning routes discrete keys. Hash divides values by modulus and remainder. Pruning eliminates partitions using bounds, while indexes choose rows inside remaining partitions.

Use half-open monthly boundaries and query the partition key directly. Missing bounds cause an insert error unless a default partition catches it. That default becomes work at attachment time because the server must prove it contains no rows for the incoming interval.

### Uniqueness and attachment
A partitioned unique or primary key must include every partition key column, without partition-key expressions. Per-partition indexes cannot enforce global id uniqueness across months. A composite reference changes the caller’s contract. A separate unpartitioned registry can instead arbitrate global ids.[^lab19]

**Pattern** · Show which monthly child is visited. Save the example as `postgresql-partitioning-and-retention.sql` and run it in a fresh scratch session.

```sql
-- Show which monthly child is visited.
CREATE TEMP TABLE applications(id int,d date,PRIMARY KEY(id,d)) PARTITION BY RANGE(d);
CREATE TEMP TABLE jan PARTITION OF applications FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');
CREATE TEMP TABLE feb PARTITION OF applications FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');
INSERT INTO applications VALUES (1,'2026-02-01');
EXPLAIN (COSTS OFF) SELECT * FROM applications WHERE d=DATE '2026-02-01';
```

**Read the result** · February owns the boundary. Look for feb alone. Pruning can also happen during execution when parameters become known. For an existing standalone month, validate a matching CHECK before ATTACH to avoid a validation scan. Exclude that range from the default partition too.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). Only the displayed SQL was run for this example.

## Check yourself

> [!question]- Which partition receives the exact February boundary?
> February. RANGE includes the lower bound and excludes the upper bound.

> [!question]- How can a child attach avoid scanning an already loaded month?
> Validate a CHECK proving its exact range beforehand. The attachment still needs locks, so schedule for contention too.

## Related

[[SQL Tables and Keys]] · [[PostgreSQL Online Schema Changes]]

[^lab19]: [[src 2026-12-15 postgresql server and operations]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] PostgreSQL · 9 of 21
> [[PostgreSQL Prepared Plans|← Previous]] · [[_PostgreSQL|Topic map]] · [[PostgreSQL Ranges and Temporal Keys|Next → Ranges and Temporal Keys]]
