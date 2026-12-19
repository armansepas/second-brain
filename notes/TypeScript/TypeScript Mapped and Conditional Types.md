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
aliases: [mapped types, conditional types, infer, key remapping, template literal types, distributive conditional types]
tags: [enriched, typescript, language]
---

# TypeScript Mapped and Conditional Types

> [!abstract] In one breath
> A **mapped type** loops over the keys of a type to build a new one (`{ [K in keyof T]: … }`). A **conditional type** is an `if` for types (`T extends X ? A : B`). Together they are how `Partial`, `ReturnType` and the other utility types are built, and how you write your own when none fits.

## The story

The job board's search page has a filter for some `Job` fields: free text for `title`, a min/max range for `salaryMin`, a toggle for `remote`. The filter shape follows the field's type.
The URL-state code also needs a setter per filter: `setRemote`, `setLocation`.
Hand-writing both lists means updating three places for every new filter. Computing them from `Job` keeps them in step. This note is the **basics**: enough to read library types and write small helpers.

## The picture

```mermaid
flowchart LR
  JOB["Job"] --> KEYS["keyof Job<br/>'title' | 'remote' | 'salaryMin' | …"]
  KEYS --> MAP["mapped type<br/>for each key K"]
  MAP --> COND{"conditional type<br/>on Job[K]"}
  COND -->|"boolean"| B["boolean toggle"]
  COND -->|"number"| N["{ min?, max? }"]
  COND -->|"string"| S["search text"]
  B --> OUT["JobFilters"]
  N --> OUT
  S --> OUT
```
*The mapped type visits each key. The conditional type picks the filter shape from that key's value type.*[^1][^2]

## How it works

### 1. Mapped types: a loop over keys
"A mapped type is a generic type which uses a union of `PropertyKey`s (frequently created via a `keyof`) to iterate through keys to create a type."[^1]

**Pattern**
```ts
type Flags<T> = { [K in keyof T]: boolean }   // same keys, every value becomes boolean
type JobFieldFlags = Flags<Pick<Job, "title" | "remote">>   // { title: boolean; remote: boolean }
```

**Modifiers:** add or remove `readonly` and `?` with `+` or `-`.[^1]
```ts
type Mutable<T> = { -readonly [K in keyof T]: T[K] }   // strips readonly (Job's id becomes writable)
type MyPartial<T> = { [K in keyof T]?: T[K] }          // this is how Partial is built
```

### 2. Conditional types: `if` for types
"When the type on the left of the `extends` is assignable to the one on the right, then you'll get the type in the first branch."[^2]

**In the job board** (`apps/web/src/jobs/filters.ts`)
```ts
type FilterFor<V> =
  V extends boolean ? boolean :                       // remote → toggle
  V extends number  ? { min?: number; max?: number } : // salary → range
  V extends string  ? string :                         // title → search text
  never

export type JobFilters = {
  [K in "title" | "remote" | "salaryMin" | "seniority"]?: FilterFor<Job[K]>
}
// = { title?: string; remote?: boolean; salaryMin?: { min?: number; max?: number }; seniority?: string }
```
Notice `seniority` became `string`, not the four literals. That's distribution, step 4.

### 3. `infer`: pull a type out
`infer X` declares a new type variable inside the `extends` check, filled in by matching.[^3]
```ts
type ElementOf<T> = T extends readonly (infer U)[] ? U : never
type Tag = ElementOf<Job["tags"]>   // string
```
`ReturnType`, `Parameters` and `Awaited` (see [[TypeScript Utility Types]]) are built this way.

### 4. Distribution over unions
"When conditional types act on a generic type, they become *distributive* when given a union type": the condition runs once per member.[^4]
```ts
type ToArray<T> = T extends any ? T[] : never
type A = ToArray<string | number>          // string[] | number[]   (per member)

type ToArrayNonDist<T> = [T] extends [any] ? T[] : never   // brackets switch it off
type B = ToArrayNonDist<string | number>   // (string | number)[]
```
So `FilterFor<Seniority>` ran four times, giving `string | string | string | string` = `string`. If you wanted a dropdown of the four values instead, add a branch for literal unions or special-case `seniority`.

### 5. Key remapping with `as` and template literal types
A **template literal type** builds string types like template strings: `` `job:${"created" | "closed"}` `` is `"job:created" | "job:closed"`.[^5]
`as` inside a mapped type renames keys (TypeScript 4.1+). Mapping a key to `never` removes it.[^1]

**In the job board:** setters for URL filter state, and a type without dates for JSON.
```ts
type Setters<T> = { [K in keyof T as `set${Capitalize<string & K>}`]: (value: T[K]) => void }
type FilterSetters = Setters<Pick<Job, "remote" | "location">>
// { setRemote: (value: boolean) => void; setLocation: (value: string) => void }

type WithoutDates<T> = { [K in keyof T as T[K] extends Date ? never : K]: T[K] }
// WithoutDates<Job> has every key except postedAt
```
`string & K` keeps only string keys. Without it: *TS2344: Type 'K' does not satisfy the constraint 'string'*, because `keyof T` can also hold number and symbol keys.

> [!example]- One more: keys whose value is a given type
> ```ts
> type KeysOfType<T, V> = { [K in keyof T]: T[K] extends V ? K : never }[keyof T]
> type NumericJobKeys = KeysOfType<Job, number>   // "salaryMin" | "salaryMax"
> ```
> Map each key to itself or `never`, then index with `[keyof T]` to collect the survivors.

## Use it when / skip it when

| Use it when | Skip it when |
|---|---|
| a type must follow another type's keys (filters, setters, form errors) | a built-in utility already does it (`Partial`, `Pick`, `Record`) |
| you're reading a library's types and need to follow them | a plain union or interface is clearer for the next reader |

## Gotchas

> [!warning] Distribution surprises
> A conditional on a naked `T` splits unions. If `IsString<string | number>` gives `"text" | "other"` and you expected one answer, wrap both sides: `[T] extends [string]`.[^4]

> [!warning] Clever types cost the next reader
> A deeply nested conditional type is hard to read and to debug from its error messages. Prefer two simple named types over one puzzle.

## Choose distribution deliberately

A bulk action can proceed only if every selected state is open. Asking which alternatives are open answers a different question.[^dec16]

A conditional with T directly on the left distributes over union members. Wrap both sides in singleton tuples to test the entire union once. The difference is visible with a mixed state.[^dec16]

**Try it** · Predict the result, then run `job.ts` using the [[_TypeScript#Run the examples|scratch commands]].

```ts
// A mixed state fails the all-open policy.
type OpenOnly<T> = T extends "open" ? T : never;
type AllOpen<T> = [T] extends [never] ? false :
  [T] extends ["open"] ? true : false;
const one: OpenOnly<"open" | "closed"> = "open";
const all: AllOpen<"open" | "closed"> = false;
const empty: AllOpen<never> = false;
console.log(one, all, empty);
```

**Result** · Filtering keeps open. Testing the complete selection returns false. For a runtime list a separate length check is still necessary.[^dec16]

#level/senior A distributive conditional applied to never produces never because there are no members. A wrapped never extends every type. Guard the empty case explicitly if an empty selection should be denied. Conditional infer binds the matching part of a type, such as the row inside an array.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `open false false`.

Continue with [[TypeScript Recursive Types]].

## Check yourself

> [!question]- How is `Partial<T>` written as a mapped type?
> `{ [K in keyof T]?: T[K] }`: loop over every key and add `?`.

> [!question]- What does `infer` do?
> It introduces a type variable inside a conditional type's `extends` clause, filled in by pattern-matching, e.g. the element type of an array.

> [!question]- Why did `FilterFor<Seniority>` become `string`?
> The conditional distributes over the union `"junior" | "mid" | …`. Each member matches `string`, so the results collapse to `string`.

> [!ai] Verified (2026-11-29, typescript 7.0.2)
> Every result in the comments (`JobFilters`, `FilterSetters`, `WithoutDates`, `ToArray`, `ToArrayNonDist`, `NumericJobKeys`, `ElementOf`, the template-literal event union, and `IsString<string | number>` → `"text" | "other"`) was checked with `Equal<…>` assertions under `tsc --strict`. The TS2344 error without `string & K` is real output.

## Related

[[TypeScript Utility Types]] · [[TypeScript Generics]] · nuqs (URL filter state, which the setters model)

[^1]: [[src 2026-11-29 typescript docs]]: handbook Mapped Types (intro; Mapping Modifiers; Key Remapping via `as`)
[^2]: [[src 2026-11-29 typescript docs]]: handbook Conditional Types (intro)
[^3]: [[src 2026-11-29 typescript docs]]: handbook Conditional Types (Inferring Within Conditional Types)
[^4]: [[src 2026-11-29 typescript docs]]: handbook Conditional Types (Distributive Conditional Types)
[^5]: [[src 2026-11-29 typescript docs]]: handbook Template Literal Types

[^dec16]: [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 13 of 30
> [[TypeScript Utility Types|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Template Literal Types|Next → Template Literal Types]]
