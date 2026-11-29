---
type: concept
status: draft
sources: ["[[src 2026-11-29 tanstack form docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
aliases: [createFormHook, useAppForm, withForm, withFieldGroup, useFieldContext, AppField]
tags: [react, forms, tanstack, architecture]
---

# TanStack Form Composition

**Why:** raw `useForm` plus `form.Field` is verbose, and it repeats your input markup in every form.
**What:** build **one app-wide hook**, `useAppForm`, with your inputs pre-bound. Then split big forms with `withForm` and reuse groups of fields with `withFieldGroup`. All of it stays fully typed with no generics.[^1] Map: [[TanStack Form]]

## The chain

```
createFormHookContexts()  →  fieldContext, formContext, useFieldContext, useFormContext
        ↓ (your inputs call useFieldContext / useFormContext)
createFormHook({ fieldContext, formContext, fieldComponents, formComponents })
        ↓
useAppForm · withForm · withFieldGroup · useTypedAppFormContext · extendForm
```

| API | Use it for | Gets |
|---|---|---|
| `useAppForm(opts)` | Creating a form. Takes the same options as `useForm` | `form.AppField`, `form.AppForm` + everything `form` has |
| `fieldComponents: { TextField }` | Inputs bound to **one field** | rendered as `<form.AppField name="x">{(f) => <f.TextField/>}</form.AppField>` |
| `formComponents: { SubmitButton }` | UI bound to **the whole form** (submit, error summary) | rendered inside `<form.AppForm><form.SubmitButton/></form.AppForm>` |
| `withForm({...formOpts, props, render})` | Splitting a big form into files | `render({ form, ...props })`, used as `<Section form={form} />` |
| `withFieldGroup({ defaultValues, render })` | A group of fields reused **across different forms** (password + confirm, address) | `render({ group })`, used as `<G form={form} fields="account" />` |
| `useTypedAppFormContext(opts)` | **Last resort** when you can't pass props (e.g. a router `<Outlet/>`) | ⚠️ no type checking: types are trusted blindly |
| `X.extendForm({ fieldComponents })` | Adding team-specific inputs to a shared hook | Duplicate names are a TS error. Keep it to 3–5 extensions |

[^1]

## Rules that bite

- **Contexts go in their own file.** The `useFieldContext` your inputs import must be the same one passed to `createFormHook`.[^1]
- `AppField` provides the field context and `AppForm` provides the form context. Bound components only work inside them.[^1]
- In a field component, read reactive meta with `useSelector(field.store, …)`. See [[TanStack Form Reactivity]].[^1]
- `withForm`'s `defaultValues` are **only used for types**. Spread the same `formOptions` there so the section and the page agree.[^1]
- Write `render: function Render(...)`, not an arrow function, or ESLint's hook rules complain.[^1]
- `withFieldGroup` can't declare form-level validators, so its inputs must accept `unknown` error types. Use `group.getFieldValue`, not `form.getFieldValue`.[^1]
- Map group fields to a different location with `fields={{ password: 'pw' }}`, or use `createFieldMap(defaults)`. This only works for objects.[^1]
- Lots of inputs? Wrap them in `lazy()` inside `createFormHook` and put a `<Suspense>` around the page.[^1]

> [!ai] Found by running the type checker (2026-11-29, v1.33.6)
> If the page's `useAppForm` has **form-level validators** (e.g. `onSubmitAsync` returning strings) that the `withForm` section's options don't have, `<Section form={form} />` fails to type-check. The `errorMap` types don't match.
> **Fix:** put `defaultValues`, `validators` and `validationLogic` in the shared `formOptions`. Spread it into both places, and keep only `onSubmit` on the page.
> The docs hint at this ("spread `formOpts`… without needing to redeclare") but never state the error. Worked example: [[TanStack Form Project Structure]].

## Which API do I use?

The docs have a decision chart: ![](https://raw.githubusercontent.com/TanStack/form/main/docs/assets/react_form_composability.svg)

[^1]: [[src 2026-11-29 tanstack form docs]]: form-composition, quick-start, reactivity
