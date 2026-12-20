---
type: concept
status: draft
sources: ["[[src 2026-12-20 drizzle production data]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched]
---

# Drizzle Runtime Validation

> [!abstract] Validate a request at runtime
> An HTTP client submits a blank title plus open=false. A TypeScript insert type cannot inspect network data. Parse the payload before calling the database.[^1]

## Pattern

The stable drizzle-zod package derives runtime schemas. Refine a field, pick the allowed keys and use safeParse for a recoverable validation result. Supply ID, tenant and other trusted values separately. The RC guide uses the integrated ORM entry point.[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/34.ts` and run `npx tsx src/34.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { pool } from './db.ts'
import { jobs } from './schema.ts'
import { createInsertSchema } from 'drizzle-zod'
import { z } from 'zod'
try {
  // Validate a request at runtime.
  const input = createInsertSchema(jobs, { title: z.string().trim().min(1) })
    .pick({ title: true })
  console.log(input.safeParse({ title: '  ' }).success)
  console.log(input.parse({ title: ' Rust ', open: false }))
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. Whitespace failed. The second payload became { title: 'Rust' } without the submitted open flag. Stable drizzle-zod 0.8.3 and Zod 4.6.7 were used.[^2]

## Three schemas

**Which generator suits a partial edit?**

Use createUpdateSchema for mutable fields, then restrict editable keys. createInsertSchema describes creation and createSelectSchema describes reads. An API response with fewer fields than a full select needs its own projection. Generated and defaulted columns have different write requirements.[^1]

## Override policy

#level/mid **How does replacing a field differ from refining its generated schema?**

A direct replacement supplies the entire validator. A callback starts from the derived field schema. Retest nullability, optionality, coercion and transformations. A schema factory can centralize coercion policy. Never infer permission from a field being valid.[^1]

## Time of check

#level/senior **Two requests pass validation for the same title. Can both succeed?**

The unique constraint must decide the race. Parsing checks the submitted shape before either transaction commits. Translate the violated business key into a deliberate response. A preflight existence check can improve feedback but cannot enforce uniqueness.[^1]

## Check hostile fields

#level/mid Submit a blank title, then a trimmed title plus unexpected ownership and status fields.

> [!example]- Compare your result
> Reject the blank value. Keep only the trimmed title for this schema. Explicitly choose whether a real endpoint should strip or reject unknown keys.[^1]

## Check yourself

> [!question]- Will a valid parsed title prove that it is unique?
> No. The database decides uniqueness at write time.[^1]

> [!question]- Which generator suits a partial edit?
> Use createUpdateSchema for mutable fields, then restrict editable keys. createInsertSchema describes creation and createSelectSchema describes reads.[^1]

## Related

[[SQL Constraints]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle production data#Drizzle Runtime Validation]] · [[SQL Constraints]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle production data]].

> [!lesson-nav] Drizzle ORM · 34 of 37
> [[Drizzle Deterministic Seeding|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Caching and Replicas|Next → Drizzle Caching and Replicas]]
