---
type: concept
status: draft
sources: ["[[src 2026-11-29 tanstack form docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
aliases: [validators, onChangeAsync, revalidateLogic, zod TanStack Form]
tags: [react, forms, tanstack, validation]
---

# TanStack Form Validation

You choose **when** validation runs, **where** it lives (on a field or the whole form) and **how** it's written (a function or a schema). A validator returns an error, or `undefined` when the value is valid. Map: [[TanStack Form]]

## When: the validator keys

`validators={{ onChange, onBlur, onSubmit, onMount, onChangeAsync, onBlurAsync, onSubmitAsync, onDynamic }}`[^1]

- You can mix them. Errors pile up in `meta.errors` (an array). `meta.errorMap.onChange` tells you which validator produced each one.
- Blur validation only fires if the input calls `field.handleBlur`.
- **Sync runs first. The async validator only runs if the sync one passed.** Set `asyncAlways: true` to always run it.

## Async and debouncing

```tsx
<form.Field
  name="email"
  asyncDebounceMs={500}                 // applies to all async validators on this field
  validators={{
    onChangeAsyncDebounceMs: 1500,      // override for one validator
    onChangeAsync: async ({ value }) => (await taken(value)) ? 'Taken' : undefined,
  }}
/>
```
[^1]

## Where: field vs form

- **Field level:** `validators` on `form.Field`.
- **Form level:** `validators` on `useForm`. It can return `{ form: 'msg', fields: { age: '…', 'details.email': '…' } }` to put errors on specific fields. This is the pattern for **server-side validation in `onSubmitAsync`**.[^1]
- ⚠️ If both levels report an error for the same field, the field-level error wins.[^1]

## How: schemas (Standard Schema)

Pass a Zod, Valibot, ArkType, Yup or Effect schema anywhere a function goes. Give the form one schema and its errors land on each field automatically.[^1]

```tsx
useForm({ defaultValues, validators: { onChange: z.object({ age: z.number().min(13) }) } })
```

- With a schema, form-level `errorMap.onChange` is a `Record<field, Issue[]>`, not a string. Field `errors` hold issue objects with a `.message`.[^1]
- **Transforms are not applied.** `onSubmit` receives the *input* values. Call `schema.parse(value)` inside `onSubmit` if you need the output, and type `defaultValues` as `z.input<typeof schema>`.[^2]
- Inside a function validator: `fieldApi.parseValueWithSchema(schema)`.[^1]

## Dynamic validation: the "validate on submit, then live" UX

```tsx
useForm({
  validationLogic: revalidateLogic({ mode: 'submit', modeAfterSubmission: 'change' }), // the defaults
  validators: { onDynamic: schema },
})
```
`onDynamic` is ignored unless `validationLogic` is set.[^3]

## Blocking submit

`state.canSubmit` is false once the form is touched and invalid. Note that it's **true before any interaction**, so combine it with `isPristine` if needed. Use `aria-disabled` rather than `disabled`, because disabled buttons aren't accessible.[^1]

> [!ai] Verified by running it (2026-11-29, v1.33.6, zod 4.6.7)
> In [[TanStack Form Project Structure]], `revalidateLogic()` plus `onDynamic: schema` showed every schema error on the first empty submit. A form-level `onSubmitAsync` returning `{ form, fields }` put "Reserved name" on the name field and the form message in `errorMap.onSubmit`.

## Related

[[TanStack Form Listeners and Linked Fields]] (cross-field rules) · [[TanStack Form Core Concepts]]

[^1]: [[src 2026-11-29 tanstack form docs]]: validation, basic-concepts
[^2]: [[src 2026-11-29 tanstack form docs]]: submission-handling
[^3]: [[src 2026-11-29 tanstack form docs]]: dynamic-validation
