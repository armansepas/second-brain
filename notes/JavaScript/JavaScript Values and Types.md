---
type: concept
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-11-29 javascript docs]]"]
created: 2026-11-29
updated: 2026-12-15
verified:
review_after: 2028-11-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid, senior]
aliases: [JavaScript types, primitives, typeof, type coercion, == vs ===, Object.is, null vs undefined, nullish coalescing, truthy falsy]
tags: [enriched, javascript, language]
---

# JavaScript Values and Types

> [!abstract] In one breath
> JavaScript has **seven primitive types** (immutable values like `"react"` or `42`) plus **objects** (mutable bags of properties, shared by reference). Because it's weakly typed, it quietly **coerces** values when types mismatch, so use `===`, convert explicitly, and use `??` for defaults.

## The story

The job feed reads its filters from the URL: `?remote=false&minSalary=60000`.
Everything in a URL is a **string**. So `if (remote)` is true for `"false"`, and `minSalary + 5000` gives `"600005000"`.
A junior role with `salaryMin: 0` shows "TBD" because `0 || "TBD"` treats zero as missing. None of these throw an error; they just show wrong jobs.

## The picture

```mermaid
flowchart TD
  V["a value"] --> P{"primitive?"}
  P -->|"yes"| PR["string, number, bigint, boolean,<br/>undefined, null, symbol<br/>immutable, compared by value"]
  P -->|"no"| OB["object<br/>(arrays, functions, Map, Date…)<br/>mutable, compared by reference"]
  PR --> C["mixed types in an operator<br/>→ implicit coercion"]
  OB --> C
```
*Seven primitive types plus objects. Coercion kicks in whenever an operator receives types it didn't expect.*[^1]

## How it works

### 1. Primitives and objects
A **primitive** is a value with no properties of its own that can never be changed. Methods like `"react".toUpperCase()` return a *new* string.[^1]
An **object** is a collection of properties. Variables hold a *reference* to it, so two variables can point at the same job.[^1]

| Type | `typeof` | Example in the feed |
|---|---|---|
| String | `"string"` | `job.title` |
| Number | `"number"` | `job.salaryMin` (always floating point) |
| BigInt | `"bigint"` | `9007199254740993n` for huge IDs |
| Boolean | `"boolean"` | `job.remote` |
| Undefined | `"undefined"` | a field the API didn't send |
| Null | `"object"` (a historic bug) | "no company", on purpose |
| Symbol | `"symbol"` | `Symbol.iterator` |
| Object | `"object"` / `"function"` | the job itself, `jobs`, `fetch` |

`typeof null === "object"` is a legacy mistake. Test for null with `=== null`.[^1]

**In the job feed:** objects are shared, primitives are copied.
```js
function bumpSalary(job) { job.salaryMin += 1000 }   // mutates the caller's object
const job = { salaryMin: 60000 }
bumpSalary(job)                                      // job.salaryMin is now 61000
```

### 2. `undefined` vs `null`
`undefined` means "no value": a missing property, a `let` without a value, a function with no `return`. `null` means "no object", and it's something you set on purpose.[^1]
Rule for the job board: the API sends `null` for "deliberately empty", and you read `undefined` as "not sent".

### 3. Coercion
**Coercion** is JavaScript converting a value to another type for you. `+` prefers strings; `-`, `*`, `<` prefer numbers; `if` converts to boolean.[^1]

**Pattern:** convert at the edge, explicitly.
```js
Number(" 42 ")     // 42      trims whitespace
Number("")         // 0       ← surprising: an empty field becomes 0
Number("abc")      // NaN     check with Number.isNaN()
String([1, 2])     // "1,2"   objects go through valueOf() then toString()
```

**In the job feed** (`src/filters.js` reads the URL once, so the rest of the code sees real types):
```js
const params = new URLSearchParams(location.search)   // ?remote=false&minSalary=60000
const remote = params.get("remote") === "true"         // "false" → false (Boolean("false") would be true)
const minSalary = Number(params.get("minSalary") ?? 0) // "60000" → 60000
```
The **falsy** values (those that act as `false` in an `if`) are `false`, `0`, `-0`, `0n`, `""`, `null`, `undefined` and `NaN`. Every other value is truthy, including `"false"`, `"0"`, `[]` and `{}`.

### 4. Equality: `===`, `==`, `Object.is`
| | converts types? | `NaN` equals `NaN`? | `0` equals `-0`? | Use for |
|---|---|---|---|---|
| `===` | no | no | yes | almost everything |
| `==` | yes | no | yes | only `x == null` |
| `Object.is` | no | yes | no | rare meta-programming |
| SameValueZero | no | yes | yes | used by `includes`, `Map`, `Set` |

*From MDN's equality table.*[^2] "In most cases, using loose equality is discouraged."[^2]

```js
0 == ""              // true   both become 0
"" == "0"            // false  two strings, no conversion: == isn't transitive
null == undefined    // true   the one useful == case
null == 0            // false  null only loosely equals undefined
const xs = [NaN]
xs.includes(NaN)     // true   SameValueZero
xs.indexOf(NaN)      // -1     ===
```
`x == null` is true for both `null` and `undefined`, and nothing else. It's the one idiom where `==` is clearer than the alternative.[^2]

**Objects compare by reference:** `{ id: "j1" } === { id: "j1" }` is `false`, because they are two different objects. Compare IDs instead (`a.id === b.id`).

### 5. Defaults with `??` and `?.`
`??` (nullish coalescing) falls back only on `null` or `undefined`. `||` falls back on *any* falsy value, including `0` and `""`.[^3]

**In the job feed:**
```js
const junior = { salaryMin: 0, remote: false }
junior.salaryMin || "TBD"      // "TBD"  ← wrong: 0 is a real salary floor
junior.salaryMin ?? "TBD"      // 0
junior.company?.name           // undefined instead of a TypeError when company is missing
```
You can't mix `??` with `||` or `&&` without parentheses. That's a `SyntaxError`, on purpose.[^3]

## Gotchas

> [!warning] Floating point
> `0.1 + 0.2 === 0.3` is `false`. Store money as integer cents (or whole units, like the job board's `salaryMin`), never as fractional floats.

> [!warning] BigInt doesn't mix with Number
> `1n + 1` throws a `TypeError`. Convert one side explicitly first.[^1]

> [!warning] `typeof []` is `"object"`
> Use `Array.isArray(value)` to detect arrays.

## Review exercise

A minimum salary of zero is different from an omitted filter. Preserve the distinction before coercing.[^lab]

**Why can a blank filter become zero?** Numeric conversion of an empty or whitespace-only string gives zero. Validate the original text first.

Require decimal digits for this product. Convert only after checking the whole string. A different contract might explicitly permit signs, fractions or grouped digits.[^lab]

### Why reject 2e3 for a salary field that accepts decimal digits only? #level/mid

Number accepts exponent notation. A digits-only product rule is stricter than JavaScript’s number grammar.[^lab]

```mermaid
flowchart LR
  A["URL field"] --> B["Validate grammar"] --> C["Salary"]
```
*URL field → Validate grammar → Salary in the example below.*[^lab]

Use `src/salary.mjs` for this isolated job-feed exercise. Run `node src/salary.mjs`.

```js
import assert from "node:assert/strict"
function salary(raw = "") {
  if (!/^[0-9]+$/.test(raw)) return null // reject blanks first
  const n = Number(raw)
  return Number.isSafeInteger(n) ? n : null
}
assert.deepEqual(["","0","2e3","9007199254740993"].map(salary),[null,0,null,null])
```

### What can break #level/senior

**Can parseInt validate a whole field?** Parsing can stop at a non-digit and accept a prefix such as 12 in 12px. Require a full match to reject trailing junk.[^lab]

**Why check safety after validating digits?** Large integer strings can round to the same Number. Reject unsafe results or retain the original string for identifiers.[^lab]

### Try it before reading the answer

Allow surrounding spaces without allowing blank input.

> [!example]- One way to check your solution
> Trim once before the grammar check. Test a padded zero and a string of spaces.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- Why is `?remote=false` treated as remote with `if (params.get("remote"))`?
> Because `"false"` is a non-empty string, and every non-empty string is truthy. Compare explicitly: `=== "true"`.

> [!question]- When is `==` acceptable?
> `x == null`, to catch both `null` and `undefined`. Everywhere else, use `===`.

> [!question]- `salaryMin: 0`: `||` or `??` for a default?
> `??`, because `0` is a real value and `||` would replace it.

> [!ai] Verified (2026-11-29, Node 24.22.3 and 26.13.1)
> Every expression and its result in this note was run as a `node:assert` check in the job-feed sandbox, including the `typeof` table, the URL coercions, the equality lines and `1n + 1` throwing.

## Related

[[JavaScript Overview]] · [[JavaScript Scope and Closures]] · [[JavaScript Collections and Immutability]] · [[TypeScript Unions and Narrowing]] · [[_TypeScript|TypeScript]] · [[_Zod|Zod]] (parsing URL and API input into real types)

[^1]: [[src 2026-11-29 javascript docs]]: MDN, JavaScript data types and data structures (dynamic and weak typing, primitive values, null and undefined, type coercion)
[^2]: [[src 2026-11-29 javascript docs]]: MDN, Equality comparisons and sameness
[^3]: [[src 2026-11-29 javascript docs]]: MDN, Nullish coalescing operator

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN Number, equality and operators. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 2 of 62
> [[JavaScript Overview|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Scope and Closures|Next → Scope and Closures]]
