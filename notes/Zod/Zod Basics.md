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
aliases: [z.infer, safeParse, parse vs safeParse, ZodError]
tags: [zod, validation, typescript]
---

# Zod Basics

> [!abstract] In one breath
> Define a schema, then check data with `.parse` (throws), `.safeParse` (returns a result) or `.validate` (returns a boolean). Use `z.infer` to get the TypeScript type from the schema.

## The story

The job application needs its first schema, before any fancy rules. You want three things from it:
1. It rejects bad data.
2. It tells you *what* was wrong.
3. You never have to write the `JobApplication` type by hand.

## The picture

```mermaid
flowchart TD
  D["unknown data"] --> Q{"Which method?"}
  Q -->|".parse()"| P["valid → typed copy<br/>invalid → throws ZodError"]
  Q -->|".safeParse()"| S["{ success: true, data }<br/>or { success: false, error }"]
  Q -->|".validate()"| V["true / false<br/>no error details"]
  Q -->|"async rules inside?"| A[".parseAsync() / .safeParseAsync()"]
```
*Pick the method by what you need back: the data, a result to branch on, or just yes/no.*[^1]

## How it works

### 1. Define a schema
**Pattern**
```ts
import * as z from "zod"                    // the docs' import style
const Player = z.object({ username: z.string(), xp: z.number() })
```

**In the job application** (`src/features/apply/schema.ts`). The rules get explained in later notes.
```ts
export const JobApplication = z.object({
  name: z.string().trim().min(2, "At least 2 characters"),
  email: z.email("Not a valid email"),
  yearsOfExperience: z.int("Whole years only").min(0).max(60),
  role: z.enum(["frontend", "backend", "fullstack", "design"]),
  pastJobs: z.array(PastJob).max(10, "List at most 10 jobs"),   // PastJob: see Objects and Arrays
  portfolioUrl: z.httpUrl("Must be an http(s) link").optional(),
})
```

### 2. `.parse` vs `.safeParse` vs `.validate`
| Method | Valid input | Invalid input | Use when |
|---|---|---|---|
| `.parse(x)` | returns typed data | **throws** `ZodError` | bad data is truly exceptional (config at startup) |
| `.safeParse(x)` | `{ success: true, data }` | `{ success: false, error }` | user input: you expect mistakes |
| `.validate(x)` | `true` | `false` | only yes/no matters; it's up to 16× faster on invalid input |
[^1]

**In the job application:** the user typed bad values. These outputs are real.
```ts
const r = JobApplication.safeParse({ name: "A", email: "ada@", yearsOfExperience: 7.5, role: "ceo", pastJobs: [] })
if (!r.success) {
  r.error.issues  // one entry per problem, all collected in one pass:
  // [ { path: ["name"],              code: "too_small",      message: "At least 2 characters" },
  //   { path: ["email"],             code: "invalid_format", message: "Not a valid email" },
  //   { path: ["yearsOfExperience"], code: "invalid_type",   message: "Whole years only" },
  //   { path: ["role"],              code: "invalid_value",  message: 'Invalid option: expected one of "frontend"|"backend"|"fullstack"|"design"' } ]
} else {
  r.data          // fully typed JobApplication
}
```

### 3. Read an issue
Each **issue** has a `path` (where), a `code` (what kind of problem) and a `message` (for humans).[^2]
`path` is an array like `["pastJobs", 0, "end"]`, which is how you find the right form field. See [[Zod Error Messages]].

### 4. Get the type for free
**Pattern**
```ts
type Player = z.infer<typeof Player>   // { username: string; xp: number }
```

**In the job application**
```ts
export type JobApplication = z.infer<typeof JobApplication>
// role → "frontend" | "backend" | "fullstack" | "design"
// portfolioUrl → string | undefined
```
When a schema *transforms* data, its input and output types differ: `z.input<typeof S>` is what goes in, and `z.output<typeof S>` (same as `z.infer`) is what comes out.[^1] More in [[Zod Refinements and Transforms]].

## Gotchas

> [!warning] Async rules need async parse
> If a schema has an `async` refinement or transform, plain `.parse`/`.safeParse` throws: "Encountered Promise during synchronous parse. Use .parseAsync() instead." (real message).[^1]

> [!warning] Name the schema and type the same
> `const JobApplication` and `type JobApplication` can share a name. TypeScript keeps values and types apart, and the docs use this pattern.

## Check yourself

> [!question]- Form input from a user: `.parse` or `.safeParse`?
> `.safeParse`. Mistakes are expected, so you want a result to branch on, not an exception.

> [!question]- What do you use to get the TypeScript type?
> `z.infer<typeof Schema>`, or `z.input`/`z.output` when a transform makes them differ.

> [!ai] Verified (2026-11-29, zod 4.6.7, TypeScript 7.0)
> The schema and type assertions pass `tsc --strict`. The `safeParse` issue list and the async error message are real `tsx` output. `.validate()` returned `true`/`false` as documented.

## Related

[[Zod Overview]] · [[Zod Primitives and Strings]] · [[Zod Error Messages]]

[^1]: [[src 2026-11-29 zod docs]]: basics (Parsing data, Handling errors, Inferring types)
[^2]: [[src 2026-11-29 zod docs]]: error-customization (intro)

> [!lesson-nav] Zod · 2 of 8
> [[Zod Overview|← Previous]] · [[_Zod|Topic map]] · [[Zod Primitives and Strings|Next → Primitives and Strings]]
