---
type: concept
status: draft
sources: ["[[src 2026-11-29 tanstack form docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
aliases: [formOptions, form.Field, field state, isDirty]
tags: [react, forms, tanstack]
---

# TanStack Form Core Concepts

The building blocks are form options, a form instance, fields, field state, and the field API. Everything else is built on these. Map: [[TanStack Form]]

## The pieces

| Piece | What it is | Example |
|---|---|---|
| `formOptions({...})` | A reusable, typed config, shared between the page, its sections and the server | `formOptions({ defaultValues })` |
| Form instance | `useForm(...)` or `useAppForm(...)`. Holds state, runs validation, submits | `form.handleSubmit()` |
| `form.Field` | Binds one value by `name`. A render prop gives you `field` | `<form.Field name="age">{(field) => …}</form.Field>` |
| `field.state` | `value` plus `meta` (errors, flags) | `field.state.meta.errors` |
| Field API | Methods to change state | `field.handleChange(v)`, `field.handleBlur()` |

[^1]

Minimal one-off form (no composition):[^1]

```tsx
const form = useForm({
  defaultValues: { firstName: '' },
  onSubmit: async ({ value }) => console.log(value),
})

<form onSubmit={(e) => { e.preventDefault(); form.handleSubmit() }}>
  <form.Field name="firstName">
    {(field) => (
      <input
        value={field.state.value}
        onBlur={field.handleBlur}
        onChange={(e) => field.handleChange(e.target.value)}
      />
    )}
  </form.Field>
</form>
```

**Why `name` matters:** it's type-checked against `defaultValues`, including deep paths like `'details.email'` and `'hobbies[0].name'`.[^1]

## Field meta flags

- `isTouched`: the user changed or blurred the field.
- `isBlurred`: the field lost focus at least once.
- `isDirty`: the value was ever changed. **Persistent:** it stays `true` even if the value is reverted.
- `isPristine`: the opposite of `isDirty`.
- `isDefaultValue`: the current value equals the default.

[^1]

**Gotcha:** react-hook-form and Formik treat "dirty" as "differs from default". To get that behavior, use `!isDefaultValue`.[^1]

## Arrays

Use `mode="array"` on the parent field, then render children as `name={`hobbies[${i}].name`}`.
Helpers: `pushValue`, `removeValue`, `swapValues`, `moveValue`, `insertValue`, `replaceValue`, `clearValues`.[^1]

## Reset gotcha

`<button type="reset">` also triggers the native HTML reset, which breaks `<select>`. Call `event.preventDefault()` before `form.reset()`, or use `type="button"`.[^1]

## Related

[[TanStack Form Validation]] · [[TanStack Form Reactivity]] · [[TanStack Form Options Cheatsheet]]

[^1]: [[src 2026-11-29 tanstack form docs]]: basic-concepts, quick-start
