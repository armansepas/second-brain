---
type: concept
status: draft
sources: ["[[src 2026-11-29 tanstack form docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
aliases: [listeners, onChangeListenTo, confirm password, autosave]
tags: [react, forms, tanstack]
---

# TanStack Form Listeners and Linked Fields

Two different tools for "field A affects field B":
- **listeners** run **side effects**, such as resetting a field, autosaving or logging.
- **`onChangeListenTo`** **re-runs validation** on a field when another field changes.

Map: [[TanStack Form]]

## Listeners: side effects

Use one when changing the country must clear the province:[^1]

```tsx
<form.Field
  name="country"
  listeners={{
    onChangeDebounceMs: 500,   // optional
    onChange: ({ value }) => form.setFieldValue('province', ''),
  }}
/>
```

- Field events: `onChange`, `onBlur`, `onMount`, `onSubmit`, `onUnmount`.
- **Form-level** `listeners` on `useForm` add `onMount` and `onSubmit`, and receive every field's `onChange`/`onBlur` with `{ formApi, fieldApi }`. That's the place for autosave:

```tsx
useForm({
  listeners: {
    onChange: ({ formApi }) => { if (formApi.state.isValid) formApi.handleSubmit() },
    onChangeDebounceMs: 500,
  },
})
```
[^1]

## Linked fields: re-validate

Without linking, if the user fills in confirm-password first and then changes the password, the confirm field keeps its stale error:[^2]

```tsx
<form.Field
  name="confirm_password"
  validators={{
    onChangeListenTo: ['password'],
    onChange: ({ value, fieldApi }) =>
      value !== fieldApi.form.getFieldValue('password') ? 'Passwords do not match' : undefined,
  }}
/>
```
`onBlurListenTo` is the blur version.[^2] For a reusable version of this pair, see `withFieldGroup` in [[TanStack Form Composition]].

> [!ai] Rule of thumb (my synthesis, not from the docs)
> If you're *changing state*, use a listener. If you're *checking validity*, use `ListenTo`. Neither needs a `useEffect`.

> [!ai] Verified by running it (2026-11-29)
> Changing the country from `ca` to `de` reset the province to `""`. Changing the password after confirm matched showed "Passwords do not match".

[^1]: [[src 2026-11-29 tanstack form docs]]: listeners
[^2]: [[src 2026-11-29 tanstack form docs]]: linked-fields
