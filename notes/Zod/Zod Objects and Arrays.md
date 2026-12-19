---
type: concept
status: draft
sources: ["[[src 2026-11-29 zod docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [z.object, z.array, pick omit extend partial, discriminatedUnion]
tags: [zod, validation, typescript]
---

# Zod Objects and Arrays

> [!abstract] In one breath
> `z.object` and `z.array` combine single fields into real data shapes. `pick`, `omit`, `extend` and `partial` reshape an existing schema, so a form step or a draft never needs a second, drifting copy.

## The story

The job application is an object with a **list** of past jobs.
It's also a 3-step form, and each step should validate only its own fields. Copy-pasting the fields into three step schemas would drift the first time someone edits one of them.
So you write **one** full schema and derive the steps from it.

## The picture

```mermaid
flowchart TD
  FULL["JobApplication<br/>(the one source)"] -->|".pick({ name, email })"| S1["Step 1 · Contact"]
  FULL -->|".pick({ role, yearsOfExperience })"| S2["Step 2 · Role"]
  FULL -->|".pick({ pastJobs })"| S3["Step 3 · History"]
  FULL -->|".partial()"| DR["Draft<br/>(everything optional)"]
  FULL -->|".extend({ coverLetter })"| CL["With cover letter"]
  PJ["PastJob object"] -->|"z.array(PastJob)"| FULL
```
*Everything comes from one schema. Change a rule once and every derived schema follows.*[^1]

## How it works

### 1. Objects
**Pattern**
```ts
const Person = z.object({
  name: z.string(),
  age: z.number().optional(),   // a key that may be missing
})
```
All keys are required unless marked optional.[^1]

**What happens to unknown keys?** This is decided when you create the object (real outputs):

| Constructor | Input `{ name, email, isAdmin: true }` |
|---|---|
| `z.object` | ✅ **strips** `isAdmin` and returns `{ name, email }` |
| `z.strictObject` | ❌ `Unrecognized key: "isAdmin"` |
| `z.looseObject` | ✅ keeps `isAdmin` |

> [!tip] Stripping protects you
> If a client sneaks in `isAdmin: true`, the default `z.object` silently drops it before your code sees it.

### 2. Arrays
**Pattern**
```ts
z.array(z.string()).min(1).max(5)   // 1 to 5 items
z.array(z.string()).nonempty()      // same as .min(1)
```
[^2]

**In the job application** (`src/features/apply/schema.ts`)
```ts
export const PastJob = z.object({
  company: z.string().trim().min(1, "Company is required"),
  role: z.string().trim().min(1, "Role is required"),
  start: z.iso.date("Use YYYY-MM-DD"),   // from <input type="date">
  end: z.iso.date("Use YYYY-MM-DD"),
})                                         // a cross-field rule comes next, in Refinements

pastJobs: z.array(PastJob).max(10, "List at most 10 jobs"),
// a bad item reports its index in the path: ["pastJobs", 0, "company"] → "Company is required"
```

### 3. Reshape without copying
| Method | Does | Job application use |
|---|---|---|
| `.pick({ a: true })` | keep only these keys | a schema per form step |
| `.omit({ a: true })` | drop these keys | the public profile without `email` |
| `.extend({ … })` | add or overwrite keys | the senior form adds `coverLetter` |
| `.partial()` | make all (or some) keys optional | autosaved drafts |
| `.required()` | the reverse: make keys required | the final review requires `portfolioUrl` |
[^1]

**In the job application**
```ts
export const ContactStep = JobApplication.pick({ name: true, email: true })   // { name: string; email: string }
export const Draft = JobApplication.partial()                                  // {} is a valid draft
export const SeniorApplication = JobApplication.extend({ coverLetter: z.string().max(2000) })
```

> [!tip] Spread instead of `.extend()`
> `z.object({ ...A.shape, extra: z.string() })` does the same thing with plain JavaScript. It's cheaper for the TypeScript compiler when you chain many extends.[^1]

### 4. Unions and discriminated unions
A **union** means "one of these schemas". A **discriminated union** uses a shared key (the *discriminator*) to pick the right schema directly, with clearer errors.[^3]

**In the job application:** how the applicant wants to be contacted.
```ts
const ContactMethod = z.discriminatedUnion("method", [          // "method" decides the branch
  z.object({ method: z.literal("email"), email: z.email() }),
  z.object({ method: z.literal("phone"), phone: z.e164() }),     // E.164 phone format, e.g. +49151…
])
// { method: "phone", email: "a@b.co" } → ❌ phone: expected string, received undefined
// { method: "fax" }                    → ❌ method: Invalid discriminator value. Expected 'email' | 'phone'
```
A plain `z.union([z.string(), z.number()])` given `true` only says "Invalid input" (real output). The discriminated version tells you *which* branch and *which* field.

### 5. Records
`z.record(keySchema, valueSchema)` describes objects whose keys you don't know in advance.[^4]
```ts
const Skills = z.record(z.string(), z.int().min(0))   // { react: 4, sql: 2 }
// { react: -1 } → ❌ react: Too small: expected number to be >=0
```

## Gotchas

> [!warning] `.nonempty()` doesn't change the type in Zod 4
> `z.array(z.string()).nonempty()` still infers `string[]` (checked with `tsc`), so TypeScript won't stop you from indexing `[0]` unsafely.

> [!warning] `.extend()` throws on refined objects
> `.extend()` throws if the object has a `.refine()` on it. Use `.safeExtend()`, or refine *after* extending.[^1]

> [!conflict] Re-checked 2026-11-29 on zod 4.6.7: it only throws when you **overwrite** a key
> On a refined object, `.extend({ b: z.string() })` (a new key) works. `.extend({ a: z.number() })` (an existing key) throws "Cannot overwrite keys on object schemas containing refinements". The docs ([[src 2026-11-29 zod docs]]) say it always throws. Found while building [[Zod Capstone - Job Board Shared Validators]].

## Check yourself

> [!question]- Why derive step schemas with `.pick` instead of writing new ones?
> One source of truth. A rule changed on `JobApplication` updates every step automatically.

> [!question]- What does `z.object` do with keys it doesn't know?
> It strips them from the result. `strictObject` rejects them, and `looseObject` keeps them.

> [!question]- When is a discriminated union better than a union?
> When the options share a key that says which shape it is. Parsing goes straight to that branch, and errors point to the right field.

> [!ai] Verified (2026-11-29, zod 4.6.7, TypeScript 7.0)
> Every result shown is real `tsx` output. The `pick`/`extend`/`omit`/`required` types and `nonempty() → string[]` were checked with `tsc --strict` type assertions.

## Related

[[Zod Primitives and Strings]] · [[Zod Refinements and Transforms]] · [[TanStack Form Core Concepts]] (array fields)

[^1]: [[src 2026-11-29 zod docs]]: api (Objects, strictObject, looseObject, extend, safeExtend, pick, omit, partial, required)
[^2]: [[src 2026-11-29 zod docs]]: api (Arrays)
[^3]: [[src 2026-11-29 zod docs]]: api (Unions, Discriminated unions)
[^4]: [[src 2026-11-29 zod docs]]: api (Records)

> [!lesson-nav] Zod · 4 of 8
> [[Zod Primitives and Strings|← Previous]] · [[_Zod|Topic map]] · [[Zod Refinements and Transforms|Next → Refinements and Transforms]]
