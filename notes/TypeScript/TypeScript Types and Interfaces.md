---
type: concept
status: draft
sources: ["[[src 2026-12-16 typescript language and compiler]]", "[[src 2026-11-29 typescript docs]]"]
created: 2026-11-29
updated: 2026-12-16
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid, senior]
aliases: [type vs interface, type alias, interface, intersection types, object types]
tags: [enriched, typescript, language]
---

# TypeScript Types and Interfaces

> [!abstract] In one breath
> An **object type** describes the properties a value must have. You can name it with a `type` alias or an `interface`: they are almost interchangeable, but only `interface` can be re-opened and only `type` can name unions and other non-object types.

## The story

The job board's domain model (see [[_Job Board|Job Board]]) has `Job`, `Company` and `Application`. Every page, API route and test touches them.
Writing `{ title: string; salaryMin: number; … }` inline in 20 places means 20 places to update when you add `currency`.
So you name each shape once in `apps/web/src/jobs/types.ts`, and everything imports it.

## The picture

```mermaid
flowchart TD
  Q{"What are you naming?"} -->|"a union, tuple, primitive,<br/>or mapped/conditional type"| T["type"]
  Q -->|"an object shape"| O{"Must others add fields<br/>to it later?"}
  O -->|"yes: a global like Window,<br/>or a library's types"| I["interface<br/>(declaration merging)"]
  O -->|"no"| E["either works:<br/>the handbook's heuristic is interface"]
```
*Only two things force a choice: unions need `type`, re-opening needs `interface`.*[^1]

## How it works

### 1. Object types: required, optional, readonly
**Pattern**
```ts
interface Company {
  id: string          // required
  website?: string    // optional: may be missing
  readonly slug: string  // can't be reassigned (a type-check only, nothing at runtime)
}
```
[^2]

**In the job board** (`apps/web/src/jobs/types.ts`): the shared model, with literal unions for the fixed choices.
```ts
export type Seniority = "junior" | "mid" | "senior" | "lead"
export type JobStatus = "draft" | "open" | "closed"

export interface Job {
  readonly id: string            // ids never change after creation
  companyId: string
  title: string
  location: string
  remote: boolean
  seniority: Seniority           // only these four strings are allowed
  salaryMin: number
  salaryMax: number
  currency: "EUR" | "USD" | "GBP"
  tags: string[]
  postedAt: Date
  status: JobStatus
}
```
`job.id = "x"` now fails with *Cannot assign to 'id' because it is a read-only property*.

### 2. `type` vs `interface`

| | `interface` | `type` |
|---|---|---|
| object shapes | ✅ | ✅ |
| unions, tuples, primitives (`type ID = string \| number`) | ❌ | ✅ |
| extend | `interface B extends A` | `type B = A & { … }` (intersection) |
| re-open to add fields (declaration merging) | ✅ | ❌ *Duplicate identifier* |
| name shown in errors | always the name | sometimes the expanded shape |
[^1]

> [!tip] The handbook's heuristic
> "Use `interface` until you need to use features from `type`." Interfaces with `extends` can also be faster for the compiler than intersections.[^1]

### 3. Combining shapes: `extends` and `&`
An **intersection** (`A & B`) is a type with every property of both.[^3]

**In the job board:** the job detail page needs the company too.
```ts
interface JobWithCompany extends Job {   // interface style
  company: Company
}
type JobCard = Pick<Job, "id" | "title"> & { companyName: string }   // type style
```
`Pick` is a utility type, covered in [[TypeScript Utility Types]].

### 4. Excess property checks catch typos
A fresh **object literal** gets an extra check: any property the target type doesn't know is an error.[^4]
```ts
const acme: Company = { id: "c1", name: "Acme", slug: "acme", webiste: "…" }
// error: Object literal may only specify known properties, and 'webiste' does not exist in type 'Company'
```
A variable that already exists skips this check, which is why the scraped row in [[TypeScript Overview]] could carry an extra `source` field.

## Gotchas

> [!warning] Conflicting intersections become `never`, silently
> `interface B extends A { x: string }` when `A` has `x: number` is an error (*incorrectly extends*). The intersection `A & { x: string }` gives no error, and `x` becomes `never`, so nothing can be assigned to it.[^5]

> [!warning] Aliases don't create new types
> `type CompanyId = string` is just another name for `string`. A `JobId` can still be passed where a `CompanyId` is expected.[^1]

## Read access and shared ownership

Two panels share one job. One panel can edit it and the other should only display it.[^dec16]

#level/mid A readonly property prevents reassignment through that particular reference. Nested arrays and other writable aliases can still change the same underlying data.[^dec16]

**Try it** · Predict the result, then run `job.ts` using the [[_TypeScript#Run the examples|scratch commands]].

```ts
// Compare a shared view with a copied array.
const source = { tags: ["sql"] };
const panel: { readonly tags: readonly string[] } = source;
const snapshot = [...panel.tags];
source.tags.push("ts");
console.log(panel.tags.length, snapshot.length);
```

**Result** · The panel sees two tags and the snapshot sees one. Copying the array suffices here because its items are strings.[^dec16]

#level/senior Use readonly arrays to restrict mutation through a public API. For a stable snapshot, copy every mutable layer that the source may later change. A fresh literal gets extra checks for excess fields, while an existing compatible object can pass through.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `2 1`.
> Calling `panel.tags.push` failed with TS2339, while the write through source succeeded.

Continue with [[TypeScript Inference and Literal Types]].

## Check yourself

> [!question]- Which can describe `"junior" | "mid"`: a `type` or an `interface`?
> Only a `type`. Interfaces describe object shapes only.

> [!question]- Why would a library export an `interface` rather than a `type`?
> Interfaces can be re-opened (declaration merging), so users can add fields, for example to a global or a plugin's config.

> [!question]- What happens to `{ title, salry }` assigned directly to a `Job` variable?
> An excess property error: object literals are checked for unknown keys.

> [!ai] Verified (2026-11-29, typescript 7.0.2, `strict` + `exactOptionalPropertyTypes`)
> The `Job`/`Company` model, `JobWithCompany` and `JobCard` type-check. The read-only, *Duplicate identifier*, *incorrectly extends* and excess-property errors are real `tsc` output (checked with `@ts-expect-error`). `(A & { x: string })["x"]` was checked to equal `never`.

## Related

[[TypeScript Unions and Narrowing]] · [[TypeScript Utility Types]] · [[TypeScript Overview]] · [[_Job Board|Job Board]]

[^1]: [[src 2026-11-29 typescript docs]]: handbook Everyday Types (Type Aliases; Interfaces; Differences Between Type Aliases and Interfaces)
[^2]: [[src 2026-11-29 typescript docs]]: handbook Object Types (Optional Properties; `readonly` Properties)
[^3]: [[src 2026-11-29 typescript docs]]: handbook Object Types (Extending Types; Intersection Types)
[^4]: [[src 2026-11-29 typescript docs]]: handbook Object Types (Excess Property Checks)
[^5]: [[src 2026-11-29 typescript docs]]: handbook Object Types (Interface Extension vs. Intersection)

[^dec16]: [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 2 of 30
> [[TypeScript Overview|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Inference and Literal Types|Next → Inference and Literal Types]]
