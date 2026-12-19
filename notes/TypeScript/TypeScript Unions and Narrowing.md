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
aliases: [union types, narrowing, type guards, discriminated unions, exhaustiveness check, never]
tags: [enriched, typescript, language]
---

# TypeScript Unions and Narrowing

> [!abstract] In one breath
> A **union** (`A | B`) says "one of these". Before you can use what's specific to one member, you **narrow** it with ordinary JavaScript checks (`typeof`, `in`, `===`, a `switch`), and TypeScript tracks which member you have in each branch.

## The story

An `Application` on the job board moves through `submitted → reviewing → rejected | offer` (see [[_Job Board|Job Board]]).
Each state carries different data: a reviewer's name while reviewing, a reason when rejected, a salary with an offer.
One object type with every field optional would let you read `app.salary` on a rejected application. A union of exact shapes makes that impossible, and a new status later shows you every `switch` that forgot it.

## The picture

```mermaid
stateDiagram-v2
  [*] --> submitted
  submitted --> reviewing
  reviewing --> rejected
  reviewing --> offer
  rejected --> [*]
  offer --> [*]
```
*Each state becomes one member of the `Application` union, tagged by its `status` literal.*[^1]

```mermaid
flowchart LR
  U["app: Application<br/>(4 possible shapes)"] --> S{"switch (app.status)"}
  S -->|"'reviewing'"| R["app.reviewer ✅"]
  S -->|"'offer'"| O["app.salary ✅"]
  S -->|"'rejected'"| X["app.reason ✅"]
  S -->|"default"| N["app: never<br/>(nothing left)"]
```
*Every check removes members. When none are left, the type is `never`.*[^2]

## How it works

### 1. A union allows only what all members share
"TypeScript will only allow an operation if it is valid for *every* member of the union."[^3]
```ts
function printId(id: number | string) {
  return id.toUpperCase()
  // error TS2339: Property 'toUpperCase' does not exist on type 'string | number'.
}
```

### 2. Narrowing with plain JavaScript checks
**Narrowing** means refining a type to a more specific one, based on a check the code makes. The check is called a **type guard**.[^2]

| Check | Narrows | Job board example |
|---|---|---|
| `typeof x === "number"` | primitives | salary given as `85000` or `"80k"` |
| `if (!x)` (truthiness) | removes `null`, `undefined`, `""`, `0` | missing location → `"Anywhere"` |
| `x === "open"` (equality) | literals | job status |
| `"timezone" in x` | object shapes by property | remote vs office job |
| `x instanceof Error` | classes | the caught error in a `catch` |
[^2]

**In the job board** (`apps/web/src/jobs/format.ts`)
```ts
function formatSalary(value: number | string): string {
  if (typeof value === "number") return value.toLocaleString("en-US")  // value: number
  return value.trim()                                                   // value: string
}
function errorMessage(e: unknown): string {
  if (e instanceof Error) return e.message   // e: Error
  return String(e)                           // anything else that was thrown
}
```

### 3. Discriminated unions
When every member has a shared property with a **literal type** (the *discriminant*), checking it narrows to exactly one member.[^1]

**Pattern**
```ts
type Shape = { kind: "circle"; radius: number } | { kind: "square"; sideLength: number }
```

**In the job board** (`apps/web/src/applications/types.ts`)
```ts
type Application =
  | { status: "submitted"; id: string; submittedAt: Date }
  | { status: "reviewing"; id: string; reviewer: string }
  | { status: "rejected";  id: string; reason: string }
  | { status: "offer";     id: string; salary: number }

function statusLabel(app: Application): string {
  switch (app.status) {                       // status is the discriminant
    case "submitted": return `Submitted on ${app.submittedAt.toISOString().slice(0, 10)}`
    case "reviewing": return `In review by ${app.reviewer}`
    case "rejected":  return `Rejected: ${app.reason}`
    case "offer":     return `Offer: ${app.salary}`
    default:          return assertNever(app)  // app is `never` here, see below
  }
}
```
Reading `app.salary` before the `switch` fails: *Property 'salary' does not exist on type 'Application'*.

The same shape works for API results:
```ts
type Result<T> = { ok: true; data: T } | { ok: false; error: string }
```

### 4. Exhaustiveness with `never`
`never` is the type with no values: nothing is assignable to it.[^4] So a helper that only accepts `never` fails to compile when a case is missing.
```ts
function assertNever(x: never): never {
  throw new Error(`Unhandled case: ${JSON.stringify(x)}`)   // also guards at runtime
}
```
Add `{ status: "withdrawn"; id: string }` to `Application` and forget the `case`:
```text
error TS2345: Argument of type '{ status: "withdrawn"; id: string; }' is not assignable to parameter of type 'never'.
```

### 5. Your own type guards: type predicates
A function returning `x is T` (a **type predicate**) narrows its argument wherever it's used.[^5]
```ts
function isOpen(job: Job): job is Job & { status: "open" } {
  return job.status === "open"
}
```
Since TypeScript 5.5, simple arrow functions get an inferred predicate, so `.filter` narrows on its own:[^6]
```ts
const places = ["Berlin", null, "Remote"].filter((x) => x !== null)   // string[]
```

## Gotchas

> [!warning] Optional fields instead of a union
> `{ status: string; reviewer?: string; salary?: number }` compiles everywhere and catches nothing. Model states as a discriminated union.

> [!warning] Truthiness drops `0` and `""`
> `if (!salaryMin)` treats a real `0` as missing. Check `=== undefined` (or `== null`) when `0` is valid.[^2]

## Preserve zero and exhaust the alternatives

A salary filter must distinguish zero from no limit. A truthiness check discards both.[^dec16]

#level/mid Test for undefined explicitly, then use a discriminant such as kind to correlate a case with its payload. After an early return, control flow excludes that case.[^dec16]

**Try it** · Predict the result, then run `job.ts` using the [[_TypeScript#Run the examples|scratch commands]].

```ts
// Keep zero as an intentional limit.
type Limit = { kind: "none" } | { kind: "max"; value: number };
function show(x: Limit): string {
  switch (x.kind) {
    case "none": return "any";
    case "max": return String(x.value);
  }
  const missed: never = x;
  return missed;
}
console.log(show({kind:"max",value:0}));
```

**Result** · Zero prints as 0. Add a min variant without a case and the never assignment fails.[^dec16]

#level/senior Assign the remainder of a switch to never. Adding a variant then forces a decision at the consumer. A catch-all return would let an unhandled state look successful.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `0`.
> Adding a min variant without a branch broke the never assignment with TS2322.

Continue with [[TypeScript Assertion Functions]].

## Check yourself

> [!question]- Why can't you call `.toUpperCase()` on `string | number`?
> Only operations valid for every member are allowed. Narrow with `typeof` first.

> [!question]- What makes a union "discriminated"?
> Every member has the same property with a different literal type (`status: "offer"`), so checking it picks exactly one member.

> [!question]- How does `assertNever` catch a forgotten case?
> After all cases are handled, the value is `never`. A missed case leaves a real type, which isn't assignable to `never`, so `tsc` errors.

> [!ai] Verified (2026-11-29, typescript 7.0.2, Node 24.22)
> All snippets type-check under `strict` and were run with Node (type stripping). Real output: `Submitted on 2026-11-29`, `Offer: 80000`, `85,000`, `80k`, `Anywhere`, and `.filter` → `['Berlin', 'Remote']` typed `string[]`. The TS2339 and TS2345 (`never`) errors are real `tsc` output.

## Related

[[TypeScript Types and Interfaces]] · [[TypeScript Inference and Literal Types]] · [[TypeScript Generics]] · [[Zod Objects and Arrays]] (Zod's `discriminatedUnion`)

[^1]: [[src 2026-11-29 typescript docs]]: handbook Narrowing (Discriminated unions)
[^2]: [[src 2026-11-29 typescript docs]]: handbook Narrowing (intro; `typeof`, truthiness, equality, `in`, `instanceof` narrowing)
[^3]: [[src 2026-11-29 typescript docs]]: handbook Everyday Types (Working with Union Types)
[^4]: [[src 2026-11-29 typescript docs]]: handbook Narrowing (The `never` type; Exhaustiveness checking)
[^5]: [[src 2026-11-29 typescript docs]]: handbook Narrowing (Using type predicates)
[^6]: [[src 2026-11-29 typescript docs]]: release notes 5.5 (Inferred Type Predicates)

[^dec16]: [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 4 of 30
> [[TypeScript Inference and Literal Types|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Unknown Input and Validation|Next → Unknown Input and Validation]]
