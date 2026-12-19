---
type: concept
status: draft
sources: ["[[src 2026-11-29 tanstack form docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [validators, onChangeAsync, revalidateLogic, zod TanStack Form]
tags: [react, forms, tanstack, validation]
---

# TanStack Form Validation

> [!abstract] In one breath
> A validator is a function or a schema that returns an error, or `undefined` when the value is fine.
> You decide **when** it runs (change, blur, submit), **where** it lives (field or whole form) and **how** it's written (a function or Zod).

## The story

You're building the signup page for your side project. It has five rules:
- Name: at least 2 characters.
- Age: 13 or older.
- Email: must not already be registered, which needs the server.
- Username "admin": the server rejects it only when you submit.
- Errors shouldn't be shouted at the user before they've even tried to submit.

Each rule needs a different *when* and *where*. That's what this note is about.

## The picture

```mermaid
flowchart TD
  V["A validator"] --> W{"When?"}
  V --> P{"Where?"}
  V --> H{"How?"}
  W --> W1["onChange · onBlur · onSubmit · onMount"]
  W --> W2["…Async versions, debounced"]
  W --> W3["onDynamic + revalidateLogic"]
  P --> P1["Field: validators on form.Field"]
  P --> P2["Form: validators on useForm"]
  H --> H1["Function returning an error"]
  H --> H2["Standard Schema: Zod, Valibot, ArkType…"]
```
*Every rule in the signup form is one pick from each column.*[^1]

## How it works

### 1. A sync rule on one field: age ≥ 13
A validator gets `{ value }` and returns a message or `undefined`. Messages land in `field.state.meta.errors`.[^1]

**Pattern:**
```tsx
<form.Field
  name="someField"
  validators={{
    onChange: ({ value }) => (isBad(value) ? 'message' : undefined), // undefined = valid
  }}
/>
```

**In the signup form:**
```tsx
<form.Field
  name="age"
  validators={{
    // runs on every keystroke; the message ends up in field.state.meta.errors
    onChange: ({ value }) => (value < 13 ? 'You must be 13 or older' : undefined),
  }}
/>
```

You can combine keys on one field. `errors` holds every current error, and `errorMap.onChange` holds only the error from that trigger.[^1]

> [!tip] Blur needs wiring
> `onBlur` validators only fire if your input calls `field.handleBlur`.[^1]

### 2. An async rule: "email already registered"
Use `onChangeAsync`, and debounce it so you don't hit the server on every keystroke.[^1]

```mermaid
sequenceDiagram
  participant U as You (typing)
  participant F as email field
  participant S as onChange (sync)
  participant A as onChangeAsync
  U->>F: types "me@taken.com"
  F->>S: run sync validator first
  alt sync returns an error
    S-->>F: error in meta.errors, async skipped
  else sync passes
    F->>A: wait asyncDebounceMs (500 ms)
    A-->>F: "Email already registered"
  end
```
*The async validator only runs if the sync one passed. `asyncAlways: true` makes it run every time.*[^1]

**Pattern:**
```tsx
<form.Field
  name="someField"
  asyncDebounceMs={500}                 // wait for typing to pause before calling async validators
  validators={{
    onChangeAsync: async ({ value }) => (await checkServer(value)) ? 'message' : undefined,
    onChangeAsyncDebounceMs: 1500,      // optional per-validator override of asyncDebounceMs
  }}
/>
```

**In the signup form:**
```tsx
<form.AppField
  name="email"
  asyncDebounceMs={500} // one server call per pause, not per keystroke
  validators={{
    // fake API in api.ts: '@taken.com' emails count as registered
    onChangeAsync: async ({ value }) =>
      (await isEmailTaken(value)) ? 'Email already registered' : undefined,
  }}
>
  {(f) => <f.TextField label="Email" type="email" />}
</form.AppField>
```

### 3. One schema for the whole form
Don't write a validator per field. Give the form one schema, and **its errors land on each field automatically**.[^1]
New to schemas? See [[Zod Basics]] (how a schema works) and [[Zod Refinements and Transforms]] (why `onSubmit` gets input values).

**Pattern:**
```tsx
useForm({
  defaultValues,
  validators: { onChange: schema }, // any Standard Schema: Zod, Valibot, ArkType, Yup, Effect
})
```

**In the signup form:**
```ts
export const signupSchema = z.object({
  name: z.string().min(2, 'At least 2 characters'),
  email: z.email('Not a valid email'),
  age: z.number().min(13, 'You must be 13 or older'), // replaces the per-field age rule
  // …country, province, account.password
})
// used as validators: { onDynamic: signupSchema } (see step 4 for why onDynamic)
```

Inside a custom validator, `fieldApi.parseValueWithSchema(schema)` returns the schema's errors.[^1]

### 4. "Quiet until submit, then live": `revalidateLogic`
`onDynamic` validators change *when* they run depending on whether the user has submitted yet.[^2]

```mermaid
stateDiagram-v2
  [*] --> BeforeSubmit
  BeforeSubmit: Before first submit
  BeforeSubmit: validate on mode (default submit)
  AfterSubmit: After first submit
  AfterSubmit: validate on modeAfterSubmission (default change)
  BeforeSubmit --> AfterSubmit: user clicks Submit
```
*With the defaults, the user sees nothing until they first submit, then errors update as they type.*[^2]

**Pattern:**
```tsx
useForm({
  validationLogic: revalidateLogic({ mode: 'submit', modeAfterSubmission: 'change' }), // these are the defaults
  validators: { onDynamic: schemaOrFn }, // ignored unless validationLogic is set
})
```

**In the signup form:**
```ts
formOptions({
  defaultValues,
  validationLogic: revalidateLogic(), // don't shout before the first submit; live afterwards
  validators: { onDynamic: signupSchema },
})
```

> [!warning] `onDynamic` needs `validationLogic`
> Without `validationLogic`, `onDynamic` is never called.[^2]

### 5. Server says no: errors back onto fields
A form-level `onSubmitAsync` can return `{ form, fields }`, which puts each message on a specific field.[^1]

```mermaid
flowchart TD
  S["form.handleSubmit()"] --> V["Run validators<br/>(incl. onSubmitAsync → server)"]
  V --> OK{"Any errors?"}
  OK -- "no" --> SUB["onSubmit({ value })"]
  OK -- "yes" --> E["fields: name → 'Reserved name'<br/>errorMap.onSubmit → 'Could not create account'"]
  E --> INV["Submit blocked<br/>(onSubmitInvalid runs)"]
```
*`onSubmit` only runs when every validator passes.*[^1][^3]

**Pattern:**
```tsx
validators: {
  onSubmitAsync: async ({ value }) => {
    const errors = await serverCheck(value)
    if (!errors) return null                     // nothing returned = valid, so onSubmit runs
    return {
      form: 'Form-wide message',                 // optional → form errorMap.onSubmit
      fields: { 'details.email': 'Field message' }, // deep names work
    }
  },
}
```

**In the signup form:**
```ts
onSubmitAsync: async ({ value }) => {
  const res = await createAccount({
    name: value.name, email: value.email, age: value.age,
    country: value.country, province: value.province,
    password: value.account.password,  // flatten the nested group for the API
  })
  // the fake API rejects name "admin" → { name: 'Reserved name' } shows under the name input
  return res.ok ? undefined : { form: 'Could not create account', fields: res.fieldErrors }
},
```

## Use it when / skip it when

| Use this | When |
|---|---|
| Field `onChange` | Instant, cheap, single-field rules (age ≥ 13) |
| Field `onBlur` | Rules that annoy the user mid-typing |
| `…Async` + debounce | Anything that hits a server (email taken) |
| Form schema (`onDynamic` / `onChange`) | Most rules. One schema means one source of truth |
| Form `onSubmitAsync` | Server-side validation of the whole payload |

## Real implementation

> [!example]- `signup-options.ts`: the schema, revalidateLogic and the server check
> ```ts
> // Everything that shapes the form's TYPES lives here, so withForm sections and useAppForm agree
> export const signupFormOpts = formOptions({
>   defaultValues,
>   validationLogic: revalidateLogic(), // validate on submit, then on every change
>   validators: {
>     onDynamic: signupSchema, // whole-form schema; errors land on each field
>     onSubmitAsync: async ({ value }) => {
>       const res = await createAccount({
>         name: value.name,
>         email: value.email,
>         age: value.age,
>         country: value.country,
>         province: value.province,
>         password: value.account.password,
>       })
>       // map server errors onto fields; undefined = valid → onSubmit runs
>       return res.ok ? undefined : { form: 'Could not create account', fields: res.fieldErrors }
>     },
>   },
> })
> ```
> Full, tested file: [[TanStack Form Project Structure]].

> [!ai] Verified by running it (2026-11-29, v1.33.6, zod 4.6.7)
> - In [[TanStack Form Project Structure]], `revalidateLogic()` plus `onDynamic: schema` showed every schema error on the first empty submit.
> - `onSubmitAsync` returning `{ form, fields }` put "Reserved name" on the name field and "Could not create account" in `errorMap.onSubmit`.

## Gotchas

> [!warning] Field errors beat form errors
> If the form and the field both report an error for the same field, only the field-level error shows.[^1]

> [!warning] Schema transforms are not applied
> `onSubmit` receives the *input* values. Call `schema.parse(value)` inside `onSubmit` to get the output, and type `defaultValues` as `z.input<typeof schema>`.[^3]

> [!warning] Form-level schema errors aren't strings
> With a schema, form-level `errorMap.onChange` is `Record<field, Issue[]>`. Field `errors` hold issue objects with a `.message`.[^1]

> [!warning] `canSubmit` starts as true
> It only turns false once the form has been touched and is invalid. Combine it with `isPristine` to block an untouched submit. Use `aria-disabled` instead of `disabled`, for accessibility.[^1]

## Check yourself

> [!question]- The email field has both `onChange` and `onChangeAsync`. The sync one fails. Does the server get called?
> No. Async only runs if sync passes, unless `asyncAlways: true` is set.

> [!question]- You set `validators: { onDynamic: schema }`, but nothing ever validates. Why?
> `onDynamic` needs `validationLogic: revalidateLogic()` on the form.

> [!question]- How do you show the server's "Reserved name" under the name input?
> Return `{ fields: { name: 'Reserved name' } }` from the form's `onSubmitAsync`.

## Related

[[TanStack Form Listeners and Linked Fields]] (cross-field rules) · [[TanStack Form Core Concepts]] · [[TanStack Form Project Structure]] · [[_TanStack Form|TanStack Form]] · [[_Zod|Zod]] · [[Zod Error Messages]]

[^1]: [[src 2026-11-29 tanstack form docs]]: validation, basic-concepts
[^2]: [[src 2026-11-29 tanstack form docs]]: dynamic-validation
[^3]: [[src 2026-11-29 tanstack form docs]]: submission-handling, focus-management

> [!lesson-nav] TanStack Form · 4 of 11
> [[TanStack Form Core Concepts|← Previous]] · [[_TanStack Form|Topic map]] · [[TanStack Form Reactivity|Next → Reactivity]]
