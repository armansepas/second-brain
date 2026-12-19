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

# PostgreSQL Ranges and Temporal Keys

> [!abstract] Job Board
> The same recruiter cannot reserve overlapping interview windows.[^lab19]

## Prove continuous coverage

A range represents an interval with inclusive or exclusive endpoints. Use tstzrange for instants and daterange for calendar periods. Half-open intervals let one booking end exactly where another starts. A multirange can represent several separated spans.

The overlap operator && asks whether two ranges share a value. Containment uses @>. A GiST exclusion constraint can combine equality on a resource with overlap on time. The btree_gist extension supplies GiST equality for common scalar types such as integer.

### A temporal foreign key
PostgreSQL 18 added WITHOUT OVERLAPS to the last range or multirange column of a unique or primary key. Empty ranges are disallowed there. A PERIOD reference requires matching parent rows whose combined ranges cover the entire requested period. A single overlapping parent is insufficient. PostgreSQL 19 expanded the documentation.[^lab19]

**Pattern** · Two adjacent contracts cover one appointment across the boundary. Save the example as `postgresql-ranges-and-temporal-keys.sql` and run it in a fresh scratch session.

```sql
-- Two adjacent contracts cover one appointment across the boundary.
BEGIN;
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE TEMP TABLE contracts(c int,span daterange,PRIMARY KEY(c,span WITHOUT OVERLAPS));
CREATE TEMP TABLE bookings(c int,span daterange,
 FOREIGN KEY(c,PERIOD span) REFERENCES contracts(c,PERIOD span));
INSERT INTO contracts VALUES (7,'[2026-01-01,2026-02-01)'),(7,'[2026-02-01,2026-03-01)');
INSERT INTO bookings VALUES (7,'[2026-01-30,2026-02-02)');
SELECT count(*) FROM bookings;
ROLLBACK;
```

**Read the result** · One booking succeeds. Removing February 1 from both parent spans would leave a gap. Test touching endpoints, true overlap, unbounded ends and an empty interval separately. Installing the extension requires suitable privileges in the scratch database.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). Only the displayed SQL was run for this example.

## Check yourself

> [!question]- Why use half-open booking intervals?
> Adjacent intervals can share a boundary without sharing an instant, so back-to-back bookings are legal.

> [!question]- Did PostgreSQL 19 introduce WITHOUT OVERLAPS?
> PostgreSQL 18 introduced temporal constraints. The 19 release added a dedicated documentation section.

## Related

[[SQL Constraints]] · [[PostgreSQL Index Methods and Visibility]]

[^lab19]: [[src 2026-12-15 postgresql server and operations]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] PostgreSQL · 10 of 21
> [[PostgreSQL Partitioning and Retention|← Previous]] · [[_PostgreSQL|Topic map]] · [[PostgreSQL JSONB and GIN|Next → JSONB and GIN]]
