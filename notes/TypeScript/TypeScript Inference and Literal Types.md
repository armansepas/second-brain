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
aliases: [type inference, contextual typing, literal types, widening]
tags: [enriched, typescript, language]
---

# TypeScript Inference and Literal Types

> [!abstract] In one breath
> TypeScript **infers** most types from the values and the context around them, so you annotate far less than you'd think. The one surprise is **widening**: `let x = "open"` is `string`, not `"open"`, because the value could change.

## The story

On the job board's list page you map over jobs, build filter objects and compute salary ranges.
Annotating every variable (`const titles: string[] = jobs.map((j: Job): string => j.title)`) is noise, and it can drift from the real value.
Knowing what TypeScript infers by itself tells you where an annotation actually adds safety: function parameters and exported boundaries.

## The picture

```mermaid
flowchart TB
  V["A value"] --> K{"How is it declared?"}
  K -->|"const + primitive"| L["literal type<br/>'senior'"]
  K -->|"let, or a property<br/>inside an object/array"| W["widened type<br/>string"]
  K -->|"... as const"| C["readonly literal type<br/>(next note)"]
  CTX["Where it's used<br/>(callback, assignment)"] -. "contextual typing" .-> V
```
*Inference flows from values (bottom-up) and from where the value is used (top-down).*[^1]

## How it works

### 1. Inference from values
"This kind of inference takes place when initializing variables and members, setting parameter default values, and determining function return types."[^1]

**In the job board** (each type below was checked with `tsc`)
```ts
let title = "Frontend Engineer"            // string
const seniority = "senior"                 // "senior": a const primitive can't change
const tags = ["react", "remote"]           // string[]
const mixed = [0, 1, null]                 // (number | null)[]: the "best common type"
const job = { title: "Backend", remote: true }   // { title: string; remote: boolean }

function salaryRange(min: number, max: number) {
  return { min, max, label: `${min}-${max}` }    // return type inferred
}
```
[^1]

### 2. Contextual typing
"Contextual typing occurs when the type of an expression is implied by its location."[^2] A callback gets its parameter types from the function it's passed to.
```ts
const titles = jobs.map((j) => j.title)   // j: Job (from jobs: Job[]), titles: string[]
```

### 3. Literal types and widening
A **literal type** is one exact value used as a type, like `"open"` or `42`. Unions of literals (`"draft" | "open" | "closed"`) are the backbone of the job board model.[^3]

TypeScript widens literals that could be reassigned. Object properties are mutable, so they widen too:[^3]
```ts
const req = { url: "/api/jobs", method: "GET" }   // method: string
declare function handle(url: string, method: "GET" | "POST"): void
handle(req.url, req.method)
// error TS2345: Argument of type 'string' is not assignable to parameter of type '"GET" | "POST"'.
```
The fixes are `as const` or `satisfies`, in [[TypeScript satisfies and as const]].

### 4. Where to annotate anyway

| Annotate | Why |
|---|---|
| function **parameters** | nothing to infer from (`noImplicitAny` errors otherwise)[^4] |
| return types of **exported** functions | the signature becomes a contract that a body change can't silently break |
| empty starting values (`const ids: string[] = []`) | an empty array has nothing to infer from |
| everything else | let inference work |

> [!ai] Added context, not from a source
> The "annotate exported returns" row is a common team convention, not a handbook rule. TypeScript always infers return types fine; the annotation protects the API from accidental change.

## Gotchas

> [!warning] Annotations can widen what inference knew
> `const s: string = "senior"` throws away the literal `"senior"`. Annotate only when you want the wider type.

> [!warning] Inference stops at the edge
> Inference reads only *your* code. A value from `JSON.parse` or `fetch` is `any` and infers nothing useful. Validate it (see [[Zod Basics]]).

## Preserve the intended result type

A screen has a fixed set of legal status values. A local constant holding one literal can keep that literal, while a mutable object field often widens.[^dec16]

#level/mid Contextual typing flows from the expected function signature into a callback. Type the reusable boundary once and let ordinary calls infer their parameters.[^dec16]

**Try it** · Predict the result, then run `job.ts` using the [[_TypeScript#Run the examples|scratch commands]].

```ts
// Give the callback a context and the result an explicit contract.
type State = "open" | "closed";
const label: (state: State) => string = state => state.toUpperCase();
function read(open: boolean): State { return open ? "open" : "closed"; }
console.log(label(read(false)));
```

**Result** · The branch returns closed. Context supplies State to the callback without a second annotation.[^dec16]

#level/senior An exported function with an inferred return can silently gain a new case after a refactor. An explicit return union checks changes at the implementation. Keep local inference where an accidental widening cannot alter a public promise.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `CLOSED`.

Continue with [[TypeScript satisfies and as const]].

## Check yourself

> [!question]- What's the type of `const s = "open"` and of `let s = "open"`?
> `"open"` and `string`. A `const` primitive can't change, so it keeps the literal.

> [!question]- Why is `{ method: "GET" }.method` typed `string`?
> Object properties can be reassigned later, so TypeScript widens them to `string`.

> [!question]- What is contextual typing?
> Inferring a type from where the expression is used, e.g. a callback's parameter type from the function it's passed to.

> [!ai] Verified (2026-11-29, typescript 7.0.2)
> Every commented type was checked with an `Equal<…>` type assertion under `tsc --strict`. The TS2345 error on `req.method` is real `tsc` output.

## Related

[[TypeScript satisfies and as const]] · [[TypeScript Unions and Narrowing]] · [[TypeScript Generics]]

[^1]: [[src 2026-11-29 typescript docs]]: reference Type Inference (intro; Best common type)
[^2]: [[src 2026-11-29 typescript docs]]: reference Type Inference (Contextual Typing)
[^3]: [[src 2026-11-29 typescript docs]]: handbook Everyday Types (Literal Types; Literal Inference)
[^4]: [[src 2026-11-29 typescript docs]]: handbook Everyday Types (`noImplicitAny`)

[^dec16]: [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 3 of 30
> [[TypeScript Types and Interfaces|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Unions and Narrowing|Next → Unions and Narrowing]]
