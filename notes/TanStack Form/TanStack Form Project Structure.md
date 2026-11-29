---
type: howto
status: draft
sources: ["[[src 2026-11-29 tanstack form docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
aliases: [TanStack Form folder structure, TanStack Form example]
tags: [react, forms, tanstack, architecture, example]
---

# TanStack Form Project Structure

A real folder layout and one complete signup form that uses everything: app hook → bound inputs → shared options → `withForm` section → `withFieldGroup` → async and server validation. Map: [[TanStack Form]]

> [!ai] Built by AI, then type-checked and run
> The docs sketch this layout (`src/hooks/form-context.ts`, `src/hooks/form.ts`, `src/components/…`, `src/features/people/{shared-form, nested-form, page}`).[^1]
> I composed the full example from the documented APIs. Then, **on 2026-11-29, with `@tanstack/react-form` 1.33.6, zod 4.6.7, React 19.3 and TypeScript 7.0**, it passed `tsc --strict` and a jsdom click-through test:
> 1. An empty submit showed every schema error.
> 2. Changing the country reset the province.
> 3. Changing the password re-flagged confirm.
> 4. The debounced async email check ran.
> 5. Server errors landed on the right fields.
>
> Not tested: SSR, real network calls, styling.

## Layout

```
src/
├─ hooks/
│  ├─ form-context.ts      # createFormHookContexts()  — own file, avoids circular imports
│  └─ form.ts              # createFormHook() → useAppForm, withForm, withFieldGroup  (app-wide, once)
├─ components/form/        # your design system's inputs, bound via useFieldContext
│  ├─ text-field.tsx
│  ├─ number-field.tsx
│  ├─ select-field.tsx
│  ├─ field-errors.tsx
│  └─ submit-button.tsx    # a *form* component (useFormContext)
└─ features/signup/        # one folder per feature
   ├─ signup-options.ts    # schema + formOptions (values + validators) — the shared contract
   ├─ location-section.tsx # withForm: a slice of this form in its own file
   ├─ password-fields.tsx  # withFieldGroup: reusable in any form with {password, confirm_password}
   ├─ api.ts               # server calls (swap for fetch / server fn / TanStack Query)
   └─ signup-page.tsx      # useAppForm + onSubmit + layout
```

**How the data flows:**
1. `form-context` feeds the inputs and `form.ts`.
2. `form.ts` gives you `useAppForm` and `withForm`.
3. `signup-options` gives the page and its sections the same types.
4. The page calls `useAppForm({...signupFormOpts, onSubmit})`, passes `form` down to each section, and renders `<f.TextField/>` through `AppField`.

**Where things go:**
- **App-wide:** `hooks/` and `components/form/`. Write them once.
- **Per feature:** `features/x/`. Each feature has options, sections and a page.
- **The type rule:** anything that changes the form's *types* (values, form-level validators, `validationLogic`) goes in `formOptions`. Only `onSubmit` stays in the page. See the gotcha in [[TanStack Form Composition]].

## The code

### `src/hooks/form-context.ts`

```ts
import { createFormHookContexts } from '@tanstack/react-form'

// Separate file on purpose: field components import from here,
// and form.ts imports the field components. No circular import.
export const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts()
```

### `src/components/form/text-field.tsx`

```tsx
import { useSelector } from '@tanstack/react-form'
import { useFieldContext } from '../../hooks/form-context'
import { FieldErrors } from './field-errors'

export function TextField({ label, type = 'text' }: { label: string; type?: 'text' | 'email' | 'password' }) {
  const field = useFieldContext<string>()
  const value = useSelector(field.store, (s) => s.value)
  const isValidating = useSelector(field.store, (s) => s.meta.isValidating)
  return (
    <label>
      <span>{label}</span>
      <input
        name={field.name}
        type={type}
        value={value}
        onChange={(e) => field.handleChange(e.target.value)}
        onBlur={field.handleBlur}
      />
      {isValidating && <small>checking…</small>}
      <FieldErrors />
    </label>
  )
}
```

### `src/components/form/number-field.tsx`

```tsx
import { useSelector } from '@tanstack/react-form'
import { useFieldContext } from '../../hooks/form-context'
import { FieldErrors } from './field-errors'

export function NumberField({ label }: { label: string }) {
  const field = useFieldContext<number>()
  const value = useSelector(field.store, (s) => s.value)
  return (
    <label>
      <span>{label}</span>
      <input
        name={field.name}
        type="number"
        value={value}
        onChange={(e) => field.handleChange(e.target.valueAsNumber)}
        onBlur={field.handleBlur}
      />
      <FieldErrors />
    </label>
  )
}
```

### `src/components/form/select-field.tsx`

```tsx
import { useSelector } from '@tanstack/react-form'
import { useFieldContext } from '../../hooks/form-context'
import { FieldErrors } from './field-errors'

type Option = { value: string; label: string }

export function SelectField({ label, options }: { label: string; options: Option[] }) {
  const field = useFieldContext<string>()
  const value = useSelector(field.store, (s) => s.value)
  return (
    <label>
      <span>{label}</span>
      <select
        name={field.name}
        value={value}
        onChange={(e) => field.handleChange(e.target.value)}
        onBlur={field.handleBlur}
      >
        <option value="">Choose…</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <FieldErrors />
    </label>
  )
}
```

### `src/components/form/field-errors.tsx`

```tsx
import { useSelector } from '@tanstack/react-form'
import { useFieldContext } from '../../hooks/form-context'

// Errors can be strings (functions) or Standard Schema issues ({ message }).
function toMessage(err: unknown): string {
  if (typeof err === 'string') return err
  if (err && typeof err === 'object' && 'message' in err) return String(err.message)
  return ''
}

export function FieldErrors() {
  const field = useFieldContext<unknown>()
  const errors = useSelector(field.store, (s) => s.meta.errors)
  const isTouched = useSelector(field.store, (s) => s.meta.isTouched)
  if (!isTouched || errors.length === 0) return null
  return <em role="alert">{errors.map(toMessage).filter(Boolean).join(', ')}</em>
}
```

### `src/components/form/submit-button.tsx`

```tsx
import { useFormContext } from '../../hooks/form-context'

export function SubmitButton({ label }: { label: string }) {
  const form = useFormContext()
  return (
    <form.Subscribe selector={(s) => [s.canSubmit, s.isSubmitting] as const}>
      {([canSubmit, isSubmitting]) => (
        // aria-disabled instead of disabled: docs note disabled buttons aren't accessible
        <button type="submit" aria-disabled={!canSubmit || isSubmitting}>
          {isSubmitting ? 'Saving…' : label}
        </button>
      )}
    </form.Subscribe>
  )
}
```

### `src/hooks/form.ts`

```ts
import { createFormHook } from '@tanstack/react-form'
import { fieldContext, formContext } from './form-context'
import { TextField } from '../components/form/text-field'
import { NumberField } from '../components/form/number-field'
import { SelectField } from '../components/form/select-field'
import { SubmitButton } from '../components/form/submit-button'

// Defined once, used by every form in the app.
export const { useAppForm, withForm, withFieldGroup } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { TextField, NumberField, SelectField },
  formComponents: { SubmitButton },
})
```

### `src/features/signup/signup-options.ts`

```ts
import { formOptions, revalidateLogic } from '@tanstack/react-form'
import { z } from 'zod'
import { createAccount } from './api'

// One schema = types + validation.
export const signupSchema = z.object({
  name: z.string().min(2, 'At least 2 characters'),
  email: z.email('Not a valid email'),
  age: z.number().min(13, 'You must be 13 or older'),
  country: z.string().min(1, 'Pick a country'),
  province: z.string().min(1, 'Pick a province'),
  account: z.object({
    password: z.string().min(8, 'At least 8 characters'),
    confirm_password: z.string(),
  }),
})

export type SignupValues = z.input<typeof signupSchema>

const defaultValues: SignupValues = {
  name: '',
  email: '',
  age: 0,
  country: '',
  province: '',
  account: { password: '', confirm_password: '' },
}

// Everything that shapes the form's TYPES lives here (values + form validators),
// so withForm sections and useAppForm agree. Put onSubmit in the page.
export const signupFormOpts = formOptions({
  defaultValues,
  validationLogic: revalidateLogic(), // validate on submit, then on every change
  validators: {
    onDynamic: signupSchema, // whole-form schema; errors land on each field
    onSubmitAsync: async ({ value }) => {
      const res = await createAccount({
        name: value.name,
        email: value.email,
        age: value.age,
        country: value.country,
        province: value.province,
        password: value.account.password,
      })
      return res.ok ? undefined : { form: 'Could not create account', fields: res.fieldErrors }
    },
  },
})
```

### `src/features/signup/location-section.tsx`

```tsx
import { withForm } from '../../hooks/form'
import { signupFormOpts } from './signup-options'

const COUNTRIES = [
  { value: 'ca', label: 'Canada' },
  { value: 'de', label: 'Germany' },
]
const PROVINCES: Record<string, { value: string; label: string }[]> = {
  ca: [{ value: 'on', label: 'Ontario' }, { value: 'qc', label: 'Quebec' }],
  de: [{ value: 'by', label: 'Bavaria' }, { value: 'be', label: 'Berlin' }],
}

// A slice of the big form in its own file. Typed from signupFormOpts, no generics.
export const LocationSection = withForm({
  ...signupFormOpts,
  render: function Render({ form }) {
    return (
      <fieldset>
        <legend>Location</legend>
        <form.AppField
          name="country"
          listeners={{
            // side effect: changing country invalidates province
            onChange: () => form.setFieldValue('province', ''),
          }}
        >
          {(field) => <field.SelectField label="Country" options={COUNTRIES} />}
        </form.AppField>

        {/* Re-render only this part when country changes */}
        <form.Subscribe selector={(s) => s.values.country}>
          {(country) => (
            <form.AppField name="province">
              {(field) => <field.SelectField label="Province" options={PROVINCES[country] ?? []} />}
            </form.AppField>
          )}
        </form.Subscribe>
      </fieldset>
    )
  },
})
```

### `src/features/signup/password-fields.tsx`

```tsx
import { withFieldGroup } from '../../hooks/form'

// Reusable in ANY form that has { password, confirm_password } somewhere.
export const PasswordFields = withFieldGroup({
  defaultValues: { password: '', confirm_password: '' },
  render: function Render({ group }) {
    return (
      <fieldset>
        <legend>Password</legend>
        <group.AppField name="password">
          {(field) => <field.TextField label="Password" type="password" />}
        </group.AppField>
        <group.AppField
          name="confirm_password"
          validators={{
            onChangeListenTo: ['password'], // re-run when password changes
            onChange: ({ value }) =>
              value !== group.getFieldValue('password') ? 'Passwords do not match' : undefined,
          }}
        >
          {(field) => <field.TextField label="Confirm password" type="password" />}
        </group.AppField>
      </fieldset>
    )
  },
})
```

### `src/features/signup/api.ts`

```ts
// Fake API. Replace with fetch / server function / TanStack Query mutation.
export async function isEmailTaken(email: string): Promise<boolean> {
  await new Promise((r) => setTimeout(r, 300))
  return email.endsWith('@taken.com')
}

export type SignupPayload = {
  name: string
  email: string
  age: number
  country: string
  province: string
  password: string
}

export async function createAccount(data: SignupPayload): Promise<{ ok: true } | { ok: false; fieldErrors: Record<string, string> }> {
  await new Promise((r) => setTimeout(r, 500))
  if (data.name.toLowerCase() === 'admin') return { ok: false, fieldErrors: { name: 'Reserved name' } }
  return { ok: true }
}
```

### `src/features/signup/signup-page.tsx`

```tsx
import { useAppForm } from '../../hooks/form'
import { signupFormOpts } from './signup-options'
import { LocationSection } from './location-section'
import { PasswordFields } from './password-fields'
import { isEmailTaken } from './api'

export function SignupPage() {
  const form = useAppForm({
    ...signupFormOpts,
    onSubmit: async ({ value }) => {
      // Only runs once every validator (incl. onSubmitAsync) passed.
      console.log('created', value.email)
      form.reset()
    },
  })

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        e.stopPropagation()
        void form.handleSubmit()
      }}
    >
      <form.AppField name="name">{(f) => <f.TextField label="Name" />}</form.AppField>

      <form.AppField
        name="email"
        asyncDebounceMs={500}
        validators={{
          onChangeAsync: async ({ value }) =>
            (await isEmailTaken(value)) ? 'Email already registered' : undefined,
        }}
      >
        {(f) => <f.TextField label="Email" type="email" />}
      </form.AppField>

      <form.AppField name="age">{(f) => <f.NumberField label="Age" />}</form.AppField>

      <LocationSection form={form} />
      <PasswordFields form={form} fields="account" />

      <form.Subscribe selector={(s) => s.errorMap.onSubmit}>
        {(err) => (typeof err === 'string' ? <p role="alert">{err}</p> : null)}
      </form.Subscribe>

      <form.AppForm>
        <form.SubmitButton label="Create account" />
      </form.AppForm>
    </form>
  )
}
```

## Where to take it next

- Async initial values: load them with TanStack Query, then pass them into `defaultValues`. The docs show a loading state first, then the form.[^2]
- shadcn/ui: wrap `Input` / `Checkbox` as field components. Note that `onCheckedChange` replaces `onChange` there. shadcn has its own guide: https://ui.shadcn.com/docs/forms/tanstack-form[^3]
- Multi-step forms: use `form.FormGroup` (the form-groups guide, not digested yet).
- SSR: use `@tanstack/react-form-start`, `-nextjs` or `-remix` (the ssr guide, not digested yet).

[^1]: [[src 2026-11-29 tanstack form docs]]: form-composition ("Tree-shaking" and "Putting it all together" sections)
[^2]: [[src 2026-11-29 tanstack form docs]]: async-initial-values
[^3]: [[src 2026-11-29 tanstack form docs]]: ui-libraries
