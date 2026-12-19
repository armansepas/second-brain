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

# PostgreSQL JSONB and GIN

> [!abstract] Job Board
> A partner adds optional job attributes every week.[^lab19]

## Choose an indexable document shape

Keep stable identity and joins in typed columns. Use jsonb for irregular metadata queried by structure. json preserves text including whitespace and duplicate keys. jsonb normalizes objects and retains the last duplicate value.

The arrow operator -> returns JSON and ->> extracts text. A missing path yields SQL NULL. A present JSON null is a JSON value until text extraction loses that distinction. The question mark tests a top-level key or array string. Containment @> matches nested structure, with array order and duplicate multiplicity ignored.

### Index the actual expression
Default jsonb_ops GIN supports key existence, containment and indexable jsonpath conditions. jsonb_path_ops narrows that set to @>, @? and @@ and can be smaller and more selective. It creates no entries for structures without values. A query on an extracted tags expression can use a matching expression index.[^lab19]

**Pattern** · Keep absence separate from an explicit JSON null. Save the example as `postgresql-jsonb-and-gin.sql` and run it in a fresh scratch session.

```sql
-- Keep absence separate from an explicit JSON null.
CREATE TEMP TABLE jobs(meta jsonb);
INSERT INTO jobs VALUES ('{"tags":["sql"],"pay":null}'),('{}');
CREATE INDEX tags ON jobs USING gin ((meta->'tags'));
SELECT meta ? 'pay',meta->'pay' IS NULL,meta->>'pay' IS NULL FROM jobs;
SELECT count(*) FROM jobs WHERE (meta->'tags') ? 'sql';
```

**Read the result** · The pay tests give true/false/true for the first row and false/true/true for the second. One job matches sql. For a whole-document GIN try containment with the tags key. An index changes retrieval cost, while a large document update still locks its row.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). Only the displayed SQL was run for this example.

## Check yourself

> [!question]- Which type preserves the original document formatting?
> json stores input text. jsonb normalizes structure and keeps the last duplicate object key.

> [!question]- Why can two independent metadata edits still contend?
> Both update the same table row. Separate independently edited entities if row-level contention dominates.

## Related

[[SQL Nulls and Predicates]] · [[PostgreSQL Index Methods and Visibility]]

[^lab19]: [[src 2026-12-15 postgresql server and operations]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] PostgreSQL · 11 of 21
> [[PostgreSQL Ranges and Temporal Keys|← Previous]] · [[_PostgreSQL|Topic map]] · [[PostgreSQL Full Text Search|Next → Full Text Search]]
