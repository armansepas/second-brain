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
aliases: [generics, type parameters, generic constraints, keyof]
tags: [enriched, typescript, language]
---

# TypeScript Generics

> [!abstract] In one breath
> A **generic** is a function or type with a **type parameter** (`<T>`), a placeholder filled in per use, usually by inference. It lets one helper work for jobs, companies and applications while still knowing exactly which one it got back.

## The story

The job board needs a few helpers used everywhere: group items by a field, sort by date, fetch JSON, wrap a list in a page.
Writing `groupJobsBySeniority`, `groupCompaniesByName`… is copy-paste. Typing the parameter as `any` gives one function, but then every result is `any` and typos sail through.
A generic `groupBy<T, K>` is one function that knows `groupBy(jobs, "seniority")` returns jobs grouped by seniority, and refuses `"salary"` because `Job` has no such field.

## The picture

```mermaid
flowchart TB
  CALL["groupBy(jobs, 'seniority')"] --> INF{"infer from<br/>the arguments"}
  INF -->|"jobs: Job[]"| T["T = Job"]
  INF -->|"'seniority'"| K["K = 'seniority'<br/>(must be keyof Job)"]
  T --> R["returns<br/>Map&lt;Job['seniority'], Job[]&gt;"]
  K --> R
```
*You rarely write `<Job>` yourself: the type parameters are inferred from the arguments, then checked against their constraints.*[^1]

## How it works

### 1. A type parameter is a placeholder
**Pattern**
```ts
function first<T>(items: T[]): T | undefined {   // T is chosen per call
  return items[0]
}
const f = first(["a", "b"])   // T inferred as string → f: string | undefined
```
Compared with `any`, the link between input and output is kept.[^1]

### 2. Generic types
Types take parameters too. This is how the job board shapes every list endpoint the same way.
```ts
// apps/web/src/lib/api-types.ts
export type Paginated<T> = { items: T[]; page: number; total: number }
export type ApiResponse<T, E = { message: string }> =   // E has a default
  | { ok: true; data: T }
  | { ok: false; error: E }

const page: Paginated<Job> = { items: jobs, page: 1, total: 3 }
```
A parameter with a default (`E = …`) can be left out.[^2]

### 3. Constraints: `extends`
A **constraint** (`T extends X`) says "T can be anything that has at least the shape X". Inside, you can use X's members.[^3]

**Pattern**
```ts
function len<T extends { length: number }>(x: T) { return x.length }   // ok: length is guaranteed
len(3)   // error TS2345: Argument of type 'number' is not assignable to parameter of type '{ length: number; }'.
```
Without the constraint: *Property 'length' does not exist on type 'T'*.

**In the job board** (`apps/web/src/jobs/sort.ts`): works for jobs, applications, anything with a date.
```ts
function sortByPosted<T extends { postedAt: Date }>(items: T[]): T[] {
  return [...items].sort((a, b) => b.postedAt.getTime() - a.postedAt.getTime())  // newest first
}
```

### 4. `keyof` constraints: one parameter limits another
`keyof T` is the union of `T`'s property names. `T[K]` is the type of property `K` (an **indexed access type**).[^4]

**In the job board** (`apps/web/src/lib/group-by.ts`)
```ts
export function groupBy<T, K extends keyof T>(items: readonly T[], key: K): Map<T[K], T[]> {
  const out = new Map<T[K], T[]>()
  for (const item of items) {
    const k = item[key]                  // k: T[K], e.g. Seniority
    const bucket = out.get(k)
    if (bucket) bucket.push(item)
    else out.set(k, [item])
  }
  return out
}

groupBy(jobs, "seniority")   // Map<"junior" | "mid" | "senior" | "lead", Job[]>
groupBy(jobs, "salary")
// error TS2345: Argument of type '"salary"' is not assignable to parameter of type 'keyof Job'.
```
Real output on three sample jobs: `[ 'mid: 1,3', 'senior: 2' ]`.

### 5. A generic is not a validator
```ts
// apps/web/src/lib/api.ts
export async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return (await res.json()) as T   // an assertion: the caller's T is trusted, never checked
}
```
`getJson<Job[]>("/api/jobs")` is typed, not verified. On a trust boundary, pass a schema instead and infer `T` from it (see [[Zod Basics]]).

## Gotchas

> [!warning] A type parameter used once is noise
> `function log<T>(x: T): void` gains nothing over `(x: unknown)`. Generics earn their place when `T` links two things: an input and an output, or two inputs.

> [!warning] Don't pass type arguments you could infer
> `groupBy<Job, "seniority">(jobs, "seniority")` works but repeats what inference already knows, and goes stale when the data changes.

## Keep keys tied to values

A job card needs one configurable field. Returning a union of every field would force even a title reader to check for a number.[^dec16]

#level/mid Capture the object as T and its key as K extends keyof T. The indexed access T[K] returns the exact field type for a literal key. A union key yields the corresponding union of values.[^dec16]

**Try it** · Predict the result, then run `job.ts` using the [[_TypeScript#Run the examples|scratch commands]].

```ts
// The key changes the return type.
function field<T, K extends keyof T>(row: T, key: K): T[K] {
  return row[key];
}
const job = { title: "QA", views: 12 };
console.log(field(job, "title").toLowerCase(), field(job, "views").toFixed(1));
```

**Result** · The title supports string operations and views supports numeric formatting. A misspelled key fails at the call.[^dec16]

#level/senior A constraint is the minimum shape available inside the implementation. A fresh object satisfying the constraint might omit extra properties required by a caller’s subtype. Preserve the input or return a deliberately narrower type. A default type argument fills a gap when inference has no candidate.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `qa 12.0`.
> Selecting the nonexistent key `unknown` raised TS2345.

Continue with [[TypeScript Compatibility and Variance]].

## Check yourself

> [!question]- What's the difference between `first(items: any[]): any` and `first<T>(items: T[]): T | undefined`?
> Both accept any array, but only the generic keeps the link: an array of `Job` returns a `Job`.

> [!question]- What does `K extends keyof T` guarantee?
> `K` is one of `T`'s property names, so `item[key]` is valid and typed `T[K]`.

> [!question]- Why isn't `getJson<Job[]>()` safe?
> `T` is only asserted onto the parsed JSON. Nothing checks the data at runtime.

> [!ai] Verified (2026-11-29, typescript 7.0.2, Node 24.22)
> All snippets type-check under `strict` with `noUncheckedIndexedAccess`. The inferred `Map<…, Job[]>` and `string | undefined` types were checked with `Equal<…>` assertions. The three TS2345/TS2339 errors are real `tsc` output, and `[ 'mid: 1,3', 'senior: 2' ]` and the sort order are real Node output.

## Related

[[TypeScript Utility Types]] · [[TypeScript Mapped and Conditional Types]] · [[TypeScript satisfies and as const]] (`const` type parameters) · TanStack Query

[^1]: [[src 2026-11-29 typescript docs]]: handbook Generics (Hello World of Generics)
[^2]: [[src 2026-11-29 typescript docs]]: handbook Generics (Generic Types; Generic Parameter Defaults)
[^3]: [[src 2026-11-29 typescript docs]]: handbook Generics (Generic Constraints)
[^4]: [[src 2026-11-29 typescript docs]]: handbook Generics (Using Type Parameters in Generic Constraints); Keyof Type Operator; Indexed Access Types

[^dec16]: [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 9 of 30
> [[TypeScript Tuples and Rest Parameters|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Compatibility and Variance|Next → Compatibility and Variance]]
