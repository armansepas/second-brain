---
type: concept
status: draft
sources: ["[[src 2026-11-29 zod docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior]
aliases: [what is Zod, runtime validation]
tags: [zod, validation, typescript]
---

# Zod Overview

> [!abstract] In one breath
> TypeScript types disappear when your code runs, so they can't check data from the outside world. A Zod **schema** is a runtime check that also produces the TypeScript type, so you write the shape once and get both.

## The story

Your careers page receives job applications from a form, and later from a partner API.
You typed the payload as `JobApplication`, so the code compiles. Then an applicant sends `yearsOfExperience: "seven"`, and your "sort by experience" breaks in production.
The type was a promise nobody checked. Zod is the checker.

## The picture

```mermaid
flowchart LR
  OUT["Outside world<br/>form, API, env vars, files"] -->|"unknown data"| Z{"Zod schema<br/>.safeParse()"}
  Z -->|"valid"| IN["Your code<br/>fully typed data"]
  Z -->|"invalid"| ERR["Issues<br/>path + message"]
  S["One schema"] -. "z.infer" .-> T["TypeScript type"]
  S -.-> Z
```
*Untrusted data passes through the schema at the edge. Inside, you can trust the types, and the same schema also generates them.*[^1]

## How it works

### 1. Types are erased at runtime
**Pattern:** an annotation is a claim the compiler can't check against real data.
```ts
type App = { name: string; yearsOfExperience: number }
const app: App = JSON.parse(body)   // compiles fine, but nothing checked it
```

**In the job application:** this ran for real.
```ts
const fromServer: AppType = JSON.parse('{"name":"Ada","yearsOfExperience":"seven"}')
typeof fromServer.yearsOfExperience // "string", even though the type says number
```

### 2. A schema checks the data and *is* the type
A **schema** is an object describing a shape. Parsing data through it returns the data if valid, or the problems if not.[^2]

**Pattern**
```ts
import * as z from "zod"
const User = z.object({ name: z.string() })   // runtime description of the shape
type User = z.infer<typeof User>              // the TS type, generated from it
```

**In the job application:** the same bad payload, parsed at the boundary.
```ts
const result = JobApplication.safeParse(body)  // body is `unknown`, which is honest
// result.success === false
// issues → [ "yearsOfExperience: Whole years only" ]   (real output)
```

### 3. Where Zod sits in an app
Validate wherever data **enters** your code. Everything after that point is trusted.

| Edge | Example | Why |
|---|---|---|
| Forms | the job application form | users type anything |
| API boundary | the request body on the server, a `fetch` response | other systems change without telling you |
| Environment | `PORT`, `HIRING_OPEN` | env vars are always strings |
| Files and storage | `localStorage`, JSON configs | old or hand-edited data |

**In the job application:** env vars arrive as strings, so the schema converts them.
```ts
const Env = z.object({
  PORT: z.coerce.number<string>().int().default(3000), // "8080" → 8080
  HIRING_OPEN: z.stringbool().default(true),           // "no" → false
})
Env.parse({ PORT: "8080", HIRING_OPEN: "no" })         // { PORT: 8080, HIRING_OPEN: false }
```
[^3]

### 4. Standard Schema: why other libraries accept Zod
**Standard Schema** is a shared interface that most TypeScript validation libraries implement, Zod included.[^4]
A library that accepts "any Standard Schema" can take a Zod schema without a special adapter. That's how [[TanStack Form Validation]] can use `validators: { onChange: JobApplication }`.

## Use it when / skip it when

| Use it when | Skip it when |
|---|---|
| data crosses a boundary (form, network, env, file) | the value is created and used only inside your own typed code |
| you want one source for both the type and the check | a single `typeof x === "string"` is all you need |

> [!tip] Requirements
> TypeScript 5.5 or later, with `"strict": true` in `tsconfig.json`.[^5]

## Gotchas

> [!warning] Parsing returns a copy
> `.parse` returns a **deep clone** of the input. Use the returned value, not the original object.[^2]

## Check yourself

> [!question]- Why doesn't `const app: App = JSON.parse(body)` protect you?
> Types are erased when the code runs. The annotation is never compared to the actual data, so a string can sit where a number was promised.

> [!question]- Where should validation happen?
> At the edges, wherever data enters: forms, request bodies, fetch responses, env vars and files. Inside, trust the parsed types.

> [!question]- Why can TanStack Form use a Zod schema directly?
> Zod implements Standard Schema, the shared interface TanStack Form accepts.

> [!ai] Verified (2026-11-29, zod 4.6.7, TypeScript 7.0, `tsc --strict`)
> Every snippet was type-checked and run with `tsx`. The outputs shown ("string", "Whole years only", `{ PORT: 8080, HIRING_OPEN: false }`) are real.
> The schema exposes `~standard` with vendor `zod`, version 1.

## Related

[[Zod Basics]] · [[_Zod|Zod]] · [[TanStack Form Validation]]

[^1]: [[src 2026-11-29 zod docs]]: index (Introduction), basics (Inferring types)
[^2]: [[src 2026-11-29 zod docs]]: basics (Parsing data)
[^3]: [[src 2026-11-29 zod docs]]: api (Coercion, Stringbools, Defaults)
[^4]: [[src 2026-11-29 zod docs]]: library-authors
[^5]: [[src 2026-11-29 zod docs]]: index (Requirements)

> [!lesson-nav] Zod · 1 of 8
> [[_Zod|← Previous]] · [[_Zod|Topic map]] · [[Zod Basics|Next → Basics]]
