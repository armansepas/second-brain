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

# PostgreSQL Full Text Search

> [!abstract] Job Board
> Recruiters want quoted phrases and excluded skills.[^lab19]

## Separate matching from ranking

A text search configuration converts text into normalized terms called lexemes in a tsvector. A tsquery expresses requirements. The @@ operator matches the two. Use the same explicit configuration for documents and queries.

plainto_tsquery joins surviving words with AND. phraseto_tsquery retains phrase distance. websearch_to_tsquery accepts quoted phrases, OR and minus exclusions. to_tsquery accepts explicit operators and prefix syntax for controlled input. Normalize nullable fields with coalesce before concatenating weighted vectors.

### Retrieval is only the first step
Set title weight A and description weight D. GIN locates candidates using lexemes but does not store weight labels. Weighted tests require rechecks. ts_rank measures relevance from matches and weights. ts_rank_cd also uses proximity and needs positions. Sort by rank then id to stabilize ties.[^lab19]

**Pattern** · Weighted titles beat body-only matches in this fixture. Save the example as `postgresql-full-text-search.sql` and run it in a fresh scratch session.

```sql
-- Weighted titles beat body-only matches in this fixture.
CREATE TEMP TABLE jobs(id int,title text,body text);
INSERT INTO jobs VALUES (1,'SQL engineer','remote'),(2,'Engineer','SQL'),(3,'SQL','intern');
ALTER TABLE jobs ADD COLUMN doc tsvector GENERATED ALWAYS AS
 (setweight(to_tsvector('english',coalesce(title,'')),'A') ||
  setweight(to_tsvector('english',coalesce(body,'')),'D')) STORED;
CREATE INDEX search ON jobs USING gin(doc);
WITH q AS (SELECT websearch_to_tsquery('english','SQL -intern') AS term)
SELECT id,ts_rank(doc,plainto_tsquery('english','SQL')) AS score FROM jobs,q
WHERE doc @@ term ORDER BY score DESC,id;
```

**Read the result** · Jobs 1 and 2 match in that order. Job 3 is excluded. Rank only the positive term. In this fixture passing the full negated query to ts_rank produced a tie at 1e-20. A very common term may leave a large candidate set to score and sort even with an index. Examine candidate count before optimizing the rank expression.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). Only the displayed SQL was run for this example.

## Check yourself

> [!question]- What does a tsvector contain?
> Normalized lexemes and optionally positions and weights. It is the searchable document representation.

> [!question]- Why can LIMIT 10 still be slow for a common word?
> Many matching documents may need scoring and sorting before the top ten are known. Inspect candidate volume.

## Related

[[SQL Ordering and Pagination]] · [[PostgreSQL JSONB and GIN]]

[^lab19]: [[src 2026-12-15 postgresql server and operations]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] PostgreSQL · 12 of 21
> [[PostgreSQL JSONB and GIN|← Previous]] · [[_PostgreSQL|Topic map]] · [[PostgreSQL Roles and Row Security|Next → Roles and Row Security]]
