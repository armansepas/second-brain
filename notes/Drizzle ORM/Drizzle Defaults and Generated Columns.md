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

# Drizzle Defaults and Generated Columns

> [!abstract] Decide who computes the value
> A recruiter edits a title. A generated search key should follow every edit, while the creation time should stay fixed.[^1]

## Pattern

Use default(value) for a constant or defaultNow() for an insertion-time database expression. A default applies when omitted or requested with DEFAULT. Explicit null is a supplied value. generatedAlwaysAs describes a derived column constrained by PostgreSQL’s expression rules.[^1]

```mermaid
flowchart TB
 A["Insert omits created"] --> B["Database default"] --> C["Generated slug"]
```
*Decide who computes the value in the job board exercise.*[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/6.ts` and run `npx tsx src/6.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { sql } from 'drizzle-orm'
import { pgTable, timestamp, text } from 'drizzle-orm/pg-core'
try {
  // Decide who computes the value.
  const search = pgTable('search', {
    title: text().notNull(),
    slug: text().generatedAlwaysAs(sql`lower(title)`),
    created: timestamp().defaultNow(),
  })
  console.log(db.insert(search).values({ title: 'QA' }).toSQL())
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. The insert plan contains title and created but omits the generated slug.[^2]

## Three clocks

**When should you use a database default instead of $defaultFn?**

Use a database default when every writer must receive the same behavior. $defaultFn and $onUpdateFn are ORM runtime hooks. They do not install database triggers. A direct SQL writer bypasses them.[^1]

## Identity policy

#level/mid **How do always and by-default identity differ when importing old IDs?**

A by-default identity accepts an explicit value. An always identity normally rejects it unless explicitly overridden. Use generatedAlwaysAsIdentity or generatedByDefaultAsIdentity on supported integer builders. Check the underlying sequence after an explicit-ID import to avoid later collisions.[^1]

## Derived search

#level/senior **Why might a generated search expression be rejected?**

A stored generation expression needs permitted immutable operations on the current row. Inspect generated SQL and function volatility. A same-row normalization may fit. A changing lookup from another table needs a query, maintained projection or separate refresh strategy.[^1]

## Trace an update

#level/mid Change a row’s title from QA to Test. Compare the generated value, creation timestamp and an ORM-only update hook under a direct SQL edit.

> [!example]- Compare your result
> The generated expression sees the new title. Creation time stays fixed. An ORM-only hook cannot run on a direct database edit.[^1]

## Check yourself

> [!question]- Does the sample turn spaces into hyphens?
> No. The expression only lowercases title.[^1]

> [!question]- When should you use a database default instead of $defaultFn?
> Use a database default when every writer must receive the same behavior.[^1]

## Related

[[SQL Types and Expressions]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle schema types#Drizzle Defaults and Generated Columns]] · [[SQL Types and Expressions]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle schema types]].

> [!lesson-nav] Drizzle ORM · 6 of 37
> [[Drizzle PostgreSQL Column Types|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Custom Types|Next → Drizzle Custom Types]]
