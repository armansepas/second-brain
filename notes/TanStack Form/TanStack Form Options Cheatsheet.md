---
type: list
status: draft
sources: ["[[src 2026-11-29 tanstack form docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
aliases: [useForm options, field props, TanStack Form API]
tags: [react, forms, tanstack, reference]
---

# TanStack Form Options Cheatsheet

The options and APIs **that the guides demonstrate** (v1.33.6, 2026-11). This isn't the full API reference. For everything else, see https://tanstack.com/form/latest/docs/reference. Map: [[TanStack Form]]

## `useForm` / `useAppForm` / `formOptions`

| Option | Does |
|---|---|
| `defaultValues` | Initial values. **Types are inferred from this** |
| `onSubmit({ value, meta })` | Runs after all validation passes |
| `onSubmitMeta` | Default meta. Override it per button: `form.handleSubmit({ action: 'continue' })` |
| `onSubmitInvalid()` | Runs when submit is blocked, e.g. to focus the first invalid input |
| `validators` | `onChange`, `onBlur`, `onSubmit`, `onMount`, `…Async`, `onDynamic`. A function or a schema |
| `validationLogic` | `revalidateLogic({ mode, modeAfterSubmission })`, needed for `onDynamic` |
| `listeners` | `onMount`, `onSubmit`, `onChange`, `onBlur`, `on…DebounceMs` |

## `form.Field` / `form.AppField` props

| Prop | Does |
|---|---|
| `name` | Type-checked path: `'a'`, `'a.b'`, `'list[0].x'` |
| `validators` | Same keys as above, plus `onChangeListenTo`, `onBlurListenTo`, `on…AsyncDebounceMs` |
| `asyncDebounceMs` | Debounce for all async validators on this field |
| `asyncAlways` | Run async validators even when sync ones fail |
| `listeners` | `onChange`, `onBlur`, `onMount`, `onSubmit`, `onUnmount`, `on…DebounceMs` |
| `mode="array"` | Enables the array helpers |
| `disableErrorFlat` | Keep errors per source instead of flattening them (see the custom-errors guide) |
| `children` | Render prop: `(field) => …` |

## Form API (what `form` has)

`handleSubmit(meta?)` · `reset()` · `setFieldValue(name, v)` · `getFieldValue(name)` · `store` (for `useSelector`) · `Field` · `Subscribe` · `AppField` · `AppForm` · `FormGroup`

**Form state** (`form.store` / `form.Subscribe`): `values` · `errorMap` · `canSubmit` · `isSubmitting` · `isValid` · `isPristine`

## Field API (what `field` has)

`state.value` · `state.meta.{errors, errorMap, isValid, isValidating, isTouched, isBlurred, isDirty, isPristine, isDefaultValue}` · `handleChange(v)` · `handleBlur()` · `name` · `store` · `form` · `parseValueWithSchema(schema)`
Array fields add `pushValue` · `removeValue` · `insertValue` · `replaceValue` · `swapValues` · `moveValue` · `clearValues`

## Exports

`useForm` · `formOptions` · `createFormHook` · `createFormHookContexts` · `createFieldMap` · `useSelector` · `revalidateLogic` · `useStore` (deprecated)

All of the above comes from [[src 2026-11-29 tanstack form docs]], across the basic-concepts, validation, dynamic-validation, listeners, submission-handling, reactivity, form-composition, focus-management and custom-errors pages.
