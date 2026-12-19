---
type: scenario
status: draft
sources: ["[[src 2026-11-29 tanstack form docs]]"]
topics: ["[[_TanStack Form|TanStack Form]]"]
uses: ["[[_Zod|Zod]]"]
level: mid
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [standardize forms, 20 forms scenario]
tags: [scenario, tanstack, forms]
---

# TanStack Form Scenario - Standardize Forms Across an App

> [!abstract] In one breath
> An app has 20 hand-built forms that all drift apart. You standardize them with **one app-wide form hook** (`createFormHook`), shared input components and one schema per feature, then migrate form by form.
> It trains: composition, shared `formOptions`, schema validation, and planning a rollout.

## The situation

> [!quote] The ask
> "Our app has about 20 forms: signup, profile, settings, checkout… Each was hand-built with `useState`. Inputs are copy-pasted, validation is inconsistent, and changing the error style means editing 20 files.
> You're asked to standardize forms across the app. How would you approach it?"

- **What exists today:** React + TypeScript. Every form owns its `useState`s, its own error object, and its own copy of the `<label><input/>{error}</label>` markup.
- **What "done" means:**
  - a new form is mostly field declarations (no input markup);
  - one change to `TextField` restyles every form;
  - the same field (e.g. email) gets the same rule everywhere.
- **Constraints:** the app must keep shipping, so the migration has to go form by form, not as a big-bang rewrite.

## Questions to ask first

| Question | Why it matters | We assume |
|---|---|---|
| Is a form library already in the codebase? | Adding a second one is worse than picking one | No: everything is `useState` |
| Who owns the input components? | Decides where `TextField` lives, and who can change it | A shared `components/form/` folder; later maybe a design-system team |
| Do forms need server-side errors (e.g. "name taken")? | You need a way to put server errors on fields | Yes, at least profile and signup |
| Is TypeScript strict? | Typos in field names should be compile errors | Yes |

## The options

```mermaid
flowchart TD
  P["20 drifting useState forms"] --> A["A · shared Input component,<br/>keep useState"]
  P --> B["B · React Hook Form"]
  P --> C["C · Formik"]
  P --> D["D · in-house form abstraction"]
  P --> E["E · TanStack Form + createFormHook"]
  E --> W["✓ chosen"]
```
*Five honest ways to standardize. Only E is this topic; the table says why it wins **here**.*

| Option | How it works (1 line) | Good at | Breaks when | Verdict |
|---|---|---|---|---|
| **A · Shared `<Input>` + useState** | Extract one input component, keep local state | Zero dependencies, tiny first step | State, validation and errors stay hand-rolled in 20 places, so they keep drifting | ✗ fixes markup only |
| **B · React Hook Form** | Mature, popular form library | Large ecosystem and community, schema resolvers | — a strong option; see the `[!ai]` note below | ✗ close second |
| **C · Formik** | Older, widely known form library | Familiar to many developers | — see the `[!ai]` note below | ✗ |
| **D · In-house abstraction** | Write our own `useForm` | Fits our exact needs | We now own and maintain a form library forever | ✗ |
| **E · TanStack Form + `createFormHook`** | One app hook with our inputs pre-bound | Typed field names with no generics, standard-schema validation, inputs bound once | Verbose if used raw, so it needs the composition setup | ✓ |

**Why E:**
- The real pain is *copy-pasted inputs and drifting rules*. `createFormHook` is built for exactly that: you wrap the library once in your own design system, with pre-bound components.[^1]
- Field names are type-checked against `defaultValues` without generics, so a typo in `name` is a compile error.[^1]
- Any Standard Schema library (Zod included) plugs straight into `validators`. That gives us one schema per feature, so the rules stop drifting.[^2]

> [!ai] About the other libraries
> The vault has no source on React Hook Form or Formik, so their rows are kept general on purpose.
> React Hook Form is a strong, popular choice. In an interview, saying it would *also* solve this is a good sign of judgement. TanStack's own comparison table admits it "is still not completely accurate", so don't quote it as proof.[^3]
> The deciding factor here is TanStack's composition API: the app-wide hook with pre-bound inputs.

## Thinking it through

1. **We notice** the same input markup exists 20 times, **which means** styling changes are O(forms), **so we** need inputs that are written once and *bound* to any form.
2. **We notice** every form tracks its own errors, **which means** error display drifts too, **so** inputs read their errors from the form (via context), not from props.
3. **If we** put the shared contexts inside `form.ts`, **then** `TextField` imports `form.ts` and `form.ts` imports `TextField`: **a circular import**. **So** contexts get their own file.[^1]
4. **We notice** "email" is validated differently in signup and profile, **which means** rules must live in data, not in JSX. **So:** one Zod schema per feature, inside that feature's `formOptions`.
5. **If** a page adds form-level validators that a `withForm` section doesn't know about, **the types stop matching**, **so** values *and* validators live in the shared `formOptions`. Only `onSubmit` stays on the page.[^1]
6. **We can't stop shipping**, **so** we migrate one form at a time behind the same UI. The first one is the template for the other 19.

## The plan

```mermaid
flowchart TB
  S1["1 · contexts file"] --> S2["2 · field components"] --> S3["3 · createFormHook<br/>(app hook)"]
  S3 --> S4["4 · schema + formOptions<br/>per feature"] --> S5["5 · migrate one form"] --> S6["6 · roll out 19 more"]
```
*Infrastructure first (steps 1–3, done once), then a per-feature contract, then one proven migration that the rest copy.*

**Where the code goes:**

```text
src/
├─ hooks/
│  ├─ form-context.ts        # createFormHookContexts(): its own file, imported by inputs AND form.ts
│  └─ form.ts                # createFormHook(): useAppForm, withForm, withFieldGroup (once per app)
├─ components/form/          # the ONLY place input markup lives
│  ├─ text-field.tsx
│  ├─ field-errors.tsx
│  └─ submit-button.tsx
└─ features/
   └─ profile/               # one folder per feature
      ├─ profile-options.ts  # Zod schema + formOptions: the feature's contract
      ├─ api.ts              # server calls
      └─ profile-page.tsx    # useAppForm + onSubmit + field list
```

| File | Its job | Why it lives there |
|---|---|---|
| `hooks/form-context.ts` | Creates `fieldContext`, `formContext` and their hooks | Inputs and `form.ts` both import it, so a separate file avoids the circle |
| `hooks/form.ts` | Builds the app hook once | App-wide infrastructure, not owned by any feature |
| `components/form/*` | Inputs bound through `useFieldContext` | One edit restyles all 20 forms |
| `features/profile/profile-options.ts` | Schema, defaults, validators | Shared by the page and any `withForm` sections, so the types agree |
| `features/profile/api.ts` | `saveProfile()` | The server boundary, easy to mock |
| `features/profile/profile-page.tsx` | Renders fields, handles success | Only what's specific to this screen |

## Build it, step by step

### Step 1: the contexts · `src/hooks/form-context.ts`

**Why this step:** inputs need a way to ask "which field am I?" without props, and it must be the **same** context the app hook uses.[^1]

**Pattern**
```ts
// one shared pair of contexts for the whole app
export const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts()
```

**Here:** exactly that, alone in its file. It's shown in full in [[TanStack Form Project Structure]].

**Check:** nothing else lives in this file. If `form.ts` ever exports contexts, step 3's import circle comes back.

### Step 2: field components · `src/components/form/text-field.tsx`

**Why this step:** this is where the 20 copies of input markup collapse into one.

**Pattern**
```tsx
function SomeField({ label }: { label: string }) {
  const field = useFieldContext<string>()                        // the field we're rendered under
  const errors = useSelector(field.store, (s) => s.meta.errors) // subscribe, or errors go stale
  return <input value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} />
}
```

**Here** (trimmed; the full file is in [[TanStack Form Project Structure]])
```tsx
export function TextField({ label, type = 'text' }: { label: string; type?: 'text' | 'email' | 'password' }) {
  const field = useFieldContext<string>()                  // typed as a string field
  const value = useSelector(field.store, (s) => s.value)   // live value from the form store
  return (
    <label>
      <span>{label}</span>
      <input name={field.name} type={type} value={value}
        onChange={(e) => field.handleChange(e.target.value)} // push the value into the form
        onBlur={field.handleBlur} />                        // needed for blur validation and isTouched
      <FieldErrors />                                       {/* one error style for the whole app */}
    </label>
  )
}
```

**Check:** changing `<FieldErrors />` changes the errors of every migrated form.

### Step 3: the app hook · `src/hooks/form.ts`

**Why this step:** it binds the inputs to the form once. After this, every form gets `form.AppField` plus `<f.TextField/>`.[^1]

**Pattern**
```ts
export const { useAppForm, withForm, withFieldGroup } = createFormHook({
  fieldContext, formContext,                 // from step 1: must be the same objects
  fieldComponents: { /* per-field inputs */ },
  formComponents: { /* whole-form UI, e.g. a submit button */ },
})
```

**Here**
```ts
export const { useAppForm, withForm, withFieldGroup } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { TextField, NumberField, SelectField }, // used as <f.TextField/>
  formComponents: { SubmitButton },                        // used as <form.SubmitButton/>
})
```

**Check:** `useAppForm` accepts everything `useForm` does, so nothing is lost.[^4]

### Step 4: one contract per feature · `src/features/profile/profile-options.ts`

**Why this step:** rules move out of JSX into data, and the same schema drives both the types and the validation.

**Pattern**
```ts
export const featureFormOpts = formOptions({
  defaultValues,                       // types are inferred from this: no generics
  validationLogic: revalidateLogic(),  // validate on submit first, then on every change
  validators: { onDynamic: schema },   // whole-form schema; errors land on each field
})
```

**Here**
```ts
export const profileSchema = z.object({
  displayName: z.string().min(2, 'At least 2 characters'),
  email: z.email('Not a valid email'),               // same email rule as signup now
  bio: z.string().max(160, 'Keep it under 160 characters'),
})

export const profileFormOpts = formOptions({
  defaultValues: { displayName: '', email: '', bio: '' } satisfies ProfileValues,
  validationLogic: revalidateLogic(),
  validators: {
    onDynamic: profileSchema,
    onSubmitAsync: async ({ value }) => {             // server-only rules (e.g. a taken name)
      const res = await saveProfile(value)
      return res.ok ? undefined : { fields: res.fieldErrors } // errors land on the named fields
    },
  },
})
```
**Zod** describes the shape of data and checks it. Here, `z.object` lists the fields and `.min` / `.max` / `z.email` are the rules. More in [[Zod Basics]] and [[Zod Objects and Arrays]].[^2][^5]

**Check:** `revalidateLogic()` defaults to `mode: 'submit'` and `modeAfterSubmission: 'change'`, so the form stays quiet until the first submit.[^6]

### Step 5: migrate one form · `src/features/profile/profile-page.tsx`

**Why this step:** one real before/after proves the pattern and becomes the template for the other 19.

```mermaid
sequenceDiagram
  participant U as User
  participant F as ProfilePage (useAppForm)
  participant Z as profileSchema (onDynamic)
  participant S as saveProfile (onSubmitAsync)
  U->>F: clicks Save
  F->>Z: validate all fields
  alt schema errors
    Z-->>F: errors on displayName / email / bio
  else schema passes
    F->>S: send values
    alt server rejects
      S-->>F: fields.displayName = "This name is taken"
    else server accepts
      S-->>F: ok
      F->>F: onSubmit() runs
    end
  end
```
*Client rules run first. The server only sees data that passed the schema, and its errors come back onto the same fields.*[^6][^7]

**Before** (one of the 20)
```tsx
const [displayName, setDisplayName] = useState('')        // one useState per field…
const [errors, setErrors] = useState<Record<string, string>>({}) // …plus hand-rolled errors
if (!email.includes('@')) next.email = 'Bad email'        // a weaker rule than signup's
<input value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
{errors.displayName && <em role="alert">{errors.displayName}</em>} {/* copy-pasted markup */}
```

**After**
```tsx
export function ProfilePage({ onSaved }: { onSaved?: () => void }) {
  const form = useAppForm({
    ...profileFormOpts,                 // values + validators from the contract
    onSubmit: () => onSaved?.(),        // only runs when everything passed
  })
  return (
    <form onSubmit={(e) => { e.preventDefault(); void form.handleSubmit() }}>
      <form.AppField name="displayName">{(f) => <f.TextField label="Display name" />}</form.AppField>
      <form.AppField name="email">{(f) => <f.TextField label="Email" type="email" />}</form.AppField>
      <form.AppField name="bio">{(f) => <f.TextField label="Bio" />}</form.AppField>
      <form.AppForm><form.SubmitButton label="Save" /></form.AppForm>
    </form>
  )
}
```

**Check:** a typo such as `name="displayNmae"` is now a compile error, and the page holds no input markup at all.

> [!example]- Full code: `src/features/profile/profile-page-before.tsx` (the old way, for contrast)
> ```tsx
> // BEFORE: one of the 20 hand-built forms. Everything is local and copy-pasted.
> import { useState } from 'react'
> import { saveProfile } from './api'
>
> export function ProfilePageBefore() {
>   const [displayName, setDisplayName] = useState('')        // one useState per field…
>   const [email, setEmail] = useState('')
>   const [bio, setBio] = useState('')
>   const [errors, setErrors] = useState<Record<string, string>>({}) // …plus hand-rolled error state
>   const [saving, setSaving] = useState(false)
>
>   async function onSubmit(e: React.FormEvent) {
>     e.preventDefault()
>     const next: Record<string, string> = {}
>     if (displayName.length < 2) next.displayName = 'Too short'   // rules differ from form to form
>     if (!email.includes('@')) next.email = 'Bad email'           // a weaker check than signup's
>     setErrors(next)
>     if (Object.keys(next).length) return
>     setSaving(true)
>     const res = await saveProfile({ displayName, email, bio })
>     if (!res.ok) setErrors(res.fieldErrors)
>     setSaving(false)
>   }
>
>   return (
>     <form onSubmit={onSubmit}>
>       {/* the same label/input/error markup, copy-pasted in 20 files */}
>       <label>
>         <span>Display name</span>
>         <input name="displayName" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
>         {errors.displayName && <em role="alert">{errors.displayName}</em>}
>       </label>
>       <label>
>         <span>Email</span>
>         <input name="email" value={email} onChange={(e) => setEmail(e.target.value)} />
>         {errors.email && <em role="alert">{errors.email}</em>}
>       </label>
>       <label>
>         <span>Bio</span>
>         <input name="bio" value={bio} onChange={(e) => setBio(e.target.value)} />
>       </label>
>       <button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
>     </form>
>   )
> }
> ```

> [!example]- Full code: `src/features/profile/profile-options.ts`
> ```ts
> import { formOptions, revalidateLogic } from '@tanstack/react-form'
> import { z } from 'zod'
> import { saveProfile } from './api'
>
> // The feature's contract: one schema = the types AND the rules.
> export const profileSchema = z.object({
>   displayName: z.string().min(2, 'At least 2 characters'),
>   email: z.email('Not a valid email'),              // same email rule as signup now
>   bio: z.string().max(160, 'Keep it under 160 characters'),
> })
>
> export type ProfileValues = z.input<typeof profileSchema>
>
> // Everything that shapes the form's types lives here (values, validators),
> // so any withForm section of this feature agrees with the page.
> export const profileFormOpts = formOptions({
>   defaultValues: { displayName: '', email: '', bio: '' } satisfies ProfileValues,
>   validationLogic: revalidateLogic(),               // quiet until first submit, then live
>   validators: {
>     onDynamic: profileSchema,                       // whole-form schema; errors land on each field
>     onSubmitAsync: async ({ value }) => {           // server rules, mapped back onto fields
>       const res = await saveProfile(value)
>       return res.ok ? undefined : { fields: res.fieldErrors }
>     },
>   },
> })
> ```

> [!example]- Full code: `src/features/profile/api.ts`
> ```ts
> // Fake API for the profile feature. Swap for fetch / a server function.
> export type ProfilePayload = { displayName: string; email: string; bio: string }
>
> export async function saveProfile(data: ProfilePayload): Promise<{ ok: true } | { ok: false; fieldErrors: Record<string, string> }> {
>   await new Promise((r) => setTimeout(r, 200))
>   // The server owns some rules the client can't know, e.g. uniqueness.
>   if (data.displayName.toLowerCase() === 'admin') return { ok: false, fieldErrors: { displayName: 'This name is taken' } }
>   return { ok: true }
> }
> ```

### Step 6: roll out the other 19

**Why this step:** the infrastructure only pays off once the old forms are gone.

1. **Order by pain:** migrate the most-edited forms first (signup, checkout), then the rest as they're touched.
2. **Same recipe per form:** add `x-options.ts` (schema + `formOptions`), rewrite the page with `useAppForm`, then delete the old local state.
3. **Missing input type?** Add it to `components/form/` and register it in `form.ts` once. Never inline markup in a page.
4. **Big forms** (checkout): split them into `withForm` sections that spread the same `formOptions`.[^1]
5. **Done when** no file outside `components/form/` renders an `<input>` for a form field.

> [!ai] Verified (2026-11-29)
> With `@tanstack/react-form` 1.33.6, zod 4.6.7, React 19.3 and TypeScript 7.0:
> - Every file in this note (profile options, page, before-page, api, and the `extendForm` follow-up) passed `tsc --strict`, alongside the tested files from [[TanStack Form Project Structure]].
> - Running the profile page in jsdom:
>   1. An empty Save showed "At least 2 characters" and "Not a valid email".
>   2. The name "admin" came back from the server as "This name is taken" on that field, and `onSaved` did not run.
>   3. A valid submit ran `onSaved` once.
> - The `withForm` mismatch under Bad practices was confirmed: it fails type-checking.

## Bad practices

| ✗ Don't | Why it hurts | ✓ Do instead |
|---|---|---|
| Call `createFormHook` inside each feature | 20 app hooks means 20 sets of inputs, which is the drift you were fixing | Call it **once**, in `src/hooks/form.ts` |
| Export the contexts from `form.ts` | `text-field.tsx` ↔ `form.ts` import each other (a circle), and the contexts must be the same objects everywhere[^1] | Put them in `src/hooks/form-context.ts` alone |
| Put the schema inside the page component | Sections and tests can't share it, and rules drift again | `features/x/x-options.ts`, next to the page |
| Put form-level validators only on the page | A `withForm` section spread from `formOptions` won't type-check against the page's form | Validators go in `formOptions`; the page keeps only `onSubmit` |
| Inline `<input>` in a page "just this once" | It breaks the one-place-to-restyle guarantee | Add a field component, then register it |
| Rewrite all 20 forms at once | A huge, risky PR that blocks shipping | One form at a time, most-edited first |

> [!warning]- The bad version, for contrast: validators on the page, not in the shared options
> ```tsx
> const opts = formOptions({ defaultValues: { displayName: '', email: '', bio: '' } }) // no validators here…
> const Section = withForm({ ...opts, render: function R({ form }) { /* … */ return null } })
> export function BadPage() {
>   const form = useAppForm({ ...opts, validators: { onSubmitAsync: async () => 'nope' } }) // …but here
>   return <Section form={form} /> // ✗ type error: the form's errorMap type ≠ what the section expects
> }
> ```

## Supporting tools used

| Tool | What it does here | Learn it |
|---|---|---|
| Zod | One schema per feature describes the fields and their rules; TanStack Form accepts it directly as a validator | [[_Zod\|Zod]] · [[Zod Basics]] · [[Zod Objects and Arrays]] |

## If they push further

> [!question]- "What if it's 200 forms, not 20?"
> The structure doesn't change: one hook, one input folder, one options file per feature.
> Two things to add: **lazy-load** rarely used field components inside `createFormHook` (wrap them in `lazy()`, with `<Suspense>` around the page), and **lint for inline inputs** so the rule holds.[^1]

> [!question]- "A design-system team owns the inputs. How do product teams add their own?"
> The platform ships the base hook, and teams call `.extendForm({ fieldComponents: { UserIdField } })`. A duplicate name (e.g. a second `TextField`) is a type error.
> The docs suggest keeping it to about 3–5 extensions, for TypeScript performance.[^1]
> ```tsx
> const appForm = createFormHook({ fieldContext, formContext, fieldComponents: { TextField }, formComponents: { SubmitButton } })
> export const { useAppForm: useAdminForm } = appForm.extendForm({ // same contexts, more inputs
>   fieldComponents: { UserIdField },
>   formComponents: {},
> })
> ```

> [!question]- "What would you test?"
> - The **schema**, as plain unit tests: valid and invalid objects.
> - **Each field component once**: renders its value, calls `handleChange`, shows errors.
> - **Per form, one flow:** empty submit shows errors, a server error lands on its field, a valid submit calls the API.
>
> The jsdom run in the Verified callout above is that third test.

> [!question]- "Doesn't context cause re-renders across the whole form?"
> No. The objects in context are stable instances. Reactivity comes from TanStack Store, and components subscribe with `useSelector` to just what they read.[^8]
> See [[TanStack Form Reactivity]].

## Say it in 30 seconds

> [!success] The answer, interview-ready
> The pain is duplicated inputs and drifting rules, so I'd centralize both.
> - **Library:** I'd use TanStack Form's `createFormHook` once to build an app-wide `useAppForm`, with our inputs pre-bound through a shared context that lives in its own file.
> - **Rules:** each feature gets one Zod schema inside its `formOptions`, and that drives both types and validation. Server errors map back onto fields with `onSubmitAsync`.
> - **Rollout:** migrate one form as the template, then go most-edited first.
>
> React Hook Form would also work. I pick TanStack for its composition API and its type inference without generics.

## Related

[[TanStack Form Composition]] · [[TanStack Form Project Structure]] · [[TanStack Form Validation]] · [[TanStack Form Reactivity]] · [[_TanStack Form|TanStack Form]] · [[_Zod|Zod]]

[^1]: [[src 2026-11-29 tanstack form docs]]: philosophy ("wrapping it into your own component system"), form-composition (contexts, pre-bound components, `withForm`, `extendForm` 3–5 limit, lazy components)
[^2]: [[src 2026-11-29 tanstack form docs]]: basic-concepts, validation (Standard Schema: Zod, Valibot, ArkType, Yup)
[^3]: [[src 2026-11-29 tanstack form docs]]: comparison ("still not completely accurate")
[^4]: [[src 2026-11-29 tanstack form docs]]: quick-start ("All properties from `useForm` can be used in `useAppForm`")
[^5]: [[_Zod|Zod]] topic (written alongside this note)
[^6]: [[src 2026-11-29 tanstack form docs]]: dynamic-validation (`revalidateLogic` defaults)
[^7]: [[src 2026-11-29 tanstack form docs]]: validation (`onSubmitAsync` returning `{ fields }`)
[^8]: [[src 2026-11-29 tanstack form docs]]: form-composition ("A note on performance")

> [!lesson-nav] TanStack Form · 9 of 11
> [[TanStack Form Project Structure|← Previous]] · [[_TanStack Form|Topic map]] · [[TanStack Form Capstone - Multi-Step Job Application|Next → Capstone - Multi-Step Job Application]]
