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

# PostgreSQL Roles and Row Security

> [!abstract] Job Board
> An employer must never see another employer’s drafts.[^lab19]

## Test as the application role

Roles supply identity and privileges. Grant schema access and only required table actions first. Row-level security (RLS) then restricts which rows those actions may touch. An enabled table with no applicable policy denies rows by default.

USING tests existing rows for visibility or modification. WITH CHECK tests proposed values. An invisible target usually results in zero changed rows, while a visible row changed to a prohibited value raises an error. SELECT policies also matter when UPDATE reads columns or returns data.

### Test the bypass paths
Permissive policies combine with OR and restrictive policies with AND. At least one permissive policy must allow access. Owners normally bypass policies unless FORCE ROW LEVEL SECURITY applies. Superusers and BYPASSRLS roles bypass them even then. Referential integrity checks can disclose existence through errors.[^lab19]

**Pattern** · Use a non-owner for the visibility assertion. Save the example as `postgresql-roles-and-row-security.sql` and run it in a fresh scratch session.

```sql
-- Use a non-owner for the visibility assertion.
BEGIN;
CREATE ROLE sb_employer;
CREATE TABLE sb_jobs(id int,employer name);
INSERT INTO sb_jobs VALUES (1,'sb_employer'),(2,'another');
ALTER TABLE sb_jobs ENABLE ROW LEVEL SECURITY;
GRANT SELECT,UPDATE ON sb_jobs TO sb_employer;
CREATE POLICY own ON sb_jobs USING (employer=current_user)
 WITH CHECK (employer=current_user);
SET LOCAL ROLE sb_employer;
SELECT id FROM sb_jobs;
ROLLBACK;
```

**Read the result** · Only job 1 appears. Run in a disposable database with role-creation privileges and public schema usage. Test as the actual restricted role, including cross-tenant updates. A shared application role cannot distinguish tenants by current_user alone.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). Only the displayed SQL was run for this example.

## Check yourself

> [!question]- Does an RLS policy grant SELECT by itself?
> No. The role needs ordinary privileges and must also satisfy the policy.

> [!question]- Why can a hidden record still cause a duplicate-key error?
> Integrity checks enforce global consistency even when policies hide a row. Treat errors as a possible existence signal.

## Related

[[SQL Views and Materialized Views]] · [[PostgreSQL Connection Pools and Session State]]

[^lab19]: [[src 2026-12-15 postgresql server and operations]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] PostgreSQL · 13 of 21
> [[PostgreSQL Full Text Search|← Previous]] · [[_PostgreSQL|Topic map]] · [[PostgreSQL Connection Pools and Session State|Next → Connection Pools and Session State]]
