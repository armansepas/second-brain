---
type: list
status: draft
sources: ["[[src 2026-11-29 tanstack form docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [useForm options, field props, TanStack Form API]
tags: [react, forms, tanstack, reference]
---

# TanStack Form Options Cheatsheet

> [!abstract] In one breath
> Every option and API **that the guides demonstrate** (v1.33.6, 2026-11), each with where it shows up in the signup form. This is not the full API reference: https://tanstack.com/form/latest/docs/reference

## The picture: the API surface

```mermaid
flowchart TD
  OPTS["formOptions({ … })<br/>shared config"] --> FORM["form<br/>useForm / useAppForm"]
  FORM --> FIELD["form.Field / form.AppField<br/>one value"]
  FORM --> SUB["form.Subscribe<br/>reactive UI slice"]
  FORM --> APPFORM["form.AppForm<br/>form components"]
  FORM --> FG["form.FormGroup<br/>sub-form / stepper"]
  FORM --> STORE["form.store<br/>for useSelector"]
  FIELD --> FAPI["field API<br/>state · handleChange · handleBlur"]
  FIELD --> ARR["mode='array'<br/>pushValue · removeValue …"]
```
*Options go in, the form comes out, and everything you render hangs off `form`.*[^1]

## Form options (`useForm`, `useAppForm`, `formOptions`)

| Option | Does | In the signup form |
|---|---|---|
| `defaultValues` | Initial values. **Types are inferred from this** | `signupFormOpts.defaultValues` (all empty, `age: 0`) |
| `onSubmit({ value, meta })` | Runs after all validation passes | Logs the email, then `form.reset()` |
| `onSubmitMeta` | Default meta. Override it per button: `handleSubmit({ action })` | Not used (one submit button) |
| `onSubmitInvalid()` | Runs when submit is blocked, e.g. to focus the first invalid input | Not used |
| `validators` | `onChange` · `onBlur` · `onSubmit` · `onMount` · `…Async` · `onDynamic` | `onDynamic: signupSchema` + `onSubmitAsync` (server) |
| `validationLogic` | `revalidateLogic({ mode, modeAfterSubmission })`, needed for `onDynamic` | `revalidateLogic()`: on submit first, then on change |
| `listeners` | `onMount` · `onSubmit` · `onChange` · `onBlur` · `on…DebounceMs` | Not used (could autosave) |

[^1][^2]

**Pattern:** a minimal form
```tsx
const form = useForm({
  defaultValues: { email: '' },                  // types come from here: no generics
  validators: { onChange: schema },              // form-level: errors spread to fields
  onSubmit: async ({ value }) => save(value),    // only called when valid
})
```

## Field props (`form.Field`, `form.AppField`)

| Prop | Does | In the signup form |
|---|---|---|
| `name` | Type-checked path: `'a'`, `'a.b'`, `'list[0].x'` | `"email"`, `"country"`; the group sits at `"account"` |
| `validators` | Same keys as the form, plus `onChangeListenTo` / `onBlurListenTo` | `confirm_password` listens to `password` |
| `asyncDebounceMs` | Debounce for all async validators on this field | `500` on email |
| `on…AsyncDebounceMs` | Per-validator debounce override | Not used |
| `asyncAlways` | Run async validators even when the sync ones fail | Not used (the default skips them) |
| `listeners` | `onChange` · `onBlur` · `onMount` · `onSubmit` · `onUnmount` · `on…DebounceMs` | country `onChange` → clear province |
| `mode="array"` | Enables the array helpers | Not used |
| `disableErrorFlat` | Keep errors per source instead of flattening them | Not used |
| `children` | Render prop `(field) => …` | `(f) => <f.TextField label="Email" />` |

[^1][^3]

**In the signup form:** a field using four props
```tsx
<form.AppField
  name="email"                         // type-checked against defaultValues
  asyncDebounceMs={500}                // wait for typing to pause
  validators={{
    onChangeAsync: async ({ value }) =>  // runs only if sync validation passed
      (await isEmailTaken(value)) ? 'Email already registered' : undefined,
  }}
>
  {(f) => <f.TextField label="Email" type="email" />}
</form.AppField>
```

## Form API and state

| Method / prop | Does |
|---|---|
| `handleSubmit(meta?)` | Validate, then call `onSubmit` |
| `reset()` | Back to `defaultValues` (use `type="button"` or `preventDefault`) |
| `setFieldValue(name, v)` / `getFieldValue(name)` | Write / read a value programmatically |
| `store` | Pass to `useSelector(form.store, selector)` |
| `Field` · `AppField` · `Subscribe` · `AppForm` · `FormGroup` | Components bound to this form |

| State (`form.store`, `form.Subscribe`) | Meaning |
|---|---|
| `values` | Current values |
| `errorMap` | Form-level errors by validator (`onSubmit`, `onChange`…) |
| `canSubmit` | `false` once the form is touched and invalid. **`true` before any interaction** |
| `isSubmitting` | `true` while submit runs |
| `isValid` · `isPristine` | Overall validity / untouched |

[^1][^2]

## Field API and meta

| Field API | Meta flag | Meaning |
|---|---|---|
| `state.value` | `isTouched` | Changed or blurred |
| `handleChange(v)` | `isBlurred` | Lost focus at least once |
| `handleBlur()` | `isDirty` | Ever changed (**persistent**) |
| `name` · `store` · `form` | `isPristine` | Never changed |
| `parseValueWithSchema(schema)` | `isDefaultValue` | Equals the default *now* |
| | `errors` · `errorMap` · `isValid` · `isValidating` | Validation results |

Array fields add `pushValue` · `removeValue` · `insertValue` · `replaceValue` · `swapValues` · `moveValue` · `clearValues`.[^1]

## Exports

| Export | Use |
|---|---|
| `useForm` · `formOptions` | Make a form / share its config |
| `createFormHook` · `createFormHookContexts` · `createFieldMap` | Composition: see [[TanStack Form Composition]] |
| `useSelector` | Subscribe to `form.store` / `field.store` |
| `revalidateLogic` | `validationLogic` for `onDynamic` |
| `useStore` | **Deprecated**: use `useSelector` |

[^1]

## Gotchas

> [!warning] `canSubmit` is `true` on an untouched, invalid form
> Combine it with `isPristine` to block an empty first submit.[^2]

> [!warning] `isDirty` doesn't reset when you undo a change
> Use `!isDefaultValue` for "differs from default" (the react-hook-form meaning).[^1]

## Check yourself

> [!question]- Where do you put a 500ms debounce for the email check?
> `asyncDebounceMs={500}` on the email field, or `onChangeAsyncDebounceMs` inside its `validators`.

> [!question]- Which option makes `onDynamic` actually run?
> `validationLogic: revalidateLogic()`. Without it, `onDynamic` is ignored.

## Related

[[TanStack Form Core Concepts]] · [[TanStack Form Validation]] · [[TanStack Form Reactivity]] · [[_TanStack Form|TanStack Form]]

[^1]: [[src 2026-11-29 tanstack form docs]]: basic-concepts, reactivity, form-composition, form-groups, custom-errors
[^2]: [[src 2026-11-29 tanstack form docs]]: validation, dynamic-validation, submission-handling, focus-management
[^3]: [[src 2026-11-29 tanstack form docs]]: listeners, linked-fields

> [!lesson-nav] TanStack Form · 11 of 11
> [[TanStack Form Capstone - Multi-Step Job Application|← Previous]] · [[_TanStack Form|Topic map]] · [[_Front-end Interview|Next → Front-end Interview]]
