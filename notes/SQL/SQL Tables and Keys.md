---
type: concept
status: draft
sources: ["[[src 2026-12-15 sql language and queries]]", "[[src 2026-11-29 sql docs]]"]
created: 2026-11-29
updated: 2026-12-15
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, senior]
aliases: [CREATE TABLE, primary key, foreign key, identity column, surrogate key]
tags: [enriched, sql, database, modeling, postgresql]
---

# SQL Tables and Keys

> [!abstract] In one breath
> A table is a set of typed columns. A **primary key** gives every row an identity, and a **foreign key** says "this value must exist over there".
> Together they turn loose rows into a connected model the database protects.

## The story

The job board needs `companies` and `jobs`. A job belongs to a company, so the job row must point at its company.
Pointing by company **name** breaks the day "Acme" renames itself. Pointing at a company that doesn't exist creates an orphan job nobody can display.
Keys solve both: each company gets a stable `id`, and each job's `company_id` must match one.

## The picture

```mermaid
erDiagram
  companies {
    bigint id PK "GENERATED ALWAYS AS IDENTITY"
    text name "NOT NULL"
    text slug UK "NOT NULL UNIQUE"
    text website "nullable"
  }
  jobs {
    bigint id PK
    bigint company_id FK "NOT NULL, REFERENCES companies"
    text title "NOT NULL"
    text status "draft | open | closed"
  }
  companies ||--o{ jobs : posts
```
*The **referenced** table (companies) holds the primary key, and the **referencing** table (jobs) holds the foreign key.*[^1]

## How it works

### 1. A table is columns with types
Each column has a data type, and the type constrains what values fit.[^2]

**Pattern** (standard)
```sql
CREATE TABLE table_name (
  column_name data_type [column constraints],   -- one line per column
  ...
);
```

**In the job board** (`packages/db/sql/001_init.sql`, PostgreSQL)
```sql
CREATE TABLE companies (
  id      bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,  -- standard identity column
  name    text NOT NULL,                                     -- text: PostgreSQL's native string type
  slug    text NOT NULL UNIQUE,                              -- for URLs: /companies/acme
  website text                                               -- optional, so nullable
);
```

| Type used | Standard? | Why here |
|---|---|---|
| `bigint`, `integer`, `boolean`, `date` | standard | ids, salaries, flags, dates |
| `text` | **PostgreSQL** (also in other databases) | strings of any length; `varchar(n)` is the standard form[^3] |
| `timestamptz` | the name is **PostgreSQL** shorthand for the standard `timestamp with time zone`[^3] | `posted_at`, `created_at` |
| `char(3)` | standard | ISO currency codes like `EUR` |

### 2. Primary key: one identity per row
A primary key is **unique and not null**, and a table has at most one. PostgreSQL creates a unique B-tree index for it automatically.[^4]
Relational theory says every table should have one. PostgreSQL doesn't force it, but follow it anyway.[^4]

**Generating ids:** `GENERATED ALWAYS AS IDENTITY` creates the value from an implicit sequence.[^5] The older `serial` is a PostgreSQL shorthand, not a real type.[^3]

| Choice | What it is | Verdict |
|---|---|---|
| `bigint GENERATED ALWAYS AS IDENTITY` | **surrogate key**: a meaningless number | ✅ used here: stable, small, standard syntax |
| `slug` or `email` as the PK | **natural key**: a real-world value | ❌ lost: it can change, and every FK would have to change with it |
| `serial` | PostgreSQL shorthand for an integer column plus a sequence | ❌ lost: identity is the standard spelling |

> [!ai] Added context, not from a source
> The surrogate-vs-natural verdict is common practice, not something the PostgreSQL docs say. Keep natural keys unique with a `UNIQUE` constraint (like `slug`), but don't make them the primary key.

### 3. Foreign key: the value must exist over there
A foreign key says a column's values "must match the values appearing in some row of another table". That is **referential integrity**.[^1]

**Pattern** (standard)
```sql
child_column bigint REFERENCES parent_table (parent_column)
child_column bigint REFERENCES parent_table      -- shorthand: uses the parent's primary key
```

**In the job board**
```sql
CREATE TABLE jobs (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id bigint NOT NULL REFERENCES companies ON DELETE CASCADE,  -- every job has a real company
  title      text NOT NULL,
  status     text NOT NULL DEFAULT 'draft'
);
```
What the database answers when the company doesn't exist (real output):
```text
ERROR:  insert or update on table "jobs" violates foreign key constraint "jobs_company_id_fkey"
DETAIL:  Key (company_id)=(99) is not present in table "companies".
```
`NOT NULL` matters too: a foreign key lets `NULL` through, so a job without `NOT NULL` could have no company at all.[^1]

### 4. Composite keys
A key can span several columns. It must then be written as a **table constraint** (its own line, not attached to one column).[^4]
```sql
CREATE TABLE saved_jobs (
  user_id  bigint REFERENCES users ON DELETE CASCADE,
  job_id   bigint REFERENCES jobs  ON DELETE CASCADE,
  saved_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, job_id)          -- a user saves a given job at most once
);
```

## Drizzle mirror

Drizzle declares the same table in TypeScript (`packages/db/src/schema.ts`). The SQL that drizzle-kit generated from it matches the hand-written version.[^6]

```ts
export const jobs = pgTable("jobs", {
  id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  companyId: bigint("company_id", { mode: "number" }).notNull()
    .references(() => companies.id, { onDelete: "cascade" }),   // FK + ON DELETE CASCADE
  title: text().notNull(),
  status: text({ enum: ["draft", "open", "closed"] }).notNull().default("draft"),
});
// composite PK: (t) => [primaryKey({ columns: [t.userId, t.jobId] })]
```

> [!warning] `text({ enum })` is TypeScript-only
> In the generated SQL, `status` is plain `text` with no check. Add a `check()` (see [[SQL Constraints]]) if the database must reject other values.

## Gotchas

> [!warning] A foreign key doesn't index the child column
> PostgreSQL indexes the referenced key, not the referencing column. Add `CREATE INDEX ON jobs (company_id)` yourself (see [[SQL Indexes]]).[^1]

> [!warning] Identity values have gaps
> Sequence changes are never rolled back. One rolled-back insert of 300,000 test rows moved the next `jobs.id` to 300010 (real run). Never treat ids as a count.[^7]

## Generated values and business identity

#level/senior A generated identity supplies a number when the client omits it. ALWAYS restricts explicit inputs, while BY DEFAULT permits them. Neither mode checks uniqueness. Keep a primary key and a second unique constraint for the external job reference scoped to its company. Sequence allocation can outlive a rollback.[^lab19]

**PostgreSQL 19.0 example** · Importers can supply an id. The business key still applies. Save the example as `sql-tables-and-keys.sql` and run it in a fresh scratch session.

```sql
-- Importers can supply an id. The business key still applies.
CREATE TEMP TABLE imports(id bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
 company_id int NOT NULL, external_ref text NOT NULL, UNIQUE(company_id,external_ref));
INSERT INTO imports(company_id,external_ref) VALUES (7,'A'),(8,'A') RETURNING id;
```

**Read the result** · Both rows succeed. Replaying (7,A) with a fresh generated id would still violate the business key.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). The fixture is independent of the full Job Board seed.

See [[SQL Constraints]].

## Check yourself

> [!question]- Why a surrogate `id` instead of `slug` as the primary key?
> Slugs change. A surrogate never changes, so foreign keys pointing at it never need updating.

> [!question]- What does `REFERENCES companies` with no column list point at?
> The primary key of `companies`.

> [!question]- Does a foreign key column reject `NULL`?
> No. Add `NOT NULL` when the relationship is required.

> [!ai] Verified (2026-11-29, PostgreSQL 19.0, drizzle-orm/drizzle-kit 1.0.0-rc.6, TypeScript 7.0.2)
> All SQL ran on PostgreSQL 19.0, and the error text above is real psql output. The Drizzle table type-checks with `tsc --strict`, and `drizzle-kit generate` emitted the matching `CREATE TABLE` plus `ALTER TABLE … ADD CONSTRAINT "jobs_company_id_companies_id_fkey" … ON DELETE CASCADE`. The `text({ enum })` warning comes from that generated SQL.

## Related

[[SQL Overview]] · [[SQL Constraints]] · [[SQL Relationships]] · [[SQL Normalization]] · [[src 2026-11-29 sql docs|Drizzle ORM sources]]

[^1]: [[src 2026-11-29 sql docs]]: postgres `ddl` (Constraints → Foreign Keys)
[^2]: [[src 2026-11-29 sql docs]]: postgres `ddl` (Table Basics)
[^3]: [[src 2026-11-29 sql docs]]: postgres `datatype` (Character Types, Serial Types, Date/Time Types)
[^4]: [[src 2026-11-29 sql docs]]: postgres `ddl` (Constraints → Primary Keys)
[^5]: [[src 2026-11-29 sql docs]]: postgres `ddl` (Identity Columns)
[^6]: [[src 2026-11-29 sql docs]]: drizzle `pg/sql-schema-declaration`, `pg/indexes-constraints` (Primary Key, Composite Primary Key, Foreign key)
[^7]: [[src 2026-11-29 sql docs]]: postgres `mvcc` (Transaction Isolation, note on sequences)

[^lab19]: [[src 2026-12-15 sql language and queries]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] SQL · 2 of 20
> [[SQL Overview|← Previous]] · [[_SQL|Topic map]] · [[SQL Normalization|Next → Normalization]]
