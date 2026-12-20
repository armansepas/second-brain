---
type: howto
status: draft
sources: ["[[src 2026-12-20 drizzle connections]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched]
---

# Drizzle PostgreSQL Setup

> [!abstract] Connect a disposable board
> Give this course an empty PostgreSQL database. You’ll build two tables and load three listings. Keep production credentials out of the lab.[^1]

## Pattern

Use the node-postgres adapter for the stable path. A dialect determines syntax and column builders. A driver opens connections. The live guide also shows the preview Drizzle Postgres adapter. Follow the imports for the installed version.[^1]

## Start with an empty database

Use an empty, disposable PostgreSQL 19 database owned by your lab role. The exercises change its rows. In an empty Node project folder, set DATABASE_URL in the shell to that database’s connection string. Install the stable versions below. The later validation and seeding lessons use the optional packages here.[^2]

```sh
npm init -y
npm pkg set type=module
npm install --save-exact drizzle-orm@0.45.4 pg@8.23.1 drizzle-seed@0.3.1 drizzle-zod@0.8.3 zod@4.6.7
npm install -D --save-exact drizzle-kit@0.31.11 typescript@7.1.2 tsx@4.23.16 @types/pg@8.23.1 @types/node@26.6.12
mkdir -p src
```

Create these files at the indicated paths. The compiler settings enable strict checking, the schema describes tables, the pool connects the application and the Kit config points at the same database. The fixture inserts both teams before the jobs that reference them.[^2]

> [!example]- tsconfig.json
> ```json
> {"compilerOptions":{"target":"ES2022","module":"NodeNext","strict":true,"noEmit":true,"skipLibCheck":true,"types":["node"],"allowImportingTsExtensions":true},"include":["src","drizzle.config.ts"]}
> ```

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

> [!example]- src/db.ts
> ```ts
> import { Pool } from 'pg'
> import { drizzle } from 'drizzle-orm/node-postgres'
> import * as schema from './schema.ts'
>
> if (!process.env.DATABASE_URL) throw Error('Set DATABASE_URL to the empty lab database')
> export const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 4 })
> export const db = drizzle(pool, { schema }) // Register tables and relations.
> ```

> [!example]- drizzle.config.ts
> ```ts
> import { defineConfig } from 'drizzle-kit'
> export default defineConfig({
>   dialect: 'postgresql',
>   schema: './src/schema.ts',
>   out: './drizzle',
>   dbCredentials: { url: process.env.DATABASE_URL! },
>   strict: true, // Confirm push changes in this lab.
> })
> ```

> [!example]- src/fixture.ts
> ```ts
> import { db, pool } from './db.ts'
> import { teams, jobs } from './schema.ts'
> try {
>   await db.transaction(async tx => {
>     await tx.insert(teams).values([{ id: 1, name: 'Core' }, { id: 2, name: 'Design' }])
>     await tx.insert(jobs).values([
>       { id: 1, teamId: 1, title: 'Rust', slots: 2 },
>       { id: 2, teamId: 1, title: 'QA', open: false },
>       { id: 3, teamId: 1, title: 'Web' },
>     ]) // Design has no listings.
>   })
> } finally { await pool.end() }
> ```

From the project root, generate SQL, inspect the new migration before applying it, then load the fixture once. Kit records migration history. The fixture has no such journal.[^2]

```sh
npx tsc --noEmit
npx drizzle-kit generate --name=board
# Review drizzle/0000_board.sql here.
npx drizzle-kit check
npx drizzle-kit migrate
npx tsx src/fixture.ts
```

## Run the example

After the setup above. Save this as `src/2.ts` and run `npx tsx src/2.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { sql } from 'drizzle-orm'
try {
  console.log(await db.execute(sql`select current_database() as name`).then(r => r.rows))
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. The probe returned the name of the isolated database. Run the fixture exactly once.[^2]

## Four files

The application imports src/db.ts to create a pool and a Drizzle client. Kit reads drizzle.config.ts in its own process. Both processes need the intended database URL. A successful migration on one database cannot populate a different one.[^1]

## First probe #level/mid

It reveals which database answered the request. Check the host and role as well when environments reuse database names. A missing environment variable should fail at startup before any schema operation.[^1]

## Adapter choice #level/senior

Only when the existing adapter and transport support the target. Node TCP, an HTTP endpoint, a WebSocket session and local PGlite have different setup and transaction capabilities. Verify the actual operations and runtime before switching.[^1]

## Existing systems #level/senior

Pull a representation into a separate directory and compare it with the live objects. Decide which system owns future migrations. Replaying a fresh CREATE baseline against an existing database can collide with every existing table.[^1]

## Check yourself

> [!question]- What happens if you run the fixture again?
> The explicit primary keys collide. Both inserts share a transaction.[^1]

> [!question]- A service already owns the database schema. How do you adopt Drizzle?
> Pull a representation into a separate directory and compare it with the live objects.[^1]

## Related

[[SQL Tables and Keys]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle connections#Drizzle PostgreSQL Setup]] · [[SQL Tables and Keys]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle connections]].
