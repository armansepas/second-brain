---
type: concept
status: draft
sources: ["[[src 2026-12-16 typescript language and compiler]]", "[[src 2026-11-29 typescript docs]]"]
created: 2026-11-29
updated: 2026-12-16
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [satisfies, as const, const assertion, type assertion, const type parameters]
tags: [enriched, typescript, language]
---

# TypeScript satisfies and as const

> [!abstract] In one breath
> `as const` keeps the **exact** literal types of a value and makes it readonly. `satisfies T` **checks** a value against `T` while retaining the expression’s specific type, subject to contextual typing. Together they give you config objects that are both checked and precise, which a plain annotation (`: T`) or an assertion (`as T`) can't.

## The story

The job board shows a coloured badge per seniority: `junior` is gray, `senior` is violet.
You want TypeScript to fail if someone forgets `lead` or types `laed`. You also want `SENIORITY_BADGE.mid.color` to be `"blue"`, not just `string`, so a component that only accepts known colours can use it.
An annotation gives you the first, inference gives you the second. `satisfies` gives you both.

## The picture

```mermaid
flowchart TD
  V["const badges = { … }"] --> A[": Record&lt;Seniority, Badge&gt;"]
  V --> S["satisfies Record&lt;Seniority, Badge&gt;"]
  V --> AS["as Record&lt;Seniority, Badge&gt;"]
  A --> A1["✅ checked<br/>❌ type widened to Badge"]
  S --> S1["✅ checked<br/>✅ keeps exact type"]
  AS --> AS1["❌ barely checked<br/>(missing keys pass)<br/>type replaced"]
```
*Three ways to attach a type. Only `satisfies` checks and keeps the precise inferred type.*[^1]

## How it works

### 1. `as const`: no widening, readonly
A **const assertion** tells TypeScript: no literal is widened, object properties become `readonly`, and arrays become `readonly` tuples.[^2]

**Pattern**
```ts
let x = "hello" as const            // "hello"
let y = [10, 20] as const           // readonly [10, 20]
let z = { text: "hello" } as const  // { readonly text: "hello" }
```

**In the job board** (`apps/web/src/jobs/constants.ts`): one runtime list, and the type derived from it.
```ts
export const SENIORITIES = ["junior", "mid", "senior", "lead"] as const
export type Seniority = (typeof SENIORITIES)[number]   // "junior" | "mid" | "senior" | "lead"
// without as const: string[], and Seniority would be just string
```
`(typeof X)[number]` reads "the type of any element of X". The same trick gives you an enum-like object without `enum`:[^2]
```ts
export const JobStatus = { Draft: "draft", Open: "open", Closed: "closed" } as const
export type JobStatus = (typeof JobStatus)[keyof typeof JobStatus]   // "draft" | "open" | "closed"
```

### 2. `satisfies`: check without changing the type
"The new `satisfies` operator lets us validate that the type of an expression matches some type, without changing the resulting type of that expression." (TypeScript 4.9)[^1]

**In the job board** (`apps/web/src/jobs/badges.ts`)
```ts
export const SENIORITY_BADGE = {
  junior: { label: "Junior",    color: "gray" },
  mid:    { label: "Mid-level", color: "blue" },
  senior: { label: "Senior",    color: "violet" },
  lead:   { label: "Lead",      color: "amber" },
} as const satisfies Record<Seniority, { label: string; color: string }>

SENIORITY_BADGE.mid.color   // type "blue", not string
```
A typo is caught as an unknown key:
```text
error TS2353: Object literal may only specify known properties, and 'laed' does not exist in type 'Record<Seniority, { label: string; color: string; }>'.
```
A missing `lead` key is an error too (*TS2741: Property 'lead' is missing…*), because `Record<Seniority, …>` requires all four.

### 3. `as T`: an assertion, not a check
A **type assertion** overrides what TypeScript thinks. It's erased at compile time, so "there is no runtime checking".[^3]
```ts
const labels = { junior: "J" } as Record<Seniority, string>   // compiles! mid, senior, lead are missing
const x = "hello" as number
// error TS2352: Conversion of type 'string' to type 'number' may be a mistake …
```
TypeScript only refuses assertions between types that don't overlap at all.[^3]

### 4. `const` type parameters (bonus)
A generic function can ask for `as const`-style inference itself, so callers don't have to write it (TypeScript 5.0):[^4]
```ts
function tagList<const T extends readonly string[]>(tags: T): T { return tags }
const t = tagList(["react", "remote"])   // readonly ["react", "remote"]
```
More on generics in [[TypeScript Generics]].

## Use it when / skip it when

| Tool | Use it when | Skip it when |
|---|---|---|
| `as const` | fixed lists and lookup tables you derive types from | the value is meant to be mutated |
| `satisfies` | config objects: routes, labels, theme tokens | function parameters (annotate them) |
| `: T` annotation | you *want* the wider type, or for parameters | you need the exact keys or literals later |
| `as T` | you truly know more than the compiler (a DOM element by id) | outside data: validate it instead |

## Gotchas

> [!warning] `as` hides missing keys
> `{ junior: "J" } as Record<Seniority, string>` compiles. Use `satisfies` whenever you mean "check this".

> [!warning] `as const` is only about types, and only on literals
> It doesn't freeze anything at runtime, and it doesn't reach into a variable you reference: `{ contents: arr } as const` still lets you `foo.contents.push(5)`. It also only applies to literal expressions, not `(60 * 60 * 1000) as const`.[^5]

## Check completeness without losing details

An employer configures separate badges for open and closed jobs. The config must supply both keys while retaining each label.[^dec16]

A const assertion keeps literal values and makes literal properties readonly. Add satisfies to check compatibility with a Record without replacing every value with the wider target type.[^dec16]

**Try it** · Predict the result, then run `job.ts` using the [[_TypeScript#Run the examples|scratch commands]].

```ts
// A removed key fails at the definition.
type Status = "open" | "closed";
const labels = { open:"Apply", closed:"Ended" } as const satisfies Record<Status, string>;
const exact: "Apply" = labels.open;
console.log(exact);
```

**Result** · The literal Apply is retained and both keys are required. No runtime freezing is performed.[^dec16]

#level/senior Contextual typing still participates in satisfies. Test the exact type you intend to export. An existing wider object can satisfy the target structurally, so a fresh literal is the best place to catch accidental extra keys. An assertion with as can instead conceal a mismatch.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `Apply`.
> Deleting the closed label produced TS2741 at the configuration.

Continue with [[TypeScript Type Tests]].

## Check yourself

> [!question]- What does `satisfies` do that a `: T` annotation doesn't?
> It checks the value against `T` but keeps the value's own, more precise inferred type.

> [!question]- How do you get the union type `"junior" | "mid" | …` from an array?
> Declare the array `as const`, then use `(typeof ARRAY)[number]`.

> [!question]- Why is `as Record<Seniority, string>` risky on an object literal?
> An assertion only rejects types that don't overlap at all. Missing keys pass silently.

> [!ai] Verified (2026-11-29, typescript 7.0.2, Node 24.22)
> All inferred types (`Seniority`, `JobStatus`, `"blue"`, the `tagList` tuple) were checked with `Equal<…>` assertions. TS2353 for `laed`, TS2741 for the missing `lead` and TS2352 are real `tsc` output. The `as Record<…>` object missing three keys compiled with no error.

## Related

[[TypeScript Inference and Literal Types]] · [[TypeScript Generics]] · [[TypeScript Utility Types]] · [[Zod Primitives and Strings]] (Zod's enums)

[^1]: [[src 2026-11-29 typescript docs]]: release notes 4.9 (The `satisfies` Operator)
[^2]: [[src 2026-11-29 typescript docs]]: release notes 3.4 (`const` assertions)
[^3]: [[src 2026-11-29 typescript docs]]: handbook Everyday Types (Type Assertions)
[^4]: [[src 2026-11-29 typescript docs]]: release notes 5.0 (`const` Type Parameters)
[^5]: [[src 2026-11-29 typescript docs]]: release notes 3.4 (`const` assertions → Caveats)

[^dec16]: [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 11 of 30
> [[TypeScript Compatibility and Variance|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Utility Types|Next → Utility Types]]
