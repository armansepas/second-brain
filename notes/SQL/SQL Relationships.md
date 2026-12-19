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
aliases: [one-to-one, one-to-many, many-to-many, join table, junction table, 1:1, 1:n, n:m]
tags: [enriched, sql, database, modeling, drizzle]
---

# SQL Relationships

> [!abstract] In one breath
> Relationships are made from foreign keys. **1:n** puts the FK on the "many" side, **1:1** adds a `UNIQUE` (or PK) to that FK, and **n:m** needs a third table, a **join table**, holding two FKs.

## The story

The job board has three shapes of "belongs to":
a candidate has **one** profile, a company has **many** jobs, and a job has **many** tags while a tag is on **many** jobs.
Get the shape wrong and you either can't store real data (a job with only one tag column) or can store nonsense (two profiles for one user).

## The picture

```mermaid
erDiagram
  users ||--o| candidate_profiles : "1:1 (user_id is PK and FK)"
  companies ||--o{ jobs : "1:n (jobs.company_id)"
  jobs ||--o{ job_tags : "n:m half"
  tags ||--o{ job_tags : "n:m half"
```
*The FK always sits on the side that "belongs". For n:m, neither side can hold it, so a join table does.*[^1]

## How it works

### 1. One-to-many (1:n): FK on the many side
Each row in B relates to at most one row in A; A can have many B rows.[^1]

**Pattern**
```sql
CREATE TABLE child (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  parent_id bigint NOT NULL REFERENCES parent   -- many children → one parent
);
```

**In the job board:** `jobs.company_id → companies.id`, `applications.job_id → jobs.id`, `application_experiences.application_id → applications.id`.
Index the FK column: Drizzle's docs say to index the "many" side's foreign key, and PostgreSQL doesn't do it for you.[^2][^3]
```sql
CREATE INDEX jobs_company_id_idx ON jobs (company_id);
```

### 2. One-to-one (1:1): a 1:n with uniqueness
Each row in A relates to at most one row in B, and the other way round.[^1] Take a 1:n and make the FK unique.

**In the job board:** candidates get an optional profile. This table was added for this topic; it isn't in the [[_Job Board|Job Board]] domain model.
```sql
CREATE TABLE candidate_profiles (
  user_id    bigint PRIMARY KEY REFERENCES users ON DELETE CASCADE,  -- PK = at most one profile per user
  headline   text NOT NULL,
  resume_url text
);
```
A second profile for the same user fails with `duplicate key value violates unique constraint "candidate_profiles_pkey"` (real output).

| Option | Verdict |
|---|---|
| separate table, FK is also the PK | ✅ chosen: optional data stays out of `users`, and uniqueness is built in |
| `users.profile_id` FK + `UNIQUE` | ❌ lost: works, but the FK points the "wrong" way for data that depends on the user |
| just more nullable columns on `users` | fine for 2–3 fields; lost here because profiles grow and only candidates have one |

> [!ai] Added context, not from a source
> The option verdicts are design reasoning, not from the docs. The docs list "user profiles" and "splitting a very wide table" as typical 1:1 uses.[^1]

### 3. Many-to-many (n:m): a join table
"Many-to-many relationships are not directly implemented with foreign keys between the two main tables." You add a **junction** (join) table with one FK to each side.[^1] PostgreSQL's docs give the same shape: "A table can have more than one foreign key constraint. This is used to implement many-to-many relationships."[^4]

**Pattern**
```sql
CREATE TABLE a_b (
  a_id bigint REFERENCES a ON DELETE CASCADE,
  b_id bigint REFERENCES b ON DELETE CASCADE,
  PRIMARY KEY (a_id, b_id)        -- the pair is the identity: no duplicate links
);
```

**In the job board:** `job_tags` (jobs ↔ tags) and `saved_jobs` (users ↔ jobs, plus a `saved_at` column).
```sql
CREATE TABLE job_tags (
  job_id bigint REFERENCES jobs ON DELETE CASCADE,   -- link dies with the job
  tag_id bigint REFERENCES tags ON DELETE RESTRICT,  -- tag in use can't be deleted
  PRIMARY KEY (job_id, tag_id)
);
CREATE INDEX job_tags_tag_id_idx ON job_tags (tag_id);   -- PK covers job-first lookups; this covers "jobs for tag X"
```
A join table can carry its own facts. `saved_jobs.saved_at` belongs to the *link*, not to the user or the job.

### 4. Self-reference
A FK can point at its own table. The docs' example is a tree with `parent_id integer REFERENCES tree`, where top-level rows have `NULL`.[^4] A job board would use this for nested job categories, if it had them.

## Drizzle mirror

Foreign keys live in the table definitions. Drizzle **relations** are separate: an app-level map for `db.query`, which "do not affect the database schema in any way and do not create foreign keys implicitly".[^5]

```ts
// packages/db/src/relations.ts
export const relations = defineRelations(schema, (r) => ({
  users: {
    profile: r.one.candidateProfiles({ from: r.users.id, to: r.candidateProfiles.userId }), // 1:1
  },
  companies: { jobs: r.many.jobs() },                                                       // 1:n
  jobs: {
    company: r.one.companies({ from: r.jobs.companyId, to: r.companies.id, optional: false }),
    tags: r.many.tags({                                                                     // n:m
      from: r.jobs.id.through(r.jobTags.jobId),   // through() skips over the join table
      to: r.tags.id.through(r.jobTags.tagId),
    }),
  },
}));

const job = await db.query.jobs.findMany({
  where: { id: 4 },
  columns: { title: true },
  with: { company: { columns: { name: true } }, tags: { columns: { name: true } } },
});
// real output: [{"title":"Backend Engineer (Node)","company":{"name":"Blue Fern"},
//   "tags":[{"name":"typescript"},{"name":"sql"},{"name":"node"}]}]
```
`defineRelations` is the Drizzle v1 API; the v0 `relations()` API was removed.[^6]

## Gotchas

> [!warning] Polymorphic "commentable_type + commentable_id" can't have a real FK
> One column pointing at different tables can't be a foreign key. The Drizzle docs note standard SQL has no built-in way to enforce it.[^1] Prefer one nullable FK per target table.

> [!warning] Drizzle relations don't protect data
> Without `.references()`, nothing in the database stops orphans, even if `defineRelations` makes queries work.[^5]

## Optional composite references

#level/senior A job may have no assigned recruiter. When recruiter identity spans company and user, the default MATCH SIMPLE skips a composite foreign-key check if any referencing field is null. MATCH FULL permits all-null or a complete valid pair. For a mandatory company and optional recruiter use separate mandatory company validation and a nullable composite reference with MATCH SIMPLE.[^lab19]

**PostgreSQL 19.0 example** · Both components are optional together. Save the example as `sql-relationships.sql` and run it in a fresh scratch session.

```sql
-- Both components are optional together.
CREATE TEMP TABLE staff(c int,u int,PRIMARY KEY(c,u));
CREATE TEMP TABLE assignment(c int,u int,
 FOREIGN KEY(c,u) REFERENCES staff MATCH FULL);
INSERT INTO assignment VALUES (NULL,NULL);
```

**Read the result** · An unassigned pair succeeds. (7,NULL) would fail under MATCH FULL even if company 7 exists.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). The fixture is independent of the full Job Board seed.

See [[SQL Joins]].

## Check yourself

> [!question]- Where does the FK go for "a company has many jobs"?
> On `jobs` (`jobs.company_id`): the many side.

> [!question]- What turns a 1:n into a 1:1?
> Making the FK unique, for example by making it the child's primary key.

> [!question]- Why does `job_tags` have a composite primary key?
> The pair (job, tag) is the identity of a link. It also stops the same tag being attached twice.

> [!ai] Verified (2026-11-29, PostgreSQL 19.0, drizzle-orm 1.0.0-rc.6, TypeScript 7.0.2)
> The tables ran on PostgreSQL 19.0, and the duplicate-profile error is real. `defineRelations` with `through()` type-checks under `tsc --strict`, and the `db.query.jobs.findMany` output above is the real result of running it with node-postgres against the seeded database.

## Related

[[SQL Tables and Keys]] · [[SQL Constraints]] · [[SQL Joins]] · [[SQL Normalization]] · [[src 2026-11-29 sql docs|Drizzle ORM sources]]

[^1]: [[src 2026-11-29 sql docs]]: drizzle `pg/relations-schema-declaration` (One-to-One, One-to-Many, Many-to-Many, Polymorphic Relations)
[^2]: [[src 2026-11-29 sql docs]]: drizzle `pg/relations` (indexes on foreign keys)
[^3]: [[src 2026-11-29 sql docs]]: postgres `ddl` (Foreign Keys: no automatic index on referencing columns)
[^4]: [[src 2026-11-29 sql docs]]: postgres `ddl` (Foreign Keys: self-referential, many-to-many)
[^5]: [[src 2026-11-29 sql docs]]: drizzle `pg/relations` (Foreign keys vs relations)
[^6]: [[src 2026-11-29 sql docs]]: drizzle `pg/v0-v1-changes` (Relational Queries v1 removed)

[^lab19]: [[src 2026-12-15 sql language and queries]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] SQL · 7 of 20
> [[SQL Types and Expressions|← Previous]] · [[_SQL|Topic map]] · [[SQL Joins|Next → Joins]]
