---
type: concept
status: draft
sources: ["[[src 2026-11-29 zod docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior]
aliases: [z.string, z.email, z.coerce, z.enum, optional nullable nullish]
tags: [zod, validation, typescript]
---

# Zod Primitives and Strings

> [!abstract] In one breath
> These are the building blocks for single values: strings and their formats (email, URL, date), numbers and integers, enums, literals, and the wrappers that allow a missing value (`optional`, `nullable`, `nullish`).

## The story

Each field of the job application is a single value with its own rules. The name is text with at least 2 characters, the email must look like one, years of experience is a whole number, the role is one of four choices, and the portfolio link may be left out.
This note picks the right building block for each.

## The picture

```mermaid
flowchart TD
  V["One field"] --> T{"What kind?"}
  T -->|"text"| S["z.string()<br/>+ .trim() .min() .max()"]
  T -->|"text in a known format"| F["z.email() z.httpUrl()<br/>z.iso.date() z.uuid()"]
  T -->|"number"| N["z.number() / z.int()<br/>+ .min() .max()"]
  T -->|"one of a fixed set"| E["z.enum([...])"]
  T -->|"exactly one value"| L["z.literal(...)"]
  V --> M{"May it be missing?"}
  M -->|"undefined ok"| O[".optional()"]
  M -->|"null ok"| NU[".nullable()"]
  M -->|"either"| NI[".nullish()"]
```
*First choose the type, then decide whether the value may be missing.*[^1]

## How it works

### 1. Strings: check and clean
Checks reject bad values. Transforms such as `.trim()` change the value before the next check runs.[^2]

**Pattern**
```ts
z.string().min(2).max(100)       // length rules
z.string().trim()                // removes surrounding spaces, so "  Ada  " → "Ada"
z.string().regex(/^[a-z]+$/)     // any custom pattern
```

**In the job application**
```ts
name: z.string().trim().min(2, "At least 2 characters"),
// "  A  " → trimmed to "A" → ❌ "At least 2 characters"   (real output)
```

### 2. String formats
Formats are top-level functions such as `z.email()`, `z.url()` and `z.iso.date()`.[^3]

| Schema | Accepts | Real result |
|---|---|---|
| `z.email()` | normal email addresses (roughly Gmail's rules) | `"ada@"` → ❌ Invalid email address |
| `z.url()` | **any** WHATWG URL, including `mailto:` | `"mailto:x@y.z"` → ✅ |
| `z.httpUrl()` | only `http`/`https` with a real domain | `"mailto:x@y.z"` → ❌ Invalid URL |
| `z.iso.date()` | `YYYY-MM-DD` strings | `"2024-2-3"` → ❌, `"2024-02-30"` → ❌ |

**In the job application**
```ts
email: z.email("Not a valid email"),
portfolioUrl: z.httpUrl("Must be an http(s) link").optional(),  // a portfolio must be a web page
```

### 3. Numbers and integers
`z.number()` accepts any finite number, never `NaN` or `Infinity`. `z.int()` accepts only safe integers.[^4]

**Pattern**
```ts
z.number().min(0).max(100)   // .min = .gte, .max = .lte
z.int()                      // whole numbers only
```

**In the job application**
```ts
yearsOfExperience: z.int("Whole years only").min(0).max(60),
// 7.5 → ❌ "Whole years only"
```

### 4. Coercion: turn strings into numbers
`z.coerce.number()` runs `Number(input)` before checking. That helps for env vars and query strings, where every value is a string.[^5]
```ts
z.number().parse("7")          // ❌ expected number, received string
z.coerce.number().parse("7")   // ✅ 7
```

### 5. Enums and literals
**Pattern**
```ts
const Fish = z.enum(["Salmon", "Tuna", "Trout"])   // one of a fixed set
Fish.enum.Tuna                                     // "Tuna": handy constants
z.literal("yes")                                   // exactly this one value
```

**In the job application**
```ts
export const Role = z.enum(["frontend", "backend", "fullstack", "design"])
// "ceo" → ❌ Invalid option: expected one of "frontend"|"backend"|"fullstack"|"design"
```
Pass the array inline, or declare it `as const`. Otherwise TypeScript widens it to `string`.[^6]

### 6. Optional, nullable, nullish
| Wrapper | Lets through | Type |
|---|---|---|
| `.optional()` | `undefined` | `T \| undefined` |
| `.nullable()` | `null` | `T \| null` |
| `.nullish()` | both | `T \| null \| undefined` |
[^7]

## Gotchas

> [!warning] An empty input is `""`, not `undefined`
> A form field the user left blank sends `""`. `z.httpUrl().optional()` **rejects** `""` ("Invalid URL").
> Two fixes, both real output:
> - accept blanks explicitly: `z.httpUrl().or(z.literal(""))`
> - or turn `""` into `undefined` first: `z.preprocess((v) => (v === "" ? undefined : v), z.httpUrl().optional())`

> [!warning] Coercion is blunt
> `z.coerce.number()` turns `""` into `0` (real output), so an empty field quietly becomes 0 years.
> `z.coerce.boolean()` turns `"false"` into `true`, because any non-empty string is truthy. Use `z.stringbool()` for "true"/"false"/"yes"/"no" strings.[^5]

> [!warning] `z.date()` wants a `Date` object
> `z.date()` rejects the string `"2024-01-01"`. For date strings from an `<input type="date">`, use `z.iso.date()`, which also keeps the value a string.

## Check yourself

> [!question]- Which schema for a portfolio link that must be a web page?
> `z.httpUrl()`. `z.url()` would also accept `mailto:` and other schemes.

> [!question]- Why can `z.coerce.number()` be dangerous on form inputs?
> An empty string becomes `0` and passes, so a missing value silently turns into a real number.

> [!question]- `.optional()` vs `.nullable()`?
> `optional` allows `undefined` (key missing). `nullable` allows `null` (key present, explicitly empty).

> [!ai] Verified (2026-11-29, zod 4.6.7)
> Every ✅/❌ result and error message in this note is real `tsx` output, including `"2024-02-30"` being rejected, `""` → 0, `"false"` → true, and the empty-URL behavior.

## Related

[[Zod Basics]] · [[Zod Objects and Arrays]] · [[Zod Error Messages]]

[^1]: [[src 2026-11-29 zod docs]]: api (Primitives, Literals, Optionals, Nullables)
[^2]: [[src 2026-11-29 zod docs]]: api (Strings)
[^3]: [[src 2026-11-29 zod docs]]: api (String formats, Emails, URLs, ISO dates)
[^4]: [[src 2026-11-29 zod docs]]: api (Numbers, Integers)
[^5]: [[src 2026-11-29 zod docs]]: api (Coercion, Stringbools)
[^6]: [[src 2026-11-29 zod docs]]: api (Enums)
[^7]: [[src 2026-11-29 zod docs]]: api (Optionals, Nullables, Nullish)

> [!lesson-nav] Zod · 3 of 8
> [[Zod Basics|← Previous]] · [[_Zod|Topic map]] · [[Zod Objects and Arrays|Next → Objects and Arrays]]
