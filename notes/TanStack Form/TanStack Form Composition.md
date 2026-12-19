---
type: concept
status: draft
sources: ["[[src 2026-11-29 tanstack form docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [createFormHook, useAppForm, withForm, withFieldGroup, useFieldContext, AppField]
tags: [react, forms, tanstack, architecture]
---

# TanStack Form Composition

> [!abstract] In one breath
> Build **one app-wide form hook** (`useAppForm`) that already knows your inputs and buttons. Every form then shrinks to `<f.TextField label="Email" />`, and every field name stays fully type-checked.

## The story

You're building the signup page for your side project. The first form is fine.
By the third one (signup, profile, settings) you're copy-pasting the same `<label><input value onChange onBlur/>{errors}</label>` block everywhere.
Change the error styling once, and you edit 30 places. The docs admit raw TanStack Form is "verbose out-of-the-box".[^1]

**The fix:** wire your inputs to the form once with `createFormHook`, then reuse them everywhere.

## The picture

```mermaid
flowchart TD
  CTX["createFormHookContexts()<br/>hooks/form-context.ts"] --> FC["fieldContext + useFieldContext"]
  CTX --> FO["formContext + useFormContext"]
  FC --> TF["Your field components<br/>TextField, NumberField…"]
  FO --> SB["Your form components<br/>SubmitButton"]
  TF --> CFH["createFormHook({ … })<br/>hooks/form.ts"]
  SB --> CFH
  FC --> CFH
  FO --> CFH
  CFH --> UAF["useAppForm<br/>create a form"]
  CFH --> WF["withForm<br/>a slice of a big form"]
  CFH --> WFG["withFieldGroup<br/>fields reused across forms"]
  UAF --> PAGE["signup-page.tsx"]
  WF --> SEC["location-section.tsx"]
  WFG --> PW["password-fields.tsx"]
```
*Read it top to bottom. Contexts feed your inputs, the inputs feed `createFormHook`, and `createFormHook` gives you the three tools your pages use.*[^1]

## How it works

### 1. Make the two contexts (their own file)
A **field context** carries one input's state, and a **form context** carries the whole form. Your inputs *and* `createFormHook` both import them, so they get a separate file.[^1]

**Pattern**
```ts
// form-context.ts: imported by inputs AND by createFormHook, so it lives alone
export const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts()
```

**In the signup form** (`src/hooks/form-context.ts`)
```ts
import { createFormHookContexts } from '@tanstack/react-form'

// Separate file on purpose: field components import from here,
// and form.ts imports the field components. No circular import.
export const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts()
```

### 2. Write inputs that read from context, not props
A **field component** asks "which field am I under?" with `useFieldContext<T>()`. Read live state with `useSelector(field.store, …)`, because the component sits outside `Field`'s render function.[^1][^2]

**Pattern**
```tsx
function MyInput() {
  const field = useFieldContext<string>()                          // the field this input is rendered under
  const errors = useSelector(field.store, (s) => s.meta.errors)    // subscribe, or errors go stale
  return <input value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} />
}
```

**In the signup form** (`components/form/text-field.tsx`, trimmed)
```tsx
export function TextField({ label, type = 'text' }: { label: string; type?: 'text' | 'email' | 'password' }) {
  const field = useFieldContext<string>()                                // typed as a string field
  const value = useSelector(field.store, (s) => s.value)                 // live value
  const isValidating = useSelector(field.store, (s) => s.meta.isValidating) // true while the async email check runs
  return (
    <label>
      <span>{label}</span>
      <input name={field.name} type={type} value={value}
        onChange={(e) => field.handleChange(e.target.value)}            // push the value into the form
        onBlur={field.handleBlur} />                                    // needed for onBlur validators + isTouched
      {isValidating && <small>checking…</small>}
      <FieldErrors />                                                    {/* shared error renderer, also context-based */}
    </label>
  )
}
```

A **form component** (submit button, error summary) uses `useFormContext()` to reach the whole form.[^1]

**In the signup form** (`components/form/submit-button.tsx`)
```tsx
export function SubmitButton({ label }: { label: string }) {
  const form = useFormContext()                                          // whole form, not one field
  return (
    <form.Subscribe selector={(s) => [s.canSubmit, s.isSubmitting] as const}>  {/* re-renders only this button */}
      {([canSubmit, isSubmitting]) => (
        <button type="submit" aria-disabled={!canSubmit || isSubmitting}>      {/* aria-disabled: accessible */}
          {isSubmitting ? 'Saving…' : label}
        </button>
      )}
    </form.Subscribe>
  )
}
```

### 3. Register them once with `createFormHook`
This turns your components into `field.X` and `form.X` slots with full types. `useAppForm` accepts **every `useForm` option**.[^3]

**Pattern**
```ts
export const { useAppForm, withForm, withFieldGroup } = createFormHook({
  fieldContext, formContext,           // the SAME instances your inputs import
  fieldComponents: { MyInput },        // become field.MyInput inside AppField
  formComponents: { MySubmit },        // become form.MySubmit inside AppForm
})
```

**In the signup form** (`src/hooks/form.ts`)
```ts
export const { useAppForm, withForm, withFieldGroup } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { TextField, NumberField, SelectField },   // every input the app has
  formComponents: { SubmitButton },                           // form-wide UI
})
```

### 4. Use them: `AppField` for inputs, `AppForm` for form-wide UI
`AppField` provides the field context, and `AppForm` provides the form context. Without those wrappers, your components have nothing to read.[^1]

**Pattern**
```tsx
const form = useAppForm({ defaultValues: { name: '' }, onSubmit: ({ value }) => save(value) })

<form.AppField name="name">{(f) => <f.MyInput />}</form.AppField>   {/* name is type-checked */}
<form.AppForm><form.MySubmit /></form.AppForm>                      {/* form-level component */}
```

**In the signup form** (`features/signup/signup-page.tsx`, trimmed)
```tsx
const form = useAppForm({
  ...signupFormOpts,                                   // values + validators shared with sections
  onSubmit: async ({ value }) => { console.log('created', value.email); form.reset() },
})

<form.AppField name="name">{(f) => <f.TextField label="Name" />}</form.AppField>
<form.AppField name="age">{(f) => <f.NumberField label="Age" />}</form.AppField>
<form.AppForm>
  <form.SubmitButton label="Create account" />
</form.AppForm>
```

### 5. Split big forms with `withForm`
`withForm` makes a component you render as `<Section form={form} />`. Its `defaultValues` are "only used for type-checking", so spread the page's `formOptions`.[^1]

**Pattern**
```tsx
const Section = withForm({
  ...formOpts,                          // same options as the page, used for types only
  props: { title: 'Default title' },    // optional extra props (with defaults)
  render: function Render({ form, title }) {   // named function: keeps ESLint's hook rules happy
    return <form.AppField name="x">{(f) => <f.MyInput />}</form.AppField>
  },
})
// <Section form={form} title="Hi" />
```

**In the signup form** (`features/signup/location-section.tsx`, trimmed)
```tsx
export const LocationSection = withForm({
  ...signupFormOpts,                                   // shared contract: values + validators
  render: function Render({ form }) {
    return (
      <form.AppField
        name="country"
        listeners={{ onChange: () => form.setFieldValue('province', '') }}  // new country → clear province
      >
        {(field) => <field.SelectField label="Country" options={COUNTRIES} />}
      </form.AppField>
    )
  },
})
```

### 6. Reuse field groups with `withFieldGroup`
For fields that come as a set in many forms, like password + confirm. You get a `group` (not a `form`), and you mount it at any path.[^1]

**Pattern**
```tsx
const Group = withFieldGroup({
  defaultValues: { a: '', b: '' },       // keys only: used to map onto the host form
  render: function Render({ group }) {   // group.AppField / group.getFieldValue, scoped to the group
    return <group.AppField name="a">{(f) => <f.MyInput />}</group.AppField>
  },
})
// <Group form={form} fields="some.nested.path" />
```

**In the signup form** (`features/signup/password-fields.tsx`, trimmed)
```tsx
<group.AppField
  name="confirm_password"
  validators={{
    onChangeListenTo: ['password'],                  // re-validate when password changes
    onChange: ({ value }) =>
      value !== group.getFieldValue('password')      // group API, not form: the group can live at any path
        ? 'Passwords do not match' : undefined,
  }}
>
  {(field) => <field.TextField label="Confirm password" type="password" />}
</group.AppField>
// mounted in the page as: <PasswordFields form={form} fields="account" />
```

### 7. Two escape hatches
- **`useTypedAppFormContext(opts)`:** for when you can't pass `form` as a prop (e.g. under a router `<Outlet />`). It gives up type checking.[^1]
- **`X.extendForm({ fieldComponents })`:** adds team-only inputs to a shared hook. A duplicate name is a TS error, and you should keep it to 3–5 extensions.[^1]

## Which composition API do I use?

```mermaid
flowchart TD
  Q1{"Just one quick form,<br/>no shared inputs?"} -->|yes| UF["useForm + form.Field"]
  Q1 -->|no| UAF["useAppForm<br/>(your app hook)"]
  UAF --> Q2{"Form too big<br/>for one file?"}
  Q2 -->|yes| WF["withForm"]
  UAF --> Q3{"Same fields reused<br/>in other forms?"}
  Q3 -->|yes| WFG["withFieldGroup"]
  UAF --> Q4{"Can't pass form as a prop?<br/>e.g. router Outlet"}
  Q4 -->|yes| TC["useTypedAppFormContext<br/>last resort, no type safety"]
  UAF --> Q5{"Team needs extra inputs<br/>on a shared hook?"}
  Q5 -->|yes| EF["extendForm"]
```
*Default to `useAppForm`. Every other API is an answer to one specific problem.*[^1]

| API | Solves | Watch out |
|---|---|---|
| `useForm` | One-off forms | Verbose at scale |
| `useAppForm` | Every app form | Same options as `useForm` |
| `withForm` | Big forms split across files | Spread the shared `formOptions` |
| `withFieldGroup` | Field sets reused across forms | Can't declare validators, and errors are `unknown` |
| `useTypedAppFormContext` | Components you can't pass props to | "Context will not warn you when the types do not align" |
| `extendForm` | Team-specific inputs on a shared hook | Duplicate names are a TS error. Keep it to 3–5 extensions |

[^1]

## Use it when / skip it when

| Use it when | Skip it when |
|---|---|
| 2+ forms share the same inputs | A single throwaway form |
| You have a design system or component library | You're prototyping and the markup changes hourly |
| Big forms need splitting across files | The form has 2 fields |

## Real implementation

The full tested app hook, inputs and signup page live in [[TanStack Form Project Structure]]. The core of it:

> [!example]- `src/hooks/form.ts`: the app-wide hook
> ```ts
> import { createFormHook } from '@tanstack/react-form'
> import { fieldContext, formContext } from './form-context'
> import { TextField } from '../components/form/text-field'
> import { NumberField } from '../components/form/number-field'
> import { SelectField } from '../components/form/select-field'
> import { SubmitButton } from '../components/form/submit-button'
>
> // Defined once, used by every form in the app.
> export const { useAppForm, withForm, withFieldGroup } = createFormHook({
>   fieldContext,
>   formContext,
>   fieldComponents: { TextField, NumberField, SelectField },
>   formComponents: { SubmitButton },
> })
> ```

> [!example]- Tree-shaking many inputs with `lazy`
> ```tsx
> const TextField = lazy(() => import('../components/text-fields.tsx'))   // loaded only when first rendered
> const { useAppForm, withForm } = createFormHook({
>   fieldContext, formContext,
>   fieldComponents: { TextField },
>   formComponents: {},
> })
> // wrap the page in <Suspense fallback={…}>: shown while the input chunk loads
> ```
> From the docs, for apps with hundreds of inputs.[^1]

## Gotchas

> [!warning] Page validators that `withForm` doesn't know about break the types
> If `useAppForm` has form-level validators (e.g. `onSubmitAsync` returning strings) that the `withForm` options lack, `<Section form={form} />` fails to type-check, because the `errorMap` types differ.

> [!ai] Found by running the type checker (2026-11-29, v1.33.6)
> **Fix:** put `defaultValues`, `validators` and `validationLogic` in the shared `formOptions`. Spread it into both `useAppForm` and `withForm`, and keep only `onSubmit` on the page.
> The docs hint at this ("spread `formOpts`… without needing to redeclare") but never state the error.

> [!warning] Arrow-function `render` trips ESLint
> Write `render: function Render({ form }) {…}`. An arrow function isn't seen as a component, so the hook rules complain.[^1]

> [!warning] Contexts in the same file as `createFormHook`
> This leads to circular imports: inputs import the context, and `form.ts` imports the inputs. Give the contexts their own file.[^1]

> [!tip] Context isn't a re-render trap here
> The values in context are "static class instances with reactive properties" (TanStack Store), so providing them doesn't re-render the tree.[^1]

## Check yourself

> [!question]- Why must `form-context.ts` be its own file?
> Your inputs import `useFieldContext` from it, and `form.ts` imports both the contexts and the inputs. One file would create a cycle. It must also be the *same* context instance everywhere.

> [!question]- `<f.TextField />` renders nothing useful outside `form.AppField`. Why?
> `AppField` is what provides the field context that `useFieldContext()` reads. Plain `form.Field` doesn't.

> [!question]- When is `useTypedAppFormContext` the right choice?
> Only when you can't pass `form` as a prop, for example a router `<Outlet />`. It gives up type safety.

## Related

[[TanStack Form Project Structure]] · [[TanStack Form Reactivity]] · [[TanStack Form Listeners and Linked Fields]] · [[_TanStack Form|TanStack Form]]

[^1]: [[src 2026-11-29 tanstack form docs]]: form-composition
[^2]: [[src 2026-11-29 tanstack form docs]]: reactivity
[^3]: [[src 2026-11-29 tanstack form docs]]: quick-start

> [!lesson-nav] TanStack Form · 7 of 11
> [[TanStack Form Listeners and Linked Fields|← Previous]] · [[_TanStack Form|Topic map]] · [[TanStack Form Project Structure|Next → Project Structure]]
