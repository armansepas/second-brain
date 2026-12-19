---
type: concept
status: draft
sources: ["[[src 2026-11-29 zod docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid]
aliases: [refine, superRefine, transform, pipe, z.input z.output]
tags: [zod, validation, typescript]
---

# Zod Refinements and Transforms

> [!abstract] In one breath
> A **refinement** adds a custom rule Zod doesn't have, like "end date after start date". A **transform** changes the value, like `"7"` becoming `7`. Transforms make a schema's *input* type differ from its *output* type, and that matters for forms.

## The story

Two rules in the job application can't be written with built-in checks:
- A past job's `end` can't be before its `start`. That compares **two fields**.
- Jobs shouldn't overlap. That compares **items in a list**.

The careers API also gets years of experience as the text `" 7 "`, but your code wants the number `7`.

## The picture

```mermaid
flowchart LR
  IN["input<br/>z.input"] --> T["type & format checks<br/>z.string(), z.iso.date()…"]
  T -->|"all ok"| R["refinements<br/>.refine / .superRefine"]
  T -->|"type broken"| X["stop: refinements are skipped"]
  R --> TR["transforms<br/>.transform / .pipe"]
  TR --> OUT["output<br/>z.output = z.infer"]
```
*Refinements only run on data whose type is already valid. Transforms reshape the result, which is why the output type can differ from the input type.*[^1]

## How it works

### 1. `.refine()`: one custom rule
**Pattern**
```ts
schema.refine((value) => booleanCheck, {   // return true when valid; never throw
  error: "message",                        // the issue's message
  path: ["field"],                         // which field the error belongs to
})
```

**In the job application** (`src/features/apply/schema.ts`)
```ts
export const PastJob = z
  .object({
    company: z.string().trim().min(1, "Company is required"),
    role: z.string().trim().min(1, "Role is required"),
    start: z.iso.date("Use YYYY-MM-DD"),
    end: z.iso.date("Use YYYY-MM-DD"),
  })
  .refine((job) => job.end >= job.start, {   // ISO dates compare correctly as strings
    error: "End date can't be before start date",
    path: ["end"],                           // put the error on `end`, not on the whole job
  })
// start 2022-05-01, end 2021-01-01 → ❌ path ["end"]: "End date can't be before start date"
```
Without `path`, the issue sits on the object itself (`path: []`), and no form field would show it.[^1]

### 2. `.superRefine()`: several issues, any path
Use it when one rule can produce several errors, or the errors belong to different items.[^2]

**In the job application:** overlapping jobs.
```ts
const PastJobs = z.array(PastJob).superRefine((jobs, ctx) => {
  const sorted = [...jobs].sort((a, b) => a.start.localeCompare(b.start))  // oldest first
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].start < sorted[i - 1].end) {                             // starts before the previous one ended
      ctx.addIssue({
        code: "custom",
        message: `Overlaps with ${sorted[i - 1].company}`,
        path: [jobs.indexOf(sorted[i]), "start"],                          // point at the exact job's start field
        input: jobs,
      })
    }
  }
})
// Acme 2019→2021-06, Globex 2021-01→2023 → ❌ path [1, "start"]: "Overlaps with Acme"
```
`.check()` is the lower-level API beneath both. Reach for it only for performance or full control.[^2]

### 3. Async refinements
Use them for rules that need the server, like "this email already applied". They require `.parseAsync`/`.safeParseAsync`.[^1]
```ts
// alreadyApplied(email): your API call returning true/false
const Email = z.email().refine(async (e) => !(await alreadyApplied(e)), { error: "Already applied with this email" })
await Email.safeParseAsync("ada@example.com")   // ❌ "Already applied with this email"
```

### 4. Transforms and pipes
A **transform** changes the value after it passes validation. A **pipe** feeds one schema's output into another schema.[^3]

**Pattern**
```ts
z.string().transform((s) => s.length)        // string in → number out
z.string().pipe(z.coerce.number<string>())   // validate as string, then coerce and validate as number
```

**In the job application:** years arrive as text from the partner API.
```ts
const YearsFromApi = z.string().trim()                     // " 7 " → "7"
  .pipe(z.coerce.number<string>().int().min(0).max(60))   // "7" → 7, then the number rules
// " 7 " → ✅ 7      "abc" → ❌ expected number, received NaN
```
The `<string>` on `z.coerce.number<string>()` sets its input type. Without it, the pipe doesn't type-check, because a coerced schema's input type defaults to `unknown`.[^4]

### 5. Input type vs output type
| | `z.input<typeof S>` | `z.output<typeof S>` (= `z.infer`) |
|---|---|---|
| `YearsFromApi` | `string` | `number` |
| `z.string().transform(s => s.split(","))` | `string` | `string[]` |

**Why forms care:** a form holds what the user typed, which is the **input** type. TanStack Form validates with your schema but passes the *input* values to `onSubmit`, so run `schema.parse(value)` there to get the transformed output. See [[TanStack Form Validation]].

## Gotchas

> [!warning] Refinements skip when the type is already broken
> If `end` isn't a valid date, you get "Use YYYY-MM-DD" and the date-order refine **doesn't run** (real output).
> That's on purpose: refinements only see data of the right shape. Advanced: the `when` option changes this.[^1]

> [!conflict] Re-checked 2026-11-29 on zod 4.6.7: a **format** error does not stop the refine
> `{ start: "2024-05-01", end: "2023-1-1" }` gives **both** "Use YYYY-MM-DD" and "End must be after start". Only a wrong **type** (`end: 5`), a missing key or a bad enum value skips it.
> The claim above seems to come from an example where the refine passed anyway. Found while building [[Zod Capstone - Job Board Shared Validators]]. Which wording should stay?

> [!warning] Never throw inside a refine or transform
> Zod doesn't catch it, and your app crashes. Return `false` from a refine, or add an issue with `ctx`.[^1]

## Check yourself

> [!question]- Why put `path: ["end"]` on the refine?
> So the error attaches to the `end` field instead of the whole object, and the form can show it under that input.

> [!question]- `.refine` vs `.superRefine`?
> `refine` gives one custom issue from a true/false check. `superRefine` can add several issues, with any code and path.

> [!question]- What type does a form hold if the schema transforms values?
> The input type (`z.input`). The output only exists after parsing.

> [!ai] Verified (2026-11-29, zod 4.6.7, TypeScript 7.0)
> All snippets pass `tsc --strict`, and the input/output types were checked with type assertions. Every ✅/❌ line is real `tsx` output, including the skipped refine and the overlap error at `[1, "start"]`.
> The `<string>` generic requirement was found by `tsc` rejecting the pipe without it. That observation is from the type checker, not the docs.

## Related

[[Zod Objects and Arrays]] · [[Zod Error Messages]] · [[TanStack Form Validation]] · [[TanStack Form Listeners and Linked Fields]]

[^1]: [[src 2026-11-29 zod docs]]: api (Refinements → refine, error, path, async, when)
[^2]: [[src 2026-11-29 zod docs]]: api (superRefine, check)
[^3]: [[src 2026-11-29 zod docs]]: api (Pipes, Transforms)
[^4]: [[src 2026-11-29 zod docs]]: api (Coercion → Customizing the input type)

> [!lesson-nav] Zod · 5 of 8
> [[Zod Objects and Arrays|← Previous]] · [[_Zod|Topic map]] · [[Zod Error Messages|Next → Error Messages]]
