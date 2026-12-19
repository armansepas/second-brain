---
type: howto
status: draft
sources: ["[[src 2026-11-29 tanstack form docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [TanStack Form folder structure, TanStack Form example]
tags: [react, forms, tanstack, architecture, example]
---

# TanStack Form Project Structure

> [!abstract] In one breath
> A real folder layout plus a complete, **tested** signup form. Inputs are written once, each feature owns its own schema and sections, and the page only wires things together and says what happens on submit.

## The story

Your side project needs a signup page: name, email (must not be taken), age (13+), country → province, and password + confirm.
The server can still reject the request, for example if the name is reserved.
You want this to be the *first* of many forms, so the inputs and the hook must be reusable from day one.

> [!ai] Built by AI, then type-checked and run
> The docs sketch this layout (`src/hooks/form-context.ts`, `src/hooks/form.ts`, `src/components/…`, `src/features/people/{shared-form, nested-form, page}`).[^1]
> I composed the full example from the documented APIs. Then, **on 2026-11-29, with `@tanstack/react-form` 1.33.6, zod 4.6.7, React 19.3 and TypeScript 7.0**, it passed `tsc --strict` and a jsdom click-through test:
> 1. An empty submit showed every schema error.
> 2. Changing the country reset the province.
> 3. Changing the password re-flagged confirm.
> 4. The debounced async email check ran.
> 5. Server errors landed on the right fields.
>
> The explanatory comments were added afterwards, and the compiled output is identical. Not tested: SSR, real network calls, styling.

## The picture: who imports whom

```mermaid
flowchart LR
  subgraph APP["App-wide · write once"]
    CTX["hooks/form-context.ts"]
    subgraph INPUTS["components/form/"]
      TF["text-field"]
      NF["number-field"]
      SF["select-field"]
      FE["field-errors"]
      SB["submit-button"]
    end
    HOOK["hooks/form.ts<br/>useAppForm · withForm · withFieldGroup"]
  end
  subgraph FEAT["features/signup/ · one per feature"]
    OPTS["signup-options.ts<br/>schema + formOptions"]
    API["api.ts"]
    LOC["location-section.tsx"]
    PW["password-fields.tsx"]
    PAGE["signup-page.tsx"]
  end
  CTX --> INPUTS
  CTX --> HOOK
  INPUTS --> HOOK
  HOOK --> LOC
  HOOK --> PW
  HOOK --> PAGE
  API --> OPTS
  OPTS --> LOC
  OPTS --> PAGE
  LOC --> PAGE
  PW --> PAGE
  API --> PAGE
```
*Arrows point from the imported file to the one importing it. Nothing in `APP` knows about signup, and `signup-options` is the one contract the page and its sections share.*

## The picture: clicking "Create account"

```mermaid
sequenceDiagram
  actor U as User
  participant P as signup-page
  participant F as form (useAppForm)
  participant S as signupSchema (onDynamic)
  participant A as createAccount (onSubmitAsync)
  U->>P: click "Create account"
  P->>F: form.handleSubmit()
  F->>S: validate all values
  alt schema errors
    S-->>F: issues per field
    F-->>U: errors shown under each field, submit stops
  else schema passes
    F->>A: onSubmitAsync({ value })
    alt server rejects
      A-->>F: { form, fields }
      F-->>U: "Reserved name" on the field + form message
    else server accepts
      A-->>F: undefined (valid)
      F->>P: onSubmit({ value })
      P->>F: form.reset()
    end
  end
```
*`onSubmit` only runs after every validator passes. Server errors come back as plain return values, not exceptions.*[^2]

## Build it in 5 steps

### 1. Contexts and app hook (`hooks/`)
**Why:** this is written once for the whole app. Every form after this gets your inputs for free.

**Pattern**
```ts
// form-context.ts
export const { fieldContext, formContext, useFieldContext, useFormContext } = createFormHookContexts()
// form.ts
export const { useAppForm, withForm, withFieldGroup } = createFormHook({
  fieldContext, formContext,           // same instances the inputs import
  fieldComponents: { /* inputs */ },
  formComponents: { /* buttons */ },
})
```

**In the signup form**
```ts
export const { useAppForm, withForm, withFieldGroup } = createFormHook({
  fieldContext,
  formContext,
  // become <field.TextField />… inside form.AppField
  fieldComponents: { TextField, NumberField, SelectField },
  // become <form.SubmitButton /> inside form.AppForm
  formComponents: { SubmitButton },
})
```

### 2. Inputs (`components/form/`)
**Why:** each input finds its field through context, so the page never passes `value`, `onChange` or `errors` by hand.

**Pattern**
```tsx
const field = useFieldContext<number>()                           // typed field
const value = useSelector(field.store, (s) => s.value)            // live value
<input value={value} onChange={(e) => field.handleChange(e.target.valueAsNumber)} />
```

**In the signup form** (`number-field.tsx`)
```tsx
<input
  name={field.name}
  type="number"
  value={value}
  // valueAsNumber, not value: the form stores a number, not "30"
  onChange={(e) => field.handleChange(e.target.valueAsNumber)}
  onBlur={field.handleBlur}
/>
```

### 3. Schema and shared options (`features/signup/signup-options.ts`)
**Why:** one place defines the values, their types and the form-level validators. The page and every section spread it, so their types always agree.

**Pattern**
```ts
export const opts = formOptions({
  defaultValues,                          // types are inferred from here
  validationLogic: revalidateLogic(),     // submit first, then live
  validators: { onDynamic: schema, onSubmitAsync: serverCheck },
})
```

**In the signup form**
```ts
validators: {
  onDynamic: signupSchema, // whole-form schema; errors land on each field
  // Runs on submit, after the schema passes: the server gets the final say
  onSubmitAsync: async ({ value }) => {
    const res = await createAccount({ /* …mapped values… */ })
    // undefined = valid. { form, fields } puts a form message + per-field errors
    return res.ok ? undefined : { form: 'Could not create account', fields: res.fieldErrors }
  },
},
```

### 4. Sections and groups (`location-section.tsx`, `password-fields.tsx`)
**Why:** it keeps the page short. `withForm` slices *this* form, and `withFieldGroup` is reusable in *any* form that has the same keys.

**In the signup form**
```tsx
<form.AppField
  name="country"
  listeners={{
    // side effect: changing country invalidates province
    onChange: () => form.setFieldValue('province', ''),
  }}
>
```

### 5. The page (`signup-page.tsx`)
**Why:** the page only composes. It spreads the options, adds `onSubmit`, and lays out fields and sections.

**In the signup form**
```tsx
const form = useAppForm({
  ...signupFormOpts,                               // values + validators from step 3
  onSubmit: async ({ value }) => { /* only after ALL validators pass */ },
})
// …
<LocationSection form={form} />                     {/* withForm slice */}
<PasswordFields form={form} fields="account" />     {/* group mounted at values.account */}
```

## Use it when / skip it when

| Use this layout when | Simplify when |
|---|---|
| The app will have several forms | It's one form in a prototype: a single file with `useForm` is fine |
| A form has distinct sections | The form has 2–3 fields: skip `withForm` |
| Field sets repeat across forms | Nothing repeats: skip `withFieldGroup` |

## Real implementation

All 12 files, exactly as tested (comments added afterwards).

> [!example]- `src/hooks/form-context.ts`: the two contexts, alone to avoid import cycles
> ```ts
> import { createFormHookContexts } from '@tanstack/react-form'
>
> // Separate file on purpose: field components import from here,
> // and form.ts imports the field components. No circular import.
> export const { fieldContext, formContext, useFieldContext, useFormContext } =
>   createFormHookContexts()
> // fieldContext / formContext → passed to createFormHook in form.ts
> // useFieldContext → used by every input (TextField…) to find "its" field
> // useFormContext  → used by form-wide components (SubmitButton)
> ```

> [!example]- `src/hooks/form.ts`: the app-wide hook: registers every input once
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
>   // become <field.TextField />… inside form.AppField
>   fieldComponents: { TextField, NumberField, SelectField },
>   // become <form.SubmitButton /> inside form.AppForm
>   formComponents: { SubmitButton },
> })
> ```

> [!example]- `src/components/form/text-field.tsx`: text/email/password input bound via context
> ```tsx
> import { useSelector } from '@tanstack/react-form'
> import { useFieldContext } from '../../hooks/form-context'
> import { FieldErrors } from './field-errors'
>
> export function TextField({ label, type = 'text' }: { label: string; type?: 'text' | 'email' | 'password' }) {
>   // The field this input is rendered under (via form.AppField), typed as string
>   const field = useFieldContext<string>()
>   const value = useSelector(field.store, (s) => s.value)
>   // true while an async validator runs (e.g. the email-taken check)
>   const isValidating = useSelector(field.store, (s) => s.meta.isValidating)
>   return (
>     <label>
>       <span>{label}</span>
>       <input
>         name={field.name}
>         type={type}
>         value={value}
>         // push every keystroke into the form state (controlled input)
>         onChange={(e) => field.handleChange(e.target.value)}
>         // marks the field touched/blurred and runs onBlur validators
>         onBlur={field.handleBlur}
>       />
>       {isValidating && <small>checking…</small>}
>       <FieldErrors />
>     </label>
>   )
> }
> ```

> [!example]- `src/components/form/number-field.tsx`: number input, stores a real number
> ```tsx
> import { useSelector } from '@tanstack/react-form'
> import { useFieldContext } from '../../hooks/form-context'
> import { FieldErrors } from './field-errors'
>
> export function NumberField({ label }: { label: string }) {
>   const field = useFieldContext<number>()
>   const value = useSelector(field.store, (s) => s.value)
>   return (
>     <label>
>       <span>{label}</span>
>       <input
>         name={field.name}
>         type="number"
>         value={value}
>         // valueAsNumber, not value: the form stores a number, not "30"
>         onChange={(e) => field.handleChange(e.target.valueAsNumber)}
>         onBlur={field.handleBlur}
>       />
>       <FieldErrors />
>     </label>
>   )
> }
> ```

> [!example]- `src/components/form/select-field.tsx`: dropdown, options passed in
> ```tsx
> import { useSelector } from '@tanstack/react-form'
> import { useFieldContext } from '../../hooks/form-context'
> import { FieldErrors } from './field-errors'
>
> type Option = { value: string; label: string }
>
> // options come from the caller, so one component serves every dropdown
> export function SelectField({ label, options }: { label: string; options: Option[] }) {
>   const field = useFieldContext<string>()
>   const value = useSelector(field.store, (s) => s.value)
>   return (
>     <label>
>       <span>{label}</span>
>       <select
>         name={field.name}
>         value={value}
>         onChange={(e) => field.handleChange(e.target.value)}
>         onBlur={field.handleBlur}
>       >
>         <option value="">Choose…</option>
>         {options.map((o) => (
>           <option key={o.value} value={o.value}>{o.label}</option>
>         ))}
>       </select>
>       <FieldErrors />
>     </label>
>   )
> }
> ```

> [!example]- `src/components/form/field-errors.tsx`: renders string or schema errors after touch
> ```tsx
> import { useSelector } from '@tanstack/react-form'
> import { useFieldContext } from '../../hooks/form-context'
>
> // Errors can be strings (functions) or Standard Schema issues ({ message }).
> function toMessage(err: unknown): string {
>   if (typeof err === 'string') return err
>   if (err && typeof err === 'object' && 'message' in err) return String(err.message)
>   return ''
> }
>
> export function FieldErrors() {
>   // unknown: this component works for any field type (string, number…)
>   const field = useFieldContext<unknown>()
>   // Subscribe to errors: outside form.Field, field.state is NOT reactive
>   const errors = useSelector(field.store, (s) => s.meta.errors)
>   const isTouched = useSelector(field.store, (s) => s.meta.isTouched)
>   // Don't shout at the user before they've interacted with the field
>   if (!isTouched || errors.length === 0) return null
>   return <em role="alert">{errors.map(toMessage).filter(Boolean).join(', ')}</em>
> }
> ```

> [!example]- `src/components/form/submit-button.tsx`: form component: reacts to canSubmit/isSubmitting
> ```tsx
> import { useFormContext } from '../../hooks/form-context'
>
> export function SubmitButton({ label }: { label: string }) {
>   // Whole form, not one field: provided by <form.AppForm>
>   const form = useFormContext()
>   return (
>     // Subscribe re-renders only this button when canSubmit/isSubmitting change
>     <form.Subscribe selector={(s) => [s.canSubmit, s.isSubmitting] as const}>
>       {([canSubmit, isSubmitting]) => (
>         // aria-disabled instead of disabled: docs note disabled buttons aren't accessible
>         <button type="submit" aria-disabled={!canSubmit || isSubmitting}>
>           {isSubmitting ? 'Saving…' : label}
>         </button>
>       )}
>     </form.Subscribe>
>   )
> }
> ```

> [!example]- `src/features/signup/signup-options.ts`: schema + formOptions: the shared contract
> ```ts
> import { formOptions, revalidateLogic } from '@tanstack/react-form'
> import { z } from 'zod'
> import { createAccount } from './api'
>
> // One schema = types + validation.
> export const signupSchema = z.object({
>   name: z.string().min(2, 'At least 2 characters'),
>   email: z.email('Not a valid email'),
>   age: z.number().min(13, 'You must be 13 or older'),
>   country: z.string().min(1, 'Pick a country'),
>   province: z.string().min(1, 'Pick a province'),
>   account: z.object({
>     password: z.string().min(8, 'At least 8 characters'),
>     confirm_password: z.string(),
>   }),
> })
>
> // z.input, not z.infer: TanStack Form works with the schema's INPUT type
> export type SignupValues = z.input<typeof signupSchema>
>
> const defaultValues: SignupValues = {
>   name: '',
>   email: '',
>   age: 0,
>   country: '',
>   province: '',
>   account: { password: '', confirm_password: '' },
> }
>
> // Everything that shapes the form's TYPES lives here (values + form validators),
> // so withForm sections and useAppForm agree. Put onSubmit in the page.
> export const signupFormOpts = formOptions({
>   defaultValues,
>   validationLogic: revalidateLogic(), // validate on submit, then on every change
>   validators: {
>     onDynamic: signupSchema, // whole-form schema; errors land on each field
>     // Runs on submit, after the schema passes: the server gets the final say
>     onSubmitAsync: async ({ value }) => {
>       const res = await createAccount({
>         name: value.name,
>         email: value.email,
>         age: value.age,
>         country: value.country,
>         province: value.province,
>         password: value.account.password,
>       })
>       // undefined = valid. { form, fields } puts a form message + per-field errors
>       return res.ok ? undefined : { form: 'Could not create account', fields: res.fieldErrors }
>     },
>   },
> })
> ```

> [!example]- `src/features/signup/location-section.tsx`: withForm slice: country → province
> ```tsx
> import { withForm } from '../../hooks/form'
> import { signupFormOpts } from './signup-options'
>
> const COUNTRIES = [
>   { value: 'ca', label: 'Canada' },
>   { value: 'de', label: 'Germany' },
> ]
> const PROVINCES: Record<string, { value: string; label: string }[]> = {
>   ca: [{ value: 'on', label: 'Ontario' }, { value: 'qc', label: 'Quebec' }],
>   de: [{ value: 'by', label: 'Bavaria' }, { value: 'be', label: 'Berlin' }],
> }
>
> // A slice of the big form in its own file. Typed from signupFormOpts, no generics.
> export const LocationSection = withForm({
>   ...signupFormOpts,
>   // Named function (not an arrow) so ESLint treats it as a component
>   render: function Render({ form }) {
>     return (
>       <fieldset>
>         <legend>Location</legend>
>         <form.AppField
>           name="country"
>           listeners={{
>             // side effect: changing country invalidates province
>             onChange: () => form.setFieldValue('province', ''),
>           }}
>         >
>           {(field) => <field.SelectField label="Country" options={COUNTRIES} />}
>         </form.AppField>
>
>         {/* Re-render only this part when country changes */}
>         <form.Subscribe selector={(s) => s.values.country}>
>           {(country) => (
>             <form.AppField name="province">
>               {(field) => <field.SelectField label="Province" options={PROVINCES[country] ?? []} />}
>             </form.AppField>
>           )}
>         </form.Subscribe>
>       </fieldset>
>     )
>   },
> })
> ```

> [!example]- `src/features/signup/password-fields.tsx`: withFieldGroup: reusable password pair
> ```tsx
> import { withFieldGroup } from '../../hooks/form'
>
> // Reusable in ANY form that has { password, confirm_password } somewhere.
> export const PasswordFields = withFieldGroup({
>   // Keys only matter for typing/mapping; values aren't used at runtime
>   defaultValues: { password: '', confirm_password: '' },
>   render: function Render({ group }) {
>     return (
>       <fieldset>
>         <legend>Password</legend>
>         <group.AppField name="password">
>           {(field) => <field.TextField label="Password" type="password" />}
>         </group.AppField>
>         <group.AppField
>           name="confirm_password"
>           validators={{
>             onChangeListenTo: ['password'], // re-run when password changes
>             // group.getFieldValue: works wherever the group is mounted ("account", top level…)
>             onChange: ({ value }) =>
>               value !== group.getFieldValue('password') ? 'Passwords do not match' : undefined,
>           }}
>         >
>           {(field) => <field.TextField label="Confirm password" type="password" />}
>         </group.AppField>
>       </fieldset>
>     )
>   },
> })
> ```

> [!example]- `src/features/signup/api.ts`: fake server calls
> ```ts
> // Fake API. Replace with fetch / server function / TanStack Query mutation.
> // Used by the email field's debounced onChangeAsync validator
> export async function isEmailTaken(email: string): Promise<boolean> {
>   await new Promise((r) => setTimeout(r, 300))
>   return email.endsWith('@taken.com')
> }
>
> export type SignupPayload = {
>   name: string
>   email: string
>   age: number
>   country: string
>   province: string
>   password: string
> }
>
> // Returns field errors instead of throwing, so the form can show them per field
> export async function createAccount(data: SignupPayload): Promise<{ ok: true } | { ok: false; fieldErrors: Record<string, string> }> {
>   await new Promise((r) => setTimeout(r, 500))
>   if (data.name.toLowerCase() === 'admin') return { ok: false, fieldErrors: { name: 'Reserved name' } }
>   return { ok: true }
> }
> ```

> [!example]- `src/features/signup/signup-page.tsx`: the page: useAppForm + onSubmit + layout
> ```tsx
> import { useAppForm } from '../../hooks/form'
> import { signupFormOpts } from './signup-options'
> import { LocationSection } from './location-section'
> import { PasswordFields } from './password-fields'
> import { isEmailTaken } from './api'
>
> export function SignupPage() {
>   const form = useAppForm({
>     ...signupFormOpts,
>     onSubmit: async ({ value }) => {
>       // Only runs once every validator (incl. onSubmitAsync) passed.
>       console.log('created', value.email)
>       form.reset()
>     },
>   })
>
>   return (
>     <form
>       onSubmit={(e) => {
>         e.preventDefault() // stop the browser's full-page form post
>         e.stopPropagation()
>         void form.handleSubmit() // runs validators, then onSubmit if all pass
>       }}
>     >
>       <form.AppField name="name">{(f) => <f.TextField label="Name" />}</form.AppField>
>
>       <form.AppField
>         name="email"
>         // wait 500ms after the last keystroke before hitting the API
>         asyncDebounceMs={500}
>         validators={{
>           onChangeAsync: async ({ value }) =>
>             (await isEmailTaken(value)) ? 'Email already registered' : undefined,
>         }}
>       >
>         {(f) => <f.TextField label="Email" type="email" />}
>       </form.AppField>
>
>       <form.AppField name="age">{(f) => <f.NumberField label="Age" />}</form.AppField>
>
>       <LocationSection form={form} />
>       {/* fields="account": mount the group at values.account */}
>       <PasswordFields form={form} fields="account" />
>
>       {/* Form-level message from onSubmitAsync's { form: '...' } */}
>       <form.Subscribe selector={(s) => s.errorMap.onSubmit}>
>         {(err) => (typeof err === 'string' ? <p role="alert">{err}</p> : null)}
>       </form.Subscribe>
>
>       <form.AppForm>
>         <form.SubmitButton label="Create account" />
>       </form.AppForm>
>     </form>
>   )
> }
> ```

## Gotchas

> [!warning] Validators on the page, not in `formOptions`
> `<LocationSection form={form} />` stops type-checking. Keep `validators` and `validationLogic` in `signup-options.ts`. See [[TanStack Form Composition]].

> [!warning] Reading `field.state` in custom inputs
> Outside `form.Field`'s render function, read meta through `useSelector(field.store, …)`, or the errors never update.[^3]

> [!warning] Transformed schema values
> `onSubmit` receives the schema's *input* values, which is why `SignupValues` uses `z.input`. Call `schema.parse(value)` if you need the transformed output.[^2]

## Check yourself

> [!question]- Which files would you touch to add a "Profile" form?
> Only a new `features/profile/` folder (options, page, maybe sections). `hooks/` and `components/form/` are reused as they are.

> [!question]- The server says the name is reserved. How does that reach the name input?
> `onSubmitAsync` returns `{ fields: { name: 'Reserved name' } }`. TanStack Form puts that on the `name` field's errors, and `FieldErrors` renders it.

> [!question]- Why does `signup-options.ts` import `api.ts`, and not the page?
> `onSubmitAsync` is a form-level validator, and validators must live in the shared options so `withForm` sections get matching types.

## Where to take it next

- **Async initial values:** load them with TanStack Query, then pass them into `defaultValues`. Show a loading state first.[^4]
- **shadcn/ui:** wrap `Input` / `Checkbox` as field components. Note that `onCheckedChange` replaces `onChange`. Guide: https://ui.shadcn.com/docs/forms/tanstack-form[^5]
- **Multi-step:** `form.FormGroup` (not digested yet).
- **SSR:** `@tanstack/react-form-start`, `-nextjs` or `-remix` (not digested yet).

## Related

[[TanStack Form Composition]] · [[TanStack Form Validation]] · [[TanStack Form Listeners and Linked Fields]] · [[_TanStack Form|TanStack Form]]

[^1]: [[src 2026-11-29 tanstack form docs]]: form-composition ("Tree-shaking" and "Putting it all together")
[^2]: [[src 2026-11-29 tanstack form docs]]: validation, submission-handling
[^3]: [[src 2026-11-29 tanstack form docs]]: reactivity
[^4]: [[src 2026-11-29 tanstack form docs]]: async-initial-values
[^5]: [[src 2026-11-29 tanstack form docs]]: ui-libraries

> [!lesson-nav] TanStack Form · 8 of 11
> [[TanStack Form Composition|← Previous]] · [[_TanStack Form|Topic map]] · [[TanStack Form Scenario - Standardize Forms Across an App|Next → Scenario - Standardize Forms Across an App]]
