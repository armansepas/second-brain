---
type: concept
status: draft
sources: ["[[src 2026-12-20 drizzle database objects]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched]
---

# Drizzle Row Level Security

> [!abstract] Scope a recruiter to one team
> A dashboard developer forgets a team predicate. PostgreSQL row-level security (RLS) can restrict the rows available to the application role.[^1]

## Pattern

Declare an existing role and a policy scoped to it. Enable RLS and deploy policies with the table. The example reads a transaction-local team setting that trusted application code must establish after authentication. Give the role only required grants.[^1]

```mermaid
flowchart TB
 A["Restricted role"] --> B["Policy checks rows"] --> C["Visible team"]
```
*Scope a recruiter to one team in the job board exercise.*[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/11.ts` and run `npx tsx src/11.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { sql } from 'drizzle-orm'
import { pgTable, integer, pgRole, pgPolicy } from 'drizzle-orm/pg-core'
try {
  // Scope a recruiter to one team.
  const reader = pgRole('reader').existing()
  const privateJobs = pgTable('private_jobs', {
    team: integer().notNull(),
  }, t => [pgPolicy('own_team', {
    for: 'select', to: reader,
    using: sql`${t.team} = current_setting('app.team_id', true)::int`,
  })]).enableRLS()
  console.log(db.select().from(privateJobs).toSQL()) // Policy runs in PostgreSQL.
} finally { await pool.end() }
```

## Check the database role

Run this independent PostgreSQL script in a fresh administrator lab session. It creates a temporary experiment inside a transaction. Expect a count of zero before setting the team, then only team 1. Rollback removes the role and table.[^2]

> [!example]- rls.sql
> ```sql
> -- Run only in an isolated administrator-owned lab. Everything rolls back.
> BEGIN;
> CREATE ROLE board_reader NOLOGIN;
> CREATE TABLE board_private(team integer NOT NULL);
> INSERT INTO board_private VALUES (1),(2);
> ALTER TABLE board_private ENABLE ROW LEVEL SECURITY;
> GRANT SELECT ON board_private TO board_reader;
> CREATE POLICY own_team ON board_private FOR SELECT TO board_reader
> USING (team = current_setting('app.team_id', true)::int);
> SET LOCAL ROLE board_reader;
> SELECT count(*) FROM board_private;
> SET LOCAL app.team_id = '1';
> SELECT team FROM board_private;
> ROLLBACK;
> ```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. The select plan contains no team predicate. This is a declaration check. Test enforcement with a non-owner role in the separate lab.[^2]

## Two tests

**How do USING and WITH CHECK differ?**

USING selects existing rows a command may target. WITH CHECK validates proposed new rows. An update can need both. A read policy alone does not authorize inserts. Enabled RLS with no applicable policy defaults to denying ordinary row access.[^1]

## Ownership trap

#level/mid **Why might a local administrator see every team?**

Superusers and BYPASSRLS roles bypass policies. Owners normally bypass them too. Verify with the real restricted application role and test disallowed writes. FORCE ROW LEVEL SECURITY can subject an owner to policies, subject to privileged bypass.[^1]

## Pooled identity

#level/senior **Why can a session-wide tenant setting leak between requests?**

A pool can lend the same session to different users. A persistent setting survives checkout boundaries. Set the verified context locally inside the transaction on tx. Test missing, empty and malformed settings. Permissive policies combine with OR and restrictive ones with AND. Audit views and owner privileges separately.[^1]

## Test both sides

#level/mid Run the restricted-role experiment twice in separate fresh sessions, changing the local team from 1 to 2.

> [!example]- Compare your result
> The selected row should follow the session-local setting. Do not rely on a custom setting that an untrusted SQL caller can set arbitrarily.[^1]

## Check yourself

> [!question]- Should the browser decide the team setting?
> No. Derive authorized scope on the server.[^1]

> [!question]- How do USING and WITH CHECK differ?
> USING selects existing rows a command may target. WITH CHECK validates proposed new rows.[^1]

## Related

[[PostgreSQL Roles and Row Security]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle database objects#Drizzle Row Level Security]] · [[PostgreSQL Roles and Row Security]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle database objects]].

> [!lesson-nav] Drizzle ORM · 11 of 37
> [[Drizzle Views|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Select and Projections|Next → Drizzle Select and Projections]]
