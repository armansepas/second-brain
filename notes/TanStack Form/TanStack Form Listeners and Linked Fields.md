---
type: concept
status: draft
sources: ["[[src 2026-11-29 tanstack form docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid]
aliases: [listeners, onChangeListenTo, confirm password, autosave]
tags: [react, forms, tanstack]
---

# TanStack Form Listeners and Linked Fields

> [!abstract] In one breath
> When field A affects field B, you have two tools.
> A **listener** *does something* when A changes, like resetting B. **`onChangeListenTo`** *re-checks* B's validation when A changes.

## The story

Two bugs show up on the signup page:
1. **Country/province:** the user picks Canada → Ontario, then switches to Germany. "Ontario" is still selected.
2. **Password/confirm:** the user fills in confirm, then edits the password. Confirm should now be wrong, but it still looks valid, because its validator only ran when *confirm* changed.

The first bug needs a side effect. The second needs a re-validation.[^1][^2]

## The picture

```mermaid
flowchart LR
  A["Field A changes"] --> Q{"What should happen to B?"}
  Q -- "change B's state<br/>(reset, fill, save)" --> L["listeners.onChange on A<br/>→ form.setFieldValue('B', …)"]
  Q -- "re-check B's validity" --> V["validators.onChangeListenTo: ['A']<br/>on B"]
```
*Listeners change state. `ListenTo` re-runs validation.*[^1][^2]

## How it works

### 1. Side effect: reset the province
Put a listener on `country`. It fires after the value changes and clears `province`.[^1]

```mermaid
sequenceDiagram
  participant U as User
  participant C as country field
  participant L as listeners.onChange
  participant P as province field
  U->>C: picks "Germany"
  C->>L: onChange({ value: 'de' })
  L->>P: form.setFieldValue('province', '')
  P-->>U: province is empty again
```
*The listener reacts to the change. It doesn't validate anything.*[^1]

**Pattern:**
```tsx
<form.Field
  name="fieldA"
  listeners={{
    onChange: ({ value }) => form.setFieldValue('fieldB', resetValue), // side effect on another field
    onChangeDebounceMs: 500, // optional: wait for a pause (useful if this calls an API)
  }}
/>
```
Events: `onChange`, `onBlur`, `onMount`, `onSubmit`, `onUnmount`.[^1]

**In the signup form:**
```tsx
<form.AppField
  name="country"
  listeners={{
    // a province from the old country is no longer valid → clear it
    onChange: () => form.setFieldValue('province', ''),
  }}
>
  {(field) => <field.SelectField label="Country" options={COUNTRIES} />}
</form.AppField>
```

### 2. Linked validation: confirm password
On `confirm_password`, list `password` in `onChangeListenTo`. Now editing the password re-runs confirm's validator.[^2]

```mermaid
sequenceDiagram
  participant U as User
  participant PW as password
  participant CF as confirm_password
  U->>CF: types "longpassword"
  U->>PW: changes to "different123"
  PW-->>CF: listed in onChangeListenTo, so re-run onChange
  CF-->>U: "Passwords do not match"
```
*Without `onChangeListenTo`, confirm would keep its old "valid" state.*[^2]

**Pattern:**
```tsx
<form.Field
  name="fieldB"
  validators={{
    onChangeListenTo: ['fieldA'], // also re-run this validator when fieldA changes
    onChange: ({ value, fieldApi }) =>
      value !== fieldApi.form.getFieldValue('fieldA') ? 'message' : undefined, // read the other field
  }}
/>
```
`onBlurListenTo` does the same on blur.[^2]

**In the signup form:** inside the reusable `PasswordFields` group.
```tsx
<group.AppField
  name="confirm_password"
  validators={{
    onChangeListenTo: ['password'], // password edits re-check confirm
    // in a field group, read siblings via group.getFieldValue (the form's shape is unknown here)
    onChange: ({ value }) =>
      value !== group.getFieldValue('password') ? 'Passwords do not match' : undefined,
  }}
>
  {(field) => <field.TextField label="Confirm password" type="password" />}
</group.AppField>
```

### 3. Form-wide listeners: autosave
Listeners on `useForm` add `onMount` and `onSubmit`, and receive *every* field's `onChange` and `onBlur` with `{ formApi, fieldApi }`.[^1]

**Pattern:**
```tsx
useForm({
  listeners: {
    onChange: ({ formApi, fieldApi }) => { /* fieldApi = the field that changed */ },
    onChangeDebounceMs: 500, // one call per pause in typing
  },
})
```

**Example from the docs:** autosave. The signup form doesn't use this, since it saves on submit.
```tsx
useForm({
  listeners: {
    onChange: ({ formApi }) => {
      if (formApi.state.isValid) formApi.handleSubmit() // only save valid data
    },
    onChangeDebounceMs: 500,
  },
})
```

## Use it when / skip it when

| You want to… | Use |
|---|---|
| Reset, fill or copy another field | Field `listeners.onChange` |
| Log, autosave or track every change | Form-level `listeners` |
| Re-validate a field when another changes | `onChangeListenTo` / `onBlurListenTo` |
| Validate a value | A validator ([[TanStack Form Validation]]), not a listener |

> [!ai] Rule of thumb (my synthesis, not from the docs)
> If you're *changing state*, use a listener. If you're *checking validity*, use `ListenTo`. Neither needs a `useEffect`.

## Real implementation

The snippets in steps 1 and 2 are taken from the tested files. You can read them in full, in context, in [[TanStack Form Project Structure]]:
- `location-section.tsx`: the country listener and the `Subscribe`-driven province list
- `password-fields.tsx`: the `withFieldGroup` holding password and confirm. Its group API is covered in [[TanStack Form Composition]].

> [!ai] Verified by running it (2026-11-29)
> - Changing the country from `ca` to `de` reset the province to `""`.
> - Changing the password after confirm matched showed "Passwords do not match".

## Gotchas

> [!warning] Listeners don't validate
> A listener that returns an error message does nothing. Error messages belong in `validators`.[^1]

> [!warning] Debounce API calls
> A listener that fetches on every keystroke floods your server. Set `onChangeDebounceMs`.[^1]

## Check yourself

> [!question]- Country changes and province must be cleared. Listener or `ListenTo`?
> Listener: it changes state, with `form.setFieldValue('province', '')`.

> [!question]- Confirm stays "valid" after the password is edited. What's the fix?
> Add `onChangeListenTo: ['password']` to confirm's validators.

> [!question]- Where would you put autosave?
> In form-level `listeners.onChange`, debounced, calling `formApi.handleSubmit()` when `isValid` is true.

## Related

[[TanStack Form Validation]] · [[TanStack Form Composition]] · [[TanStack Form Project Structure]] · [[_TanStack Form|TanStack Form]]

[^1]: [[src 2026-11-29 tanstack form docs]]: listeners
[^2]: [[src 2026-11-29 tanstack form docs]]: linked-fields

> [!lesson-nav] TanStack Form · 6 of 11
> [[TanStack Form Reactivity|← Previous]] · [[_TanStack Form|Topic map]] · [[TanStack Form Composition|Next → Composition]]
