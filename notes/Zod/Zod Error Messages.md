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
aliases: [error param, flattenError, treeifyError, prettifyError, ZodError]
tags: [zod, validation, typescript]
---

# Zod Error Messages

> [!abstract] In one breath
> Set human messages with the `error` param, which takes a string or a function. Then turn the issue list into the shape your UI needs: `flattenError` (flat forms), `treeifyError` (nested data) or `prettifyError` (logs). Each issue's `path` tells you which field it belongs to.

## The story

An applicant submits and sees `Invalid input: expected int, received number` under "Years of experience". That's Zod's default, and it's written for developers.
You want "Whole years only", and you want it **under the right field**, including inside the third past job.

## The picture

```mermaid
flowchart LR
  E["ZodError<br/>.issues[]"] --> F["z.flattenError<br/>{ formErrors, fieldErrors }"]
  E --> T["z.treeifyError<br/>nested like the schema"]
  E --> P["z.prettifyError<br/>readable string"]
  E --> M["your own mapper<br/>path → form field name"]
  F --> UI1["flat forms"]
  T --> UI2["nested forms"]
  P --> LOG["logs, CLI"]
  M --> TF["TanStack Form<br/>server errors"]
```
*There's one issue list and four ways to present it. Pick the one that matches your UI.*[^1]

## How it works

### 1. Set the message: the `error` param
Almost every Zod API takes a message, as a string or as `{ error }`.[^2]

**Pattern**
```ts
z.string().min(2, "At least 2 characters")                          // short form
z.string().min(2, { error: "At least 2 characters" })               // params form
z.string().min(2, { error: (iss) => `At least ${iss.minimum} characters` })  // function: uses issue details
```
All three print `At least 2 characters` for `"A"` (real output).

**In the job application:** "required" and "wrong type" from one function.
```ts
const Name = z.string({
  error: (iss) => (iss.input === undefined ? "Name is required" : "Name must be text"),
})
// undefined → "Name is required"     42 → "Name must be text"
```
Return `undefined` from an error function to fall back to the default message.[^2]

### 2. Which message wins?
When several levels define a message, the most specific one wins:[^3]

```mermaid
flowchart TD
  C["1 · check-level<br/>.min(5, 'Too short!')"] --> S["2 · schema-level<br/>z.string('Invalid name')"]
  S --> PP["3 · per-parse<br/>.parse(x, { error })"]
  PP --> G["4 · global<br/>z.config({ customError })"]
```
*Higher in the chain beats lower.*

```ts
z.string("Invalid name").min(5, "Too short!").safeParse("ab")   // "Too short!"   (the check's own message)
z.string("Invalid name").min(5).safeParse("ab")                  // "Invalid name" (schema-level covers its checks)
```

### 3. Format the issues for your UI
Take this failing application: name too short, bad email, and job #1 ending before it starts.

**`z.flattenError`**: one level, good for flat forms.
```ts
z.flattenError(error)
// { formErrors: [],
//   fieldErrors: { name: ["At least 2 characters"], email: ["Not a valid email"],
//                  pastJobs: ["End date can't be before start date"] } }   ← index and field are lost
```

**`z.treeifyError`**: mirrors the schema, so it keeps nesting.
```ts
const tree = z.treeifyError(error)
tree.properties?.pastJobs?.items?.[0]?.properties?.end?.errors   // ["End date can't be before start date"]
```

**`z.prettifyError`**: a string for logs (real output).
```text
✖ At least 2 characters
  → at name
✖ Not a valid email
  → at email
✖ End date can't be before start date
  → at pastJobs[0].end
```
[^1]

### 4. Map issues to form field names
TanStack Form names nested fields like `pastJobs[0].end`. When your **server** validates with Zod and sends errors back, convert each `path` into that format:

```ts
// src/features/apply/zod-to-fields.ts
export function zodToFieldErrors(error: z.ZodError): Record<string, string> {
  const toName = (path: PropertyKey[]) =>
    path.reduce<string>(
      (name, key) =>
        typeof key === "number" ? `${name}[${key}]`       // array index → [0]
        : name ? `${name}.${String(key)}` : String(key),  // object key → .end
      "",
    )
  const fields: Record<string, string> = {}
  for (const issue of error.issues) fields[toName(issue.path)] ??= issue.message  // keep the first message per field
  return fields
}
// → { name: "At least 2 characters", email: "Not a valid email", "pastJobs[0].end": "End date can't be before start date" }
```
That object plugs straight into a TanStack Form `onSubmitAsync` result as `{ fields }`. See [[TanStack Form Validation]].

> [!ai] This helper is mine, not from the Zod docs
> The `zodToFieldErrors` mapper and the `pastJobs[0].end` naming match how TanStack Form names fields (from its docs), but the function itself is my code. It was type-checked and run: the output above is real.
> When you pass a Zod schema **directly** to TanStack Form's validators, it maps errors to fields by itself, so you only need this for errors coming back from the server.

## Gotchas

> [!warning] `flattenError` hides where in a list the error was
> A nested error collapses onto the top key (`pastJobs`), and the index and field are dropped. For forms with lists, use `treeifyError` or the path mapper.

> [!warning] A schema-level message covers every issue of that schema
> `z.int("Whole years only")` also says "Whole years only" when the value is the string `"seven"` (real output). Use a function message if those cases need different wording.

> [!tip] Input values are not in issues by default
> Zod leaves input values out of issues so sensitive data doesn't end up in logs. Opt in with `reportInput: true` only when you need it.[^2]

## Check yourself

> [!question]- Which formatter for a form with a list of past jobs?
> `treeifyError` (keeps the nesting), or map `issue.path` to field names yourself. `flattenError` loses the index.

> [!question]- `z.string("A").min(5, "B")` gets `"ab"`. Which message?
> "B". A check-level message beats a schema-level one.

> [!ai] Verified (2026-11-29, zod 4.6.7, TypeScript 7.0)
> Every message, the precedence results, all three formatter outputs and the mapper result are real `tsx` output. The code passes `tsc --strict`.

## Related

[[Zod Basics]] · [[Zod Refinements and Transforms]] · [[TanStack Form Validation]]

[^1]: [[src 2026-11-29 zod docs]]: error-formatting (treeifyError, prettifyError, flattenError)
[^2]: [[src 2026-11-29 zod docs]]: error-customization (The error param, Include input in issues)
[^3]: [[src 2026-11-29 zod docs]]: error-customization (Error precedence)

> [!lesson-nav] Zod · 6 of 8
> [[Zod Refinements and Transforms|← Previous]] · [[_Zod|Topic map]] · [[Zod Scenario - Validate Job Postings from an ATS Webhook|Next → Scenario - Validate Job Postings from an ATS Webhook]]
