---
type: source
status: draft
sources: []
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [TanStack Form docs]
tags: [react, forms, tanstack]
---

# TanStack Form docs (React)

## Origin

- **What:** the official TanStack Form documentation. I took 21 pages (overview, installation, philosophy, comparison, React quick start, and 16 React guides) as raw markdown from the GitHub repo.
- **Site:** https://tanstack.com/form/latest
- **Repo path:** `TanStack/form` → `docs/` (main branch, last docs commit `1b2ab31a30`, 2026-11-27)
- **Author:** TanStack maintainers
- **Version at capture:** `@tanstack/react-form` **1.33.6** (npm, modified 2026-11-26)
- **Raw copy:** `raw/2026-11-29 tanstack-form-docs/` (safe to delete; the quotes below hold the key claims)

## Summary

TanStack Form is a headless, controlled, type-inferred form library for React, Vue, Angular, Solid, Lit and Svelte.
It recommends wrapping it once in your own `useAppForm` (via `createFormHook`), with pre-bound field and form components.
Validation can be sync or async, at field or form level, with any Standard Schema library. Reactivity is opt-in through `useSelector` and `form.Subscribe`.

## Key quotes

- "TanStack Form is firmly in the controlled camp." (philosophy)
- "You should never need to pass a generic or use an internal type when leveraging TanStack Form." (philosophy)
- "you should be wrapping it into your own component system or design system." (philosophy)
- "While we generally suggest using `createFormHook` for reduced boilerplate in the long-run, we also support one-off components and other behaviors using `useForm` and `form.Field`" (quick-start)
- "All properties from `useForm` can be used in `useAppForm` and all properties from `form.Field` can be used in `form.AppField`." (quick-start)
- "the `useFieldContext` must be the same one exported from your custom form context" (form-composition)
- "the values provided through context are not reactive themselves, but instead are static class instances with reactive properties" (form-composition)
- "`withForm`... These values are only used for type-checking, and are not used at runtime" (form-composition)
- "Context will not warn you when the types do not align. You risk runtime errors with this implementation." (form-composition, on `useTypedAppFormContext`)
- "Unlike `withForm`, validators cannot be specified and could be any value." (form-composition, on `withFieldGroup`)
- "we recommend limiting it to 3-5 extensions." (form-composition, on `extendForm`)
- "Tanstack Form doesn't cause re-renders when interacting with the form." (reactivity)
- "`useStore` is still exported but deprecated... Replace `useStore` with `useSelector`" (reactivity)
- "Array fields (`mode="array"`) are an exception... they don't re-render when a value inside one of their items changes." (reactivity)
- "The synchronous validation method (`onBlur`) is run first, and the asynchronous method (`onBlurAsync`) is only run if the synchronous one (`onBlur`) succeeds." (validation)
- "if you have a form validation function that returns an error, that error may be overwritten by the field-specific validation." (validation)
- "`canSubmit` is true until the form has been touched, even if some fields are 'technically' invalid" (validation)
- "in practice, disabled buttons are not accessible, use `aria-disabled` instead" (validation)
- "The value passed to the `onSubmit` function will always be the input data." (submission-handling)
- "`mode`... `submit`: Validate on submit. (**default**)" and "`modeAfterSubmission`... `change`: Validate on every change. (**default**)" (dynamic-validation)
- "We have chosen the persistent 'dirty' state model." (basic-concepts)
- Standard Schema minimums: "Zod (v3.24.0 or higher)", "Valibot (v1.0.0 or higher)", "ArkType (v2.1.20 or higher)", "Yup (v1.7.0 or higher)" (basic-concepts)
- Comparison table, first-party devtools row: "🛑\*(2)" with "\*(2) Planned". The same page says: "This comparison table is under construction and is still not completely accurate."

## Notes created

[[TanStack Form Overview]] · [[TanStack Form Setup]] · [[TanStack Form Core Concepts]] · [[TanStack Form Validation]] · [[TanStack Form Reactivity]] · [[TanStack Form Listeners and Linked Fields]] · [[TanStack Form Composition]] · [[TanStack Form Options Cheatsheet]] · [[TanStack Form Project Structure]] · map [[_TanStack Form|TanStack Form]]

## Pages captured, not yet digested

ssr (Start / Next.js / Remix), ui-libraries (Mantine, MUI, shadcn, Chakra), form-groups (`form.FormGroup` for steppers), custom-errors, focus-management, arrays (full example), devtools (digested into Setup), react-native.
