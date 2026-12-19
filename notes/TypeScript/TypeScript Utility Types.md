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
aliases: [Partial, Pick, Omit, Record, ReturnType, Awaited, keyof, typeof, indexed access types]
tags: [enriched, typescript, language]
---

# TypeScript Utility Types

> [!abstract] In one breath
> **Utility types** are generic types built into TypeScript that derive new types from existing ones: `Partial`, `Pick`, `Omit`, `Record`, `ReturnType` and friends. You write `Job` once and derive "new job", "job patch" and "job card" from it, so they never drift apart.

## The story

An employer **creates** a job without `id`, `postedAt` or `status` (the server sets those). They **edit** a job by sending only the fields that changed. The list page shows a **card** with four fields.
Three hand-written copies of `Job` would go stale the day someone adds `currency`.
Deriving them from `Job` means one edit updates every shape, and the compiler shows you every place that needs the new field.

## The picture

```mermaid
flowchart TD
  JOB["Job<br/>(apps/web/src/jobs/types.ts)"] -->|"Omit&lt;Job, 'id' | 'postedAt' | 'status'&gt;"| NEW["NewJob<br/>create form / POST body"]
  JOB -->|"Partial&lt;Omit&lt;Job, 'id'&gt;&gt;"| PATCH["JobPatch<br/>PATCH body"]
  JOB -->|"Pick&lt;Job, 'id' | 'title' | 'location' | 'remote'&gt;"| CARD["JobCard<br/>list page"]
  JOB -->|"Job['seniority']"| SEN["Seniority"]
  SEN -->|"Record&lt;Seniority, number&gt;"| COUNT["CountBySeniority<br/>admin stats"]
```
*Every shape is computed from `Job`. Change `Job`, and the derived types follow.*[^1]

## How it works

### 1. Reading types: `keyof`, `typeof`, `T[K]`
Three operators that the utilities are built on:[^2]

| Operator | Gives you | Example | Result |
|---|---|---|---|
| `keyof T` | union of property names | `keyof Job` | `"id" \| "title" \| …` |
| `typeof value` | the type of a *value* | `typeof SENIORITIES` | `readonly ["junior", …]` |
| `T[K]` (indexed access) | the type of one property | `Job["salaryMin"]` | `number` |
| `T[number]` | the element type of an array | `Job["tags"][number]` | `string` |

### 2. Reshaping object types

| Utility | Does | Job board use |
|---|---|---|
| `Partial<T>` | every property optional | `JobPatch`: send only changed fields |
| `Required<T>` | every property required | the reverse of `Partial` |
| `Readonly<T>` | every property `readonly` | a job snapshot nobody should mutate |
| `Pick<T, K>` | keep only keys `K` | `JobCard` |
| `Omit<T, K>` | drop keys `K` | `NewJob`: no server-owned fields |
| `Record<K, V>` | an object with keys `K`, values `V` | `CountBySeniority` |
[^1]

**In the job board** (`apps/web/src/jobs/dto.ts`)
```ts
export type NewJob = Omit<Job, "id" | "postedAt" | "status">   // server sets these three
export type JobPatch = Partial<Omit<Job, "id">>                 // any subset, never the id
export type JobCard = Pick<Job, "id" | "title" | "location" | "remote">
export type CountBySeniority = Record<Seniority, number>        // all four keys required
```
What the compiler now enforces (real errors):
```text
const p: JobPatch = { id: "x" }
→ TS2353: Object literal may only specify known properties, and 'id' does not exist in type 'Partial<Omit<Job, "id">>'.
const c: CountBySeniority = { junior: 1, mid: 2, senior: 3 }
→ TS2741: Property 'lead' is missing in type '{ junior: number; mid: number; senior: number; }' but required in type 'CountBySeniority'.
```

### 3. Filtering unions

| Utility | Does | Example | Result |
|---|---|---|---|
| `Exclude<U, X>` | drop members assignable to `X` | `Exclude<JobStatus, "draft">` | `"open" \| "closed"` |
| `Extract<U, X>` | keep members assignable to `X` | `Extract<JobStatus, "closed" \| "archived">` | `"closed"` |
| `NonNullable<T>` | drop `null` and `undefined` | `NonNullable<string \| null>` | `string` |
[^1]

`Exclude<JobStatus, "draft">` is the job board's `PublicStatus`: what a candidate can ever see.

### 4. Types from functions
Derive types from code you already have, instead of declaring them twice.[^1]
```ts
async function loadJobs(page: number, filters: { remote?: boolean }) {
  return { items: [] as Job[], page }
}
type LoadArgs = Parameters<typeof loadJobs>               // [page: number, filters: { remote?: boolean }]
type LoadResult = Awaited<ReturnType<typeof loadJobs>>   // { items: Job[]; page: number }
```
`ReturnType` of an `async` function is a `Promise<…>`. `Awaited` unwraps it, the way `await` does.[^1]

### 5. `NoInfer`: stop one argument from widening `T`
`NoInfer<T>` "blocks inferences to the contained type".[^1] Here the default must be one of the options, not a new value:
```ts
function pickDefault<S extends string>(options: S[], fallback: NoInfer<S>) { return fallback }
pickDefault(["junior", "mid"], "mid")    // ✅
pickDefault(["junior", "mid"], "lead")
// ❌ TS2345: Argument of type '"lead"' is not assignable to parameter of type '"junior" | "mid"'.
```
Without `NoInfer`, TypeScript infers `S` from both arguments (`"junior" | "mid" | "lead"`) and accepts `"lead"`.

## Gotchas

> [!warning] `Omit` doesn't check the keys you give it
> `Omit<Job, "titel">` compiles and removes nothing. In the built-in `lib.es5.d.ts`, `Omit<T, K extends keyof any>` accepts any key, while `Pick<T, K extends keyof T>` checks them. Double-check `Omit` keys, or write a stricter helper.

> [!warning] `Partial` is shallow
> `Partial<Job>` makes `tags` optional, not each tag. Nested objects stay fully required.

## Preserve each variant in a public DTO

A public event must drop a private trace field and keep each variant’s own payload. The built-in Omit can lose variant-only fields because it works from the keys available across the union.[^dec16]

#level/mid Apply Omit separately to each member using a conditional with a bare type parameter. A key constraint can catch a misspelling when the removed property belongs to every member.[^dec16]

**Try it** · Predict the result, then run `job.ts` using the [[_TypeScript#Run the examples|scratch commands]].

```ts
// Distribute the projection before narrowing by kind.
type EventRow = {kind:"view"; id:string; trace:string} |
  {kind:"search"; query:string; trace:string};
type Public<T> = T extends unknown ? Omit<T,"trace"> : never;
function label(e: Public<EventRow>) {
  return e.kind === "view" ? e.id : e.query;
}
console.log(label({kind:"search", query:"ts"}));
```

**Result** · The search payload keeps query. The public type alone cannot redact data from an existing object.[^dec16]

#level/senior Partial makes top-level properties optional. Required reverses optionality and Readonly restricts writes. Neither transforms nested values recursively. Pick and Omit describe a view. Construct the public object separately so the trace field is actually removed.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `ts`.

Continue with [[TypeScript Mapped and Conditional Types]].

## Check yourself

> [!question]- How do you type the body of "edit a job" so the id can't be changed?
> `Partial<Omit<Job, "id">>`: drop `id`, then make the rest optional.

> [!question]- What's the type of the value an `async` function resolves to?
> `Awaited<ReturnType<typeof fn>>`. `ReturnType` alone gives the `Promise`.

> [!question]- `Exclude` or `Omit` to remove `"draft"` from `JobStatus`?
> `Exclude`: it filters union members. `Omit` removes properties from an object type.

> [!ai] Verified (2026-11-29, typescript 7.0.2)
> Every result in the tables and comments was checked with `Equal<…>` assertions under `tsc --strict`. TS2353 and TS2741 are real output. `Omit<Job, "titel">` compiled without error. The `NoInfer` TS2345 error is real, and without `NoInfer` the same call compiled with `S = "junior" | "mid" | "lead"`. The `Omit`/`Pick` signatures were read from TypeScript 7.0.2's own `lib.es5.d.ts`.

## Related

[[TypeScript Generics]] · [[TypeScript Mapped and Conditional Types]] (how these are built) · [[Zod Objects and Arrays]] (`.pick`, `.omit`, `.partial` on schemas)

[^1]: [[src 2026-11-29 typescript docs]]: reference Utility Types
[^2]: [[src 2026-11-29 typescript docs]]: handbook Keyof Type Operator; Typeof Type Operator; Indexed Access Types

[^dec16]: [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 12 of 30
> [[TypeScript satisfies and as const|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Mapped and Conditional Types|Next → Mapped and Conditional Types]]
