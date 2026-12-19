---
type: concept
status: draft
sources: ["[[src 2026-12-15 sql language and queries]]", "[[src 2026-11-29 sql docs]]"]
created: 2026-11-29
updated: 2026-12-15
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid, senior]
aliases: [normal forms, 1NF, 2NF, 3NF, denormalization]
tags: [enriched, sql, database, modeling]
---

# SQL Normalization

> [!abstract] In one breath
> Normalization means storing each fact **once** and pointing to it from everywhere else. The normal forms (1NF, 2NF, 3NF) are three checks for facts stored in the wrong place.

## The story

The first draft of the job board had one wide `jobs` table: `tags` as a comma-separated string, plus `company_name` and `company_website` copied into every job.
Then Acme changed its website, and 40 job rows needed updating; one was missed. A search for the tag `react` also matched `preact`.
Each bug is a fact stored in the wrong place. Normalization is the checklist that finds them before they ship.

## The picture

```mermaid
flowchart TB
  U["jobs_draft<br/>tags = 'react, typescript'<br/>company_name, company_website"] -->|"1NF: one value per cell"| N1["jobs + job_tags rows"]
  N1 -->|"2NF: no fact about part of a key"| N2["tag name lives in tags,<br/>not in job_tags"]
  N2 -->|"3NF: no fact about a non-key column"| N3["company name and website<br/>live in companies"]
```
*Each step moves a fact to the table whose key it actually describes.*[^1]

## How it works

Normalization reduces **redundancy** (duplication) and improves **integrity**. It prevents three anomalies:[^1]

| Anomaly | In the draft job board |
|---|---|
| **update** | Acme's website is stored in 40 rows, and one gets missed |
| **insert** | you can't record a company until it posts its first job |
| **delete** | deleting Quiet Labs' only job also deletes everything you knew about Quiet Labs |

### 1. First normal form (1NF): atomic values
**Goal:** one value per cell, with no lists packed into a column.[^1]

**Before** (violates 1NF)
```sql
CREATE TABLE jobs_draft (
  id    bigint PRIMARY KEY,
  title text,
  tags  text          -- 'react, typescript': a list hiding in a string
);
SELECT 'react, typescript' LIKE '%script%';   -- t: string search can't tell tags apart (real output)
```

**After:** a row per tag, in the join table `job_tags` (see [[SQL Relationships]])
```sql
CREATE TABLE job_tags (
  job_id bigint REFERENCES jobs ON DELETE CASCADE,
  tag_id bigint REFERENCES tags ON DELETE RESTRICT,
  PRIMARY KEY (job_id, tag_id)
);
```
The same rule moves an application's past jobs out of one column and into `application_experiences`, one row each.

### 2. Second normal form (2NF): depend on the whole key
**Goal:** when the key has several columns, every other column depends on **all** of them.[^1]

**Before:** `job_tags(job_id, tag_id, tag_name)` with `PRIMARY KEY (job_id, tag_id)`.
`tag_name` depends only on `tag_id`, which is part of the key. So "react" gets repeated on every react job.

**After:** `tag_name` moves to `tags(id, name)`, and `job_tags` keeps only the two ids.

### 3. Third normal form (3NF): depend on nothing but the key
**Goal:** no column depends on another non-key column. That kind of dependency is called *transitive*.[^1]

**Before:** `jobs(id, company_id, company_name, company_website, title)`.
`company_website` depends on `company_id`, not on the job.

**After:** the company facts live once in `companies`, and `jobs` keeps only `company_id`.
```sql
SELECT j.title, c.name, c.website       -- join to get them back (see SQL Joins)
FROM jobs j JOIN companies c ON c.id = j.company_id;
```

> [!tip] Memory hook
> "The key, the whole key, and nothing but the key": 1NF gives you a key with atomic values, 2NF is the *whole* key, 3NF is *nothing but* the key.

> [!ai] Added context, not from a source
> The memory hook is a well-known saying, not from the Drizzle or PostgreSQL docs.

## Use it when / skip it when

> [!ai] Added context, not from a source
> **Deliberate denormalization.** `applications` stores `name` and `email` even though `users` has them. That's not redundancy: it's a **snapshot** of what the candidate submitted, and it must not change when they edit their profile later. Denormalize on purpose, write down why, and copy at a moment in time. Never keep two live copies.
> Higher normal forms (4NF, 5NF…) exist, but 3NF is the usual target for app schemas.[^2]

## Drizzle mirror

Normalization is a design step, so the Drizzle schema is simply the normalized tables (`companies`, `jobs`, `tags`, `job_tags`). Drizzle can't warn you about a denormalized design.

## Gotchas

> [!warning] Arrays and JSON columns are 1NF escape hatches
> PostgreSQL has `text[]` and `jsonb` (PostgreSQL extensions). They're fine for data you never filter, join or constrain. Tags you search by belong in a table.

> [!ai] Added context, not from a source
> The arrays/JSON advice is general practice. The docs fetched for this topic don't discuss it.

## Test a dependency with a counterexample

#level/senior A functional dependency means agreeing on one set of columns forces agreement on another. Try two jobs for one company. If their current company names may disagree, first clarify whether the field means the current name or the name at publication. A dependency is a business rule, even when sample data happens to fit.[^lab19]

**PostgreSQL 19.0 example** · Look for contradictions among known current names. Save the example as `sql-normalization.sql` and run it in a fresh scratch session.

```sql
-- Look for contradictions among known current names.
SELECT company_id FROM (VALUES (7,'A'),(7,'B')) j(company_id,name)
GROUP BY company_id HAVING count(DISTINCT name)>1;
```

**Read the result** · Company 7 violates the proposed rule. Store its current name once. Keep historical names only with a defined capture event and treat missing names separately.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). The fixture is independent of the full Job Board seed.

See [[SQL Relationships]].

## Check yourself

> [!question]- `jobs` stores `company_id` and `company_name`. Which normal form does it break, and what's the fix?
> 3NF: `company_name` depends on `company_id`, not on the job. Keep it only in `companies` and join.

> [!question]- Why is copying `email` into `applications` acceptable?
> It records what was submitted at that moment. It's a dated snapshot, not a second live copy.

> [!ai] Verified (2026-11-29, PostgreSQL 19.0)
> The `LIKE` result is real psql output. The normalized tables are the ones used across this topic, all created and queried on PostgreSQL 19.0.

## Related

[[SQL Tables and Keys]] · [[SQL Relationships]] · [[SQL Joins]] · [[_Job Board|Job Board]]

[^1]: [[src 2026-11-29 sql docs]]: drizzle `pg/relations-schema-declaration` (Normalization, 1NF, 2NF, 3NF)
[^2]: [[src 2026-11-29 sql docs]]: drizzle `pg/relations-schema-declaration` ("Good to know": additional normal forms)

[^lab19]: [[src 2026-12-15 sql language and queries]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] SQL · 3 of 20
> [[SQL Tables and Keys|← Previous]] · [[_SQL|Topic map]] · [[SQL Constraints|Next → Constraints]]
