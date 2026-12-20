---
type: concept
status: draft
sources: ["[[src 2026-12-20 drizzle schema types]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched]
---

# Drizzle Schema Declarations

> [!abstract] A field has two names
> The API sends teamId while SQL stores team_id. A table declaration describes their correspondence and lets the compiler check inserts.[^1]

## Pattern

Use pgTable with the physical table name and an object of column builders. Export every managed object from files matched by Kit. An explicit SQL column name wins over inferred naming. Keep schema imports free of startup side effects.[^1]

## The shared schema

Save this file for [[Drizzle PostgreSQL Setup]]. It defines both tables. The final two declarations make the navigation paths available to the relational query API.[^1]

> [!example]- src/schema.ts
> ```ts
> import { relations } from 'drizzle-orm'
> import { pgTable, integer, text, boolean, index, unique } from 'drizzle-orm/pg-core'
>
> export const teams = pgTable('teams', {
>   id: integer().primaryKey(),
>   name: text().notNull(),
> })
>
> export const jobs = pgTable('jobs', {
>   id: integer().primaryKey(),
>   teamId: integer('team_id').notNull().references(() => teams.id),
>   title: text().notNull(),
>   open: boolean().notNull().default(true),
>   slots: integer().notNull().default(1),
> }, t => [
>   unique('one_title').on(t.teamId, t.title),
>   index('team_feed').on(t.teamId, t.id),
> ])
>
> // Describe both directions for the stable relational API.
> export const teamLinks = relations(teams, ({ many }) => ({ jobs: many(jobs) }))
> export const jobLinks = relations(jobs, ({ one }) => ({
>   team: one(teams, { fields: [jobs.teamId], references: [teams.id] }),
> }))
> ```

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/4.ts` and run `npx tsx src/4.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { jobs } from './schema.ts'
try {
  // A field has two names.
  type NewJob = typeof jobs.$inferInsert
  const draft: NewJob = { id: 8, teamId: 1, title: 'Writer' }
  const plan = db.insert(jobs).values(draft).returning().toSQL()
  console.log(plan) // Building the plan writes nothing.
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. The plan contains team_id and DEFAULT for omitted open and slots. No row was added.[^2]

## Two models

**Why can an insert omit open while a selected job has a Boolean?**

Use typeof jobs.$inferInsert for the write shape and typeof jobs.$inferSelect for a complete read. A non-null column with a database default can be omitted when inserting. A partial projection still has its own narrower result type.[^1]

## Naming policy

#level/mid **Which name belongs in values, teamId or team_id?**

Use the TypeScript key teamId. The builder resolves it to team_id. With an inferred snake_case policy align Kit and the runtime. Inspect a diff before changing casing on an existing table because physical names may change.[^1]

## Discovery

#level/senior **Kit generated a drop for a table still used by the app. What should you inspect?**

Check schema globs, named exports and the selected config before applying anything. A table reachable by runtime imports can be absent from Kit’s model. For multi-file schemas verify the complete export set against the previous snapshot.[^1]

## Inspect the write type

#level/mid Remove teamId from the draft and run the compiler. Then restore it and omit open.

> [!example]- Compare your result
> The first edit loses a required key. The second still compiles because open has a default. Keep explicit IDs in this fixture.[^1]

## Check yourself

> [!question]- Could you omit title from the draft?
> No. It is required and has no default.[^1]

> [!question]- Why can an insert omit open while a selected job has a Boolean?
> Use typeof jobs.$inferInsert for the write shape and typeof jobs.$inferSelect for a complete read.[^1]

## Related

[[SQL Tables and Keys]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle schema types#Drizzle Schema Declarations]] · [[SQL Tables and Keys]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle schema types]].

> [!lesson-nav] Drizzle ORM · 4 of 37
> [[Drizzle Connection Lifecycle|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle PostgreSQL Column Types|Next → Drizzle PostgreSQL Column Types]]
