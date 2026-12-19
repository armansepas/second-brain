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
aliases: [CHECK, NOT NULL, UNIQUE, ON DELETE CASCADE, referential actions, NULLS NOT DISTINCT]
tags: [enriched, sql, database, constraints, postgresql]
---

# SQL Constraints

> [!abstract] In one breath
> Constraints are rules the database checks on **every** insert and update, whichever code sends it: `NOT NULL`, `CHECK`, `UNIQUE`, `PRIMARY KEY`, `FOREIGN KEY`.
> App validation (like [[_Zod|Zod]]) gives friendly errors. Constraints are the guarantee.

## The story

The job board validates forms with Zod. But an admin script, a bulk import and a second service also write to the database, and none of them run the form's schema.
Someone imports a job with `salary_max` lower than `salary_min`, a second account with the same email appears, and deleting a company leaves jobs pointing at nothing.
Constraints make those rows impossible, whoever writes them.

## The picture

```mermaid
flowchart LR
  W["INSERT / UPDATE<br/>(any client)"] --> NN{"NOT NULL?"}
  NN -->|ok| CK{"CHECK true or NULL?"}
  CK -->|ok| UQ{"UNIQUE / PK<br/>no duplicate?"}
  UQ -->|ok| FK{"FOREIGN KEY<br/>parent exists?"}
  FK -->|ok| OK["row stored"]
  NN -->|no| E["ERROR, statement fails"]
  CK -->|false| E
  UQ -->|dup| E
  FK -->|missing| E
```
*Every write passes every constraint, or the statement fails with an error. That holds even when the value came from a default.*[^1]

## How it works

### 1. NOT NULL: the value must be there
Most columns in most designs should be `NOT NULL`.[^2] In the job board only truly optional facts are nullable: `website`, `location`, `salary_min`, `salary_max` and `posted_at`.

### 2. CHECK: a boolean rule about the row
**Pattern** (standard)
```sql
column type CHECK (expression)                         -- column constraint
CONSTRAINT name CHECK (expression involving columns)   -- table constraint, named
```
Naming a constraint gives clearer errors and lets you drop it later by name.[^3]

**In the job board** (`jobs`, `users`)
```sql
seniority text NOT NULL CHECK (seniority IN ('junior', 'mid', 'senior', 'lead')),
salary_min integer CHECK (salary_min >= 0),
CONSTRAINT salary_range CHECK (salary_max >= salary_min),                       -- cross-column rule
CONSTRAINT employer_has_company CHECK (role <> 'employer' OR company_id IS NOT NULL)  -- "if employer then company"
```
Real error for `salary_min = 90000, salary_max = 50000`:
```text
ERROR:  new row for relation "jobs" violates check constraint "salary_range"
```

> [!warning] CHECK passes on NULL
> A CHECK is satisfied when its expression is true **or null**.[^3] A job with `salary_min = 50000` and `salary_max = NULL` passes `salary_range` (verified). Add `NOT NULL` if the value is required.

> [!warning] CHECK sees only its own row
> PostgreSQL doesn't support CHECKs that look at other rows or tables. They may seem to work, then break a dump and restore.[^3] For cross-row rules use `UNIQUE`, `EXCLUDE` or a foreign key.

### 3. UNIQUE: no duplicates
```sql
email text NOT NULL UNIQUE,             -- one account per email
UNIQUE (job_id, user_id)                -- in applications: one application per candidate per job
```
A unique constraint creates a unique B-tree index automatically.[^4] Real error when Sara applies twice:
```text
ERROR:  duplicate key value violates unique constraint "applications_job_id_user_id_key"
DETAIL:  Key (job_id, user_id)=(1, 1) already exists.
```

**NULLs are distinct by default.** Two companies with `website = NULL` don't collide under `UNIQUE (website)` (verified). `NULLS NOT DISTINCT` changes that.[^4]
The standard leaves null handling "implementation-defined", so other databases differ.[^4]

### 4. PRIMARY KEY
`PRIMARY KEY` = `UNIQUE` + `NOT NULL`, at most one per table. See [[SQL Tables and Keys]].[^5]

### 5. FOREIGN KEY actions: what happens on delete
When a referenced row is deleted, the `ON DELETE` action decides what happens to the rows pointing at it:[^6]

| Action | Effect | Job board use |
|---|---|---|
| `NO ACTION` (default) | error, but the check can be deferred to the end of the transaction | — |
| `RESTRICT` | error immediately, never deferred | `job_tags.tag_id`: you can't delete a tag that's in use |
| `CASCADE` | delete the referencing rows too | `jobs.company_id`, `applications.job_id`: they're parts of their parent |
| `SET NULL` / `SET DEFAULT` | null or default the referencing column | `users.company_id`: an employer leaves when the company goes |

The docs' rule of thumb: `CASCADE` when the child "cannot exist independently", `RESTRICT`/`NO ACTION` for independent things, `SET NULL` for optional links.[^6]

**In the job board**
```sql
company_id bigint NOT NULL REFERENCES companies ON DELETE CASCADE,  -- jobs die with their company
tag_id     bigint REFERENCES tags ON DELETE RESTRICT,               -- protect tags in use
```
Real error for `DELETE FROM tags WHERE name = 'react'`:
```text
ERROR:  update or delete on table "tags" violates RESTRICT setting of foreign key constraint "job_tags_tag_id_fkey" on table "job_tags"
```

### 6. Standard or PostgreSQL?

| Feature | Standard? |
|---|---|
| `NOT NULL`, `CHECK`, `UNIQUE`, `PRIMARY KEY`, `REFERENCES`, `ON DELETE …` | standard |
| `NULLS NOT DISTINCT` | the standard leaves null handling to the implementation[^4] |
| a column CHECK that mentions other columns | PostgreSQL allows it; the standard says only table CHECKs may[^7] |
| `EXCLUDE` constraints, column lists in `SET NULL (col)` | **PostgreSQL**[^7] |
| unique checked immediately per row (not at end of statement) | **PostgreSQL** default; `DEFERRABLE` gives the standard behaviour[^7] |

## Drizzle mirror

```ts
// packages/db/src/schema.ts (inside pgTable's third argument)
(t) => [
  check("salary_range", sql`${t.salaryMax} >= ${t.salaryMin}`),        // table CHECK, named
  unique().on(t.jobId, t.userId),                                      // composite UNIQUE
]
// columns: .notNull(), .unique(), .references(() => tags.id, { onDelete: "restrict" })
```
Drizzle supports `NULLS NOT DISTINCT` with `unique().on(t.id).nullsNotDistinct()`.[^8]

## Gotchas

> [!warning] Referential actions still obey every other constraint
> Deleting Acme tries to `SET NULL` the HR user's `company_id`, which breaks `employer_has_company`, so the whole `DELETE` fails (real run). The docs warn that these actions "do not excuse you from observing any constraints".[^6]

> [!warning] UNIQUE on `email` is case-sensitive
> `SARA@example.com` was accepted next to `sara@example.com` (verified). Fix it with a unique **expression index** on `lower(email)` (see [[SQL Indexes]]).

## Deferred checks and repair windows

#level/senior A batch may receive a job before its company. Declare the foreign key DEFERRABLE INITIALLY DEFERRED so the temporary gap is legal until commit. INITIALLY IMMEDIATE starts with statement checks but permits a deliberate switch. NOT DEFERRABLE cannot switch. PostgreSQL also permits deferral of unique, primary and exclusion constraints. CHECK and NOT NULL cannot be deferred.[^lab19]

**PostgreSQL 19.0 example** · Force the check before publishing a successful import. Save the example as `sql-constraints.sql` and run it in a fresh scratch session.

```sql
-- Force the check before publishing a successful import.
BEGIN;
CREATE TEMP TABLE employers(id int PRIMARY KEY);
CREATE TEMP TABLE posts(c int CONSTRAINT employer_fk REFERENCES employers DEFERRABLE INITIALLY DEFERRED);
INSERT INTO posts VALUES (9);
INSERT INTO employers VALUES (9);
SET CONSTRAINTS employer_fk IMMEDIATE;
COMMIT;
```

**Read the result** · The switch checks outstanding changes retroactively. Move it above the parent insert and the switch fails. NO ACTION can wait when deferred. RESTRICT rejects the referenced change immediately.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). The fixture is independent of the full Job Board seed.

See [[SQL Transactions and Isolation]].

## Check yourself

> [!question]- Why isn't Zod validation enough?
> Other writers (scripts, imports, other services) skip it. Only constraints hold for every write.

> [!question]- `CHECK (salary_max >= salary_min)` and `salary_max` is NULL: pass or fail?
> Pass. NULL makes the expression NULL, and CHECK only fails on false.

> [!question]- CASCADE or RESTRICT for `applications.job_id`?
> CASCADE: an application is part of its job and means nothing without it.

> [!ai] Verified (2026-11-29, PostgreSQL 19.0, drizzle-orm 1.0.0-rc.6)
> Every error message shown is real psql output from the seeded job board database. The CHECK-with-NULL, NULL-in-UNIQUE and case-sensitive email results were run, not assumed. The Drizzle `check`/`unique` lines type-check, and drizzle-kit emitted `CONSTRAINT "salary_range" CHECK (…)`.

## Related

[[SQL Tables and Keys]] · [[SQL Relationships]] · [[SQL Indexes]] · [[_Zod|Zod]] (app-side validation) · [[src 2026-11-29 sql docs|Drizzle ORM sources]]

[^1]: [[src 2026-11-29 sql docs]]: postgres `ddl` (Constraints, intro)
[^2]: [[src 2026-11-29 sql docs]]: postgres `ddl` (Not-Null Constraints)
[^3]: [[src 2026-11-29 sql docs]]: postgres `ddl` (Check Constraints)
[^4]: [[src 2026-11-29 sql docs]]: postgres `ddl` (Unique Constraints)
[^5]: [[src 2026-11-29 sql docs]]: postgres `ddl` (Primary Keys)
[^6]: [[src 2026-11-29 sql docs]]: postgres `ddl` (Foreign Keys: ON DELETE actions)
[^7]: [[src 2026-11-29 sql docs]]: postgres `CREATE TABLE` (Compatibility)
[^8]: [[src 2026-11-29 sql docs]]: drizzle `pg/indexes-constraints` (Unique, Check)

[^lab19]: [[src 2026-12-15 sql language and queries]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] SQL · 4 of 20
> [[SQL Normalization|← Previous]] · [[_SQL|Topic map]] · [[SQL Nulls and Predicates|Next → Nulls and Predicates]]
