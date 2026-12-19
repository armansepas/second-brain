---
type: capstone
status: draft
sources: ["[[src 2026-11-29 tanstack form docs]]"]
topics: ["[[_TanStack Form|TanStack Form]]"]
uses: ["[[_Zod|Zod]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid]
aliases: [Job application capstone, TanStack Form multi-step form]
tags: [capstone, tanstack, forms]
---

# TanStack Form Capstone - Multi-Step Job Application

> [!abstract] What we're building
> A 4-step job application: about you → work experience → role → review and send. One form, four screens.
> It puts the whole topic together: the app-wide form hook, one file per step, step-by-step validation, a list of rows, a side-effect listener, an async check, and server errors mapped back onto fields.

## The project

- **Who it's for:** a small company's careers page. A candidate fills it in once, on a phone or a laptop.
- **What it does:** collects personal info, 1+ past jobs, the role they want, and sends it. "Next" only works when the current step is valid.
- **Stack:** React 19 + Vite, TanStack Form 1.33.6, Zod 4.6.7 (as of 2026-11).

| Feature | Concept it uses | Learn it in |
|---|---|---|
| Same inputs everywhere | `createFormHook`, `useAppForm` | [[TanStack Form Composition]] |
| One file per step | `withForm` + shared `formOptions` | [[TanStack Form Composition]] |
| "Next" validates only this step | `form.FormGroup` + `onDynamic` | *no lesson yet* (docs: form-groups)[^1] |
| "Already applied?" while typing | `onChangeAsync` + `asyncDebounceMs` | [[TanStack Form Validation]] |
| Add / remove past jobs | `mode="array"`, `pushValue`, `removeValue` | [[TanStack Form Core Concepts]] |
| End date ≥ start date | Zod `.refine()` with `path` | [[Zod Refinements and Transforms]] |
| New role clears the stack | field `listeners` | [[TanStack Form Listeners and Linked Fields]] |
| Live summary, live submit button | `form.Subscribe` | [[TanStack Form Reactivity]] |
| Server errors on the right field | `onSubmitAsync` → `{ form, fields }` | [[TanStack Form Validation]] |
| The data's shape and rules | Zod objects, arrays, unions | [[Zod Objects and Arrays]] · [[Zod Error Messages]] |

## The finished shape

```mermaid
flowchart TD
  PAGE["apply-page.tsx<br/>useAppForm + step number"] --> S1["personal-step.tsx<br/>FormGroup 'personal'"]
  PAGE --> S2["work-step.tsx<br/>FormGroup 'work'"]
  PAGE --> S3["role-step.tsx<br/>FormGroup 'position'"]
  PAGE --> S4["review-step.tsx<br/>summary + send"]
  OPTS["apply-options.ts<br/>defaults, full schema, onSubmitAsync"] --> PAGE
  OPTS --> S1
  OPTS --> S2
  OPTS --> S3
  OPTS --> S4
  SCHEMA["apply-schema.ts<br/>step schemas + full schema"] --> OPTS
  SCHEMA --> S1
  SCHEMA --> S2
  SCHEMA --> S3
  OPTS --> API["api.ts<br/>hasApplied, submitApplication"]
  HOOK["hooks/form.ts<br/>useAppForm, withForm"] --> PAGE
  INPUTS["components/form/*<br/>TextField, SelectField, SubmitButton"] --> HOOK
```
*One form instance lives in the page. Each step is a separate file that receives it, and each step's group checks only its own slice of the data.*

```text
src/
├─ main.tsx                      # Vite entry: renders <ApplyPage />
├─ hooks/
│  ├─ form-context.ts            # createFormHookContexts(): shared by inputs and form.ts
│  └─ form.ts                    # createFormHook(): useAppForm, withForm (app-wide)
├─ components/form/              # design-system inputs, reusable by any form
│  ├─ text-field.tsx
│  ├─ select-field.tsx
│  ├─ field-errors.tsx
│  └─ submit-button.tsx
└─ features/apply/               # everything about this one feature
   ├─ apply-schema.ts            # Zod: one schema per step + the full application
   ├─ apply-options.ts           # formOptions: defaults, validation logic, server call
   ├─ api.ts                     # fake endpoints (swap for real fetch calls)
   ├─ apply-page.tsx             # the form instance, step number, jump-to-error
   └─ steps/
      ├─ personal-step.tsx       # 1 · About you
      ├─ work-step.tsx           # 2 · Work experience (array)
      ├─ role-step.tsx           # 3 · Role and availability (listener)
      └─ review-step.tsx         # 4 · Review and send
```

| File | Its job | Why it lives there |
|---|---|---|
| `hooks/form-context.ts` | creates the field and form contexts | its own file, so inputs and `form.ts` can both import it without a circular import |
| `hooks/form.ts` | builds `useAppForm` and `withForm` once | app-wide; every feature imports from here |
| `components/form/*` | inputs bound to a field (`useFieldContext`) | shared UI, nothing feature-specific |
| `features/apply/apply-schema.ts` | Zod schemas | plain data rules, no React, so a server could import the same file |
| `features/apply/apply-options.ts` | `formOptions` shared by page and steps | anything that shapes the form's *types* must be shared, or `withForm` won't type-check |
| `features/apply/api.ts` | network calls | keeps fetch details out of UI files |
| `features/apply/apply-page.tsx` | owns the form and the step number | the only place that knows about all four steps |
| `features/apply/steps/*.tsx` | one step each | small files you can read and review alone |

## The build, as a story

Each chapter goes: **we want → first idea → why it breaks → so instead → the file → now we have**.

### Chapter 1: One form, not four

- **We want:** four screens of questions that end in *one* application.
- **First idea:** four separate `useForm`s, one per screen, passing data along in React state.
- **Why it breaks:** the final submit has to merge four forms, "Back" needs that state lifted, and no single place validates the whole application. The docs call this out: one form per step "complicates the form submission and validation process".[^1]
- **So instead:** one form whose values have three nested groups (`personal`, `work`, `position`). The step number is plain UI state (`useState`), not form data.

```mermaid
flowchart LR
  APP["applicationSchema"] --> P["personal: personalSchema"]
  APP --> W["work: workSchema"]
  APP --> R["position: positionSchema"]
  W --> J["jobs: array of jobSchema"]
```
*Each step validates with its own small schema. The final submit validates the composed one, so nothing slips through if a step is bypassed.*[^1]

**Create `src/features/apply/apply-schema.ts`:** the rules for the data, with no React, so a server could reuse it.
```ts
export const personalSchema = z.object({
  name: z.string().min(2, 'At least 2 characters'),
  email: z.email('Not a valid email'),
  // optional field: an empty string is fine, anything else must be a URL
  portfolio: z.union([z.literal(''), z.url('Not a valid URL')]),
})

// the three step schemas, composed into the whole application
export const applicationSchema = z.object({
  personal: personalSchema,
  work: workSchema,
  position: positionSchema,
})

// The form holds the schema's INPUT type (TanStack Form doesn't apply transforms)
export type Application = z.input<typeof applicationSchema>
```

**Now we have:** one typed shape, `Application`, and four schemas to validate it in pieces or as a whole.

### Chapter 2: Reuse the app's form toolkit

- **We want:** the same labeled inputs, error messages and submit button as every other form in the app.
- **First idea:** write `<label><input value onChange onBlur />…</label>` in every step.
- **Why it breaks:** about 15 inputs means 15 copies. Change the error style once, and you edit 15 places.
- **So instead:** reuse the `createFormHook` setup from [[TanStack Form Project Structure]] with two small changes: `TextField` also accepts `url` and `date`, and `field-errors.tsx` exports `toMessage` so the job list can show its own error.

**`src/hooks/form.ts`:**
```ts
// Built once for the whole app. Every form gets <f.TextField />,
// <f.SelectField /> and <form.SubmitButton /> without repeating markup.
export const { useAppForm, withForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { TextField, SelectField }, // bound to ONE field (use inside AppField)
  formComponents: { SubmitButton },            // bound to the WHOLE form (use inside AppForm)
})
```

**Now we have:** `<f.TextField label="Email" type="email" />` anywhere, fully type-checked.[^5]

### Chapter 3: One options object for the page and every step

- **We want:** four step files and a page that all agree on the form's types.
- **First idea:** put the validators in the page's `useAppForm({...})`, and give each step only `defaultValues`.
- **Why it breaks:** `withForm` checks the form you pass in against the options it was given. Form-level validators that exist only in the page make `<PersonalStep form={form} />` fail to type-check (see the gotcha in [[TanStack Form Composition]]).
- **So instead:** everything that shapes the types (`defaultValues`, `validationLogic`, `validators`) goes in one `formOptions`. Only `onSubmit` and `onSubmitInvalid` stay in the page.

**Create `src/features/apply/apply-options.ts`** (the full file, including the server call, comes in Chapter 7):
```ts
export const applyFormOpts = formOptions({
  defaultValues,
  // before the first submit: validate on submit; after it: on every change
  validationLogic: revalidateLogic(),
  validators: {
    // final safety net: the full schema, in case a step was bypassed
    onDynamic: applicationSchema,
    onSubmitAsync: /* the server call, Chapter 7 */,
  },
})
```

**Now we have:** a contract every file spreads in with `...applyFormOpts`.[^6]

### Chapter 4: Step 1, and a "Next" that checks only this step

- **We want:** "Next" moves on only when *this* step is valid, and shows its errors.
- **First idea:** call `form.handleSubmit()` on Next, or check `form.state.isValid`.
- **Why it breaks:** a full submit validates all four steps, so it flags errors on screens the user hasn't seen. `isValid` only says yes or no and shows no messages.
- **So instead:** wrap the step in `form.FormGroup`, a sub-form with its own validators and its own submit.[^1]
  - `validators={{ onDynamic: personalSchema }}` checks only this slice. Group schemas use names *relative* to the group (`name`, not `personal.name`), which is why step schemas compose into the full one.[^1]
  - The Next button calls `group.handleSubmit()`, and `onGroupSubmit` runs only when the step is valid.[^1]
  - `onDynamic` on the group runs with the parent's `revalidateLogic()`: quiet until the first Next, then live on every change.[^1][^6]

**Pattern**
```tsx
<form.FormGroup
  name="step1"                              // a key in defaultValues
  validators={{ onDynamic: step1Schema }}   // this step's rules only
  onGroupSubmit={() => setStep(step + 1)}   // runs only when the group is valid
>
  {(group) => <button type="button" onClick={() => group.handleSubmit()}>Next</button>}
</form.FormGroup>
```

**In the job application** (`src/features/apply/steps/personal-step.tsx`, trimmed)
```tsx
<form.FormGroup
  name="personal"
  validators={{ onDynamic: personalSchema }} // only this step's schema
  onGroupSubmit={() => onNext()}              // runs only if the step is valid
>
  {(group) => (
    <fieldset>
      <form.AppField
        name="personal.email"
        asyncDebounceMs={500} // wait for a typing pause before calling the API
        validators={{
          onChangeAsync: async ({ value }) =>
            (await hasApplied(value)) ? 'You already applied with this email' : undefined,
        }}
      >
        {(f) => <f.TextField label="Email" type="email" />}
      </form.AppField>
      {/* validates ONLY this group, then calls onGroupSubmit */}
      <button type="button" onClick={() => void group.handleSubmit()}>Next</button>
    </fieldset>
  )}
</form.FormGroup>
```

```mermaid
sequenceDiagram
  actor U as Candidate
  participant G as FormGroup personal
  participant F as Field validators
  participant P as Parent form
  participant S as Page
  U->>G: clicks Next
  G->>G: marks the step's fields touched
  G->>F: runs each field's validators, incl. debounced email check
  G->>G: runs the group schema (personalSchema)
  G->>P: runs the parent's submit validators, filtered to this group
  alt step is valid
    G->>S: onGroupSubmit, so setStep(1)
  else errors
    G-->>U: errors appear under the fields, still on step 1
  end
```
*The third arrow into the parent form is the surprise that Chapter 7 deals with.*[^1]

**Now we have:** step 1 blocks on an empty name or a bad email, shows the messages, and warns "already applied" while you type.

### Chapter 5: Work experience, a list of rows

- **We want:** one or more past jobs. Each has company, title, start and end, plus "Add job" and "Remove job".
- **First idea:** three fixed job slots, or keep the list in `useState` next to the form.
- **Why it breaks:** fixed slots are too many for some people and too few for others. A list kept outside the form is never validated or submitted by it.
- **So instead:** an array field. `mode="array"` gives `pushValue` and `removeValue`, and each row's inputs are their own fields, addressed by index.[^3]

**Pattern**
```tsx
<form.Field name="people" mode="array">        {/* the list itself */}
  {(list) => list.state.value.map((_, i) => (
    <form.Field key={i} name={`people[${i}].name`}>{/* one row's input */}</form.Field>
  ))}
</form.Field>
```

**In the job application** (`src/features/apply/steps/work-step.tsx`, trimmed)
```tsx
<form.AppField name="work.jobs" mode="array">
  {(jobs) => (
    <>
      {jobs.state.value.map((_, i) => (
        <div key={i}>
          <form.AppField name={`work.jobs[${i}].end`}>
            {(f) => <f.TextField label="End" type="date" />}
          </form.AppField>
          <button type="button" onClick={() => jobs.removeValue(i)}>Remove job</button>
        </div>
      ))}
      <button type="button" onClick={() => jobs.pushValue({ ...emptyJob })}>Add job</button>
      {/* list-level error, e.g. "Add at least one job" */}
      {jobs.state.meta.errors.length > 0 && (
        <em role="alert">{jobs.state.meta.errors.map(toMessage).join(', ')}</em>
      )}
    </>
  )}
</form.AppField>
```

The "end ≥ start" rule needs **two** fields, so it can't live on either one. It goes on the job object, and `path` says which field shows the message (more in [[Zod Refinements and Transforms]]):
```ts
export const jobSchema = z
  .object({ company, title, start, end })        // each with its own "required" rule
  // cross-field rule: lives on the object, reported on the `end` field
  .refine((job) => !job.start || !job.end || job.end >= job.start, {
    error: 'End date must be on or after the start date',
    path: ['end'],
  })
```

**Now we have:** a list that grows and shrinks, a "≥ 1 job" rule, and a date error shown on the exact row and field.

### Chapter 6: Role picks the stack

- **We want:** the "Main stack" choices depend on the role (React or Vue for frontend, Go or Node.js for backend), and switching roles clears a stack that no longer fits.
- **First idea:** a `useEffect` that watches the role and clears the stack.
- **Why it breaks:** the effect runs *after* the render, so one render shows "backend + React". It's also easy to loop when effects write the state they read.
- **So instead:** a field **listener** for the side effect, plus `form.Subscribe` so only the stack select re-renders when the role changes.[^4][^7]

**In the job application** (`src/features/apply/steps/role-step.tsx`, trimmed)
```tsx
<form.AppField
  name="position.role"
  listeners={{
    // side effect: a new role makes the old stack meaningless
    onChange: () => form.setFieldValue('position.stack', ''),
  }}
>
  {(f) => <f.SelectField label="Role" options={ROLE_OPTIONS} />}
</form.AppField>

{/* re-render only this part when the role changes */}
<form.Subscribe selector={(s) => s.values.position.role}>
  {(role) => (
    <form.AppField name="position.stack">
      {(f) => <f.SelectField label="Main stack" options={role ? STACKS[role] : []} />}
    </form.AppField>
  )}
</form.Subscribe>
```

**Now we have:** picking "frontend → React" and then switching to "backend" leaves the stack empty, ready for Go or Node.js.

### Chapter 7: Review, send, and errors on hidden steps

- **We want:** a summary, one "Send" button, and server errors shown on the field they belong to.
- **First idea:** send inside `onSubmit` with a try/catch, and show a toast on failure.
- **Why it breaks:** a toast can't point to a field. If the server rejects the email, the user is on step 4 and the email is on step 1.
- **So instead, three parts:**
  1. The send happens in the form-level `onSubmitAsync`. It returns `{ form, fields }`, so the server's message lands on `personal.email`, and the form-level message lands in `errorMap.onSubmit`.[^2]
  2. `onSubmitInvalid` in the page finds the first field with an error and jumps to its step.
  3. The page shows the form-level message above every step.

> [!warning] The surprise, found by running it: "Next" was sending the application
> The first version sent the application on every **Next**, and a server error blocked step 1.
> **Why:** a group submit also runs the *parent form's* submit validators, filtered to the group's fields. We saw it in the click-through, then confirmed it in the 1.33.6 source: `FormGroupApi.validate` calls `this.form.validateAsync(cause, { filterFieldNames })`.
> **Fix:** only a real form submit sets `isSubmitting` (a group submit doesn't), so the server call checks it first.
> (Our reading of the library's behavior; the docs don't state it.)

**Finish `src/features/apply/apply-options.ts`:**
```ts
onSubmitAsync: async ({ value, formApi }) => {
  // A step's "Next" (FormGroup submit) ALSO runs this validator, filtered
  // to that step's fields. Only a real form submit sets isSubmitting,
  // so this guard keeps "Next" from sending the application.
  if (!formApi.state.isSubmitting) return undefined
  const res = await submitApplication(value)
  return res.ok ? undefined : { form: res.formError, fields: res.fieldErrors }
},
```

**Create `src/features/apply/apply-page.tsx`** (the jump-to-error part):
```tsx
const form = useAppForm({
  ...applyFormOpts,
  onSubmit: () => setSent(true), // only runs when every validator (incl. the server) passed
  onSubmitInvalid: ({ formApi }) => {
    // An error may sit on a step the user can't see. Jump to the first one.
    const firstBad = Object.entries(formApi.state.fieldMeta).find(
      ([, meta]) => (meta?.errors.length ?? 0) > 0,
    )
    if (firstBad) setStep(STEP_OF_GROUP[firstBad[0].split(/[.[]/)[0]] ?? 0)
  },
})
```

```mermaid
sequenceDiagram
  actor U as Candidate
  participant F as Form
  participant V as Validators
  participant API as submitApplication
  participant P as Page
  U->>F: Send application (step 4)
  F->>F: isSubmitting = true, all fields touched
  F->>V: field validators, then onDynamic applicationSchema
  V->>API: onSubmitAsync (guard passes)
  alt server rejects
    API-->>V: formError + fieldErrors for personal.email
    V-->>F: form error and field error set
    F->>P: onSubmitInvalid
    P->>P: setStep(0), the email's step
  else server accepts
    F->>P: onSubmit, so "Application sent"
  end
```
*The server is the source of truth. The live "already applied" check is only a hint while typing.*[^2]

One more trap: the whole thing sits in one `<form>`, so pressing **Enter** in a step-1 input would submit everything. The page only calls `form.handleSubmit()` on step 4:
```tsx
onSubmit={(e) => {
  e.preventDefault()
  // Enter inside step 1–3 must not send everything: only the last step submits
  if (step === 3) void form.handleSubmit()
}}
```

**Now we have:** the full flow. A rejected email sends you back to step 1 with "This email applied a minute ago" under the field and a banner on top. Fix it, click Next three times, and Send again.

## Verified

> [!ai] Verified (2026-11-29): type-checked and run
> **Versions:** `@tanstack/react-form` 1.33.6, `zod` 4.6.7, `react` 19.3.1, TypeScript 7.0.2 (`tsc --strict`, exit 0), jsdom 31.0.1, @testing-library/react 16.3.3.
> **The jsdom click-through passed all 12 checks:**
> 1. An empty "Next" on step 1 is blocked and shows "At least 2 characters" and "Not a valid email".
> 2. `me@applied.com` shows "You already applied with this email" after the debounce, and "Next" stays blocked.
> 3. A valid step 1 moves to step 2.
> 4. "Next" with zero jobs is blocked with "Add at least one job".
> 5. Adding 2 rows and then removing 1 leaves 1 row.
> 6. end < start shows "End date must be on or after the start date". After fixing it, the form moves to step 3.
> 7. Switching role from frontend (stack React) to backend resets the stack to empty.
> 8. Sending with `me@race.com` puts the server error on the email field and the form error in the banner, and jumps to step 1.
> 9. After fixing the email, Next → Next → Next → Send shows "Application sent".
>
> **Not verified:** a real browser or the Vite dev server, styling, keyboard and screen-reader use. `main.tsx` was only type-checked.
> **Found while verifying:** the group-submit behavior in Chapter 7. The first version failed check 3 until the `isSubmitting` guard was added.

## The code

All 15 files, exactly as verified.

> [!example]- `src/main.tsx`: Vite entry
> ```tsx
> import { StrictMode } from 'react'
> import { createRoot } from 'react-dom/client'
> import { ApplyPage } from './features/apply/apply-page'
>
> // Vite entry: mounts the application page into <div id="root"> in index.html
> createRoot(document.getElementById('root')!).render(
>   <StrictMode>
>     <ApplyPage />
>   </StrictMode>,
> )
> ```

> [!example]- `src/hooks/form-context.ts`: field and form contexts
> ```ts
> import { createFormHookContexts } from '@tanstack/react-form'
>
> // Own file on purpose: the input components import these hooks,
> // and hooks/form.ts imports the input components. Keeping the contexts
> // here avoids a circular import.
> export const { fieldContext, formContext, useFieldContext, useFormContext } =
>   createFormHookContexts()
> ```

> [!example]- `src/hooks/form.ts`: the app-wide form hook
> ```ts
> import { createFormHook } from '@tanstack/react-form'
> import { fieldContext, formContext } from './form-context'
> import { TextField } from '../components/form/text-field'
> import { SelectField } from '../components/form/select-field'
> import { SubmitButton } from '../components/form/submit-button'
>
> // Built once for the whole app. Every form gets <f.TextField />,
> // <f.SelectField /> and <form.SubmitButton /> without repeating markup.
> export const { useAppForm, withForm } = createFormHook({
>   fieldContext,
>   formContext,
>   fieldComponents: { TextField, SelectField }, // bound to ONE field (use inside AppField)
>   formComponents: { SubmitButton },            // bound to the WHOLE form (use inside AppForm)
> })
> ```

> [!example]- `src/components/form/text-field.tsx`: text, email, url and date input
> ```tsx
> import { useSelector } from '@tanstack/react-form'
> import { useFieldContext } from '../../hooks/form-context'
> import { FieldErrors } from './field-errors'
>
> type TextType = 'text' | 'email' | 'url' | 'date'
>
> export function TextField({ label, type = 'text' }: { label: string; type?: TextType }) {
>   const field = useFieldContext<string>()                                     // the field this input sits under
>   const value = useSelector(field.store, (s) => s.value)                      // live value
>   const isValidating = useSelector(field.store, (s) => s.meta.isValidating)   // true while an async check runs
>   return (
>     <label>
>       <span>{label}</span>
>       <input
>         name={field.name}
>         type={type}
>         value={value}
>         onChange={(e) => field.handleChange(e.target.value)} // push the value into the form
>         onBlur={field.handleBlur}                            // marks the field touched
>       />
>       {isValidating && <small>checking…</small>}
>       <FieldErrors />
>     </label>
>   )
> }
> ```

> [!example]- `src/components/form/select-field.tsx`: select input
> ```tsx
> import { useSelector } from '@tanstack/react-form'
> import { useFieldContext } from '../../hooks/form-context'
> import { FieldErrors } from './field-errors'
>
> type Option = { value: string; label: string }
>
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

> [!example]- `src/components/form/field-errors.tsx`: error text for a field
> ```tsx
> import { useSelector } from '@tanstack/react-form'
> import { useFieldContext } from '../../hooks/form-context'
>
> // Function validators return strings; Zod returns issue objects with .message.
> // This turns both into text.
> export function toMessage(err: unknown): string {
>   if (typeof err === 'string') return err
>   if (err && typeof err === 'object' && 'message' in err) return String(err.message)
>   return ''
> }
>
> export function FieldErrors() {
>   const field = useFieldContext<unknown>()
>   const errors = useSelector(field.store, (s) => s.meta.errors)       // live errors of this field
>   const isTouched = useSelector(field.store, (s) => s.meta.isTouched) // don't shout before the user acts
>   if (!isTouched || errors.length === 0) return null
>   return <em role="alert">{errors.map(toMessage).filter(Boolean).join(', ')}</em>
> }
> ```

> [!example]- `src/components/form/submit-button.tsx`: live submit button
> ```tsx
> import { useFormContext } from '../../hooks/form-context'
>
> export function SubmitButton({ label }: { label: string }) {
>   const form = useFormContext()
>   return (
>     // Subscribe re-renders only this button when these two values change
>     <form.Subscribe selector={(s) => [s.canSubmit, s.isSubmitting] as const}>
>       {([canSubmit, isSubmitting]) => (
>         // aria-disabled, not disabled: disabled buttons aren't accessible
>         <button type="submit" aria-disabled={!canSubmit || isSubmitting}>
>           {isSubmitting ? 'Sending…' : label}
>         </button>
>       )}
>     </form.Subscribe>
>   )
> }
> ```

> [!example]- `src/features/apply/apply-schema.ts`: Zod schemas
> ```ts
> import { z } from 'zod'
>
> // One schema per step. The steps validate with their own piece,
> // the final submit validates the whole thing (applicationSchema).
>
> export const personalSchema = z.object({
>   name: z.string().min(2, 'At least 2 characters'),
>   email: z.email('Not a valid email'),
>   // optional field: an empty string is fine, anything else must be a URL
>   portfolio: z.union([z.literal(''), z.url('Not a valid URL')]),
> })
>
> export const jobSchema = z
>   .object({
>     company: z.string().min(1, 'Company is required'),
>     title: z.string().min(1, 'Job title is required'),
>     start: z.string().min(1, 'Start date is required'), // "YYYY-MM-DD" from <input type="date">
>     end: z.string().min(1, 'End date is required'),
>   })
>   // cross-field rule: lives on the object, reported on the `end` field
>   .refine((job) => !job.start || !job.end || job.end >= job.start, {
>     error: 'End date must be on or after the start date',
>     path: ['end'],
>   })
>
> export const workSchema = z.object({
>   jobs: z.array(jobSchema).min(1, 'Add at least one job'),
> })
>
> export const ROLES = ['frontend', 'backend', 'fullstack'] as const
> export type Role = (typeof ROLES)[number]
>
> export const positionSchema = z.object({
>   // '' means "nothing picked yet"; the refine turns it into an error
>   role: z.enum(['', ...ROLES]).refine((r) => r !== '', { error: 'Pick a role' }),
>   stack: z.string().min(1, 'Pick your main stack'),
>   startDate: z.string().min(1, 'When can you start?'),
> })
>
> export const applicationSchema = z.object({
>   personal: personalSchema,
>   work: workSchema,
>   position: positionSchema,
> })
>
> // The form holds the schema's INPUT type (TanStack Form doesn't apply transforms)
> export type Application = z.input<typeof applicationSchema>
> export type Job = z.input<typeof jobSchema>
> ```

> [!example]- `src/features/apply/apply-options.ts`: shared formOptions + server call
> ```ts
> import { formOptions, revalidateLogic } from '@tanstack/react-form'
> import { applicationSchema, type Application, type Job } from './apply-schema'
> import { submitApplication } from './api'
>
> export const emptyJob: Job = { company: '', title: '', start: '', end: '' }
>
> const defaultValues: Application = {
>   personal: { name: '', email: '', portfolio: '' },
>   work: { jobs: [] },
>   position: { role: '', stack: '', startDate: '' },
> }
>
> // Everything that shapes the form's TYPES lives here, shared by the page
> // and every step (withForm). Only onSubmit / onSubmitInvalid stay in the page.
> export const applyFormOpts = formOptions({
>   defaultValues,
>   // before the first submit: validate on submit; after it: on every change
>   validationLogic: revalidateLogic(),
>   validators: {
>     // final safety net: the full schema, in case a step was bypassed
>     onDynamic: applicationSchema,
>     // the real send; server errors are mapped back onto fields
>     onSubmitAsync: async ({ value, formApi }) => {
>       // A step's "Next" (FormGroup submit) ALSO runs this validator, filtered
>       // to that step's fields. Only a real form submit sets isSubmitting,
>       // so this guard keeps "Next" from sending the application.
>       if (!formApi.state.isSubmitting) return undefined
>       const res = await submitApplication(value)
>       return res.ok ? undefined : { form: res.formError, fields: res.fieldErrors }
>     },
>   },
> })
> ```

> [!example]- `src/features/apply/api.ts`: fake endpoints
> ```ts
> import type { Application } from './apply-schema'
>
> const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
>
> // Fake endpoints. Swap for fetch / server functions in a real app.
>
> // Fast UX hint while typing. The server stays the source of truth.
> export async function hasApplied(email: string): Promise<boolean> {
>   await wait(300)
>   return email.endsWith('@applied.com')
> }
>
> type SubmitResult =
>   | { ok: true }
>   | { ok: false; formError: string; fieldErrors: Record<string, string> }
>
> export async function submitApplication(app: Application): Promise<SubmitResult> {
>   await wait(500)
>   // Simulates a race: the email passed the live check, but another tab applied first.
>   if (app.personal.email.endsWith('@race.com')) {
>     return {
>       ok: false,
>       formError: 'Application not sent. Please fix the highlighted step.',
>       fieldErrors: { 'personal.email': 'This email applied a minute ago' },
>     }
>   }
>   return { ok: true }
> }
> ```

> [!example]- `src/features/apply/apply-page.tsx`: the form, steps and jump-to-error
> ```tsx
> import { useState } from 'react'
> import { useAppForm } from '../../hooks/form'
> import { applyFormOpts } from './apply-options'
> import { PersonalStep } from './steps/personal-step'
> import { WorkStep } from './steps/work-step'
> import { RoleStep } from './steps/role-step'
> import { ReviewStep } from './steps/review-step'
>
> // Which step holds which part of the data. Used to jump back to errors.
> const STEP_OF_GROUP: Record<string, number> = { personal: 0, work: 1, position: 2 }
>
> export function ApplyPage() {
>   const [step, setStep] = useState(0) // the current step is UI state, not form data
>   const [sent, setSent] = useState(false)
>
>   const form = useAppForm({
>     ...applyFormOpts,
>     onSubmit: () => setSent(true), // only runs when every validator (incl. the server) passed
>     onSubmitInvalid: ({ formApi }) => {
>       // An error may sit on a step the user can't see. Jump to the first one.
>       const firstBad = Object.entries(formApi.state.fieldMeta).find(
>         ([, meta]) => (meta?.errors.length ?? 0) > 0,
>       )
>       if (firstBad) setStep(STEP_OF_GROUP[firstBad[0].split(/[.[]/)[0]] ?? 0)
>     },
>   })
>
>   if (sent) return <p role="status">Application sent. Good luck!</p>
>
>   const next = () => setStep((s) => s + 1)
>   const back = () => setStep((s) => s - 1)
>
>   return (
>     <form
>       onSubmit={(e) => {
>         e.preventDefault()
>         // Enter inside step 1–3 must not send everything: only the last step submits
>         if (step === 3) void form.handleSubmit()
>       }}
>     >
>       <p>Step {step + 1} of 4</p>
>
>       {/* form-level server error, visible on every step */}
>       <form.Subscribe selector={(s) => s.errorMap.onSubmit}>
>         {(err) => (typeof err === 'string' ? <p role="alert">{err}</p> : null)}
>       </form.Subscribe>
>
>       {step === 0 && <PersonalStep form={form} onNext={next} />}
>       {step === 1 && <WorkStep form={form} onNext={next} onBack={back} />}
>       {step === 2 && <RoleStep form={form} onNext={next} onBack={back} />}
>       {step === 3 && <ReviewStep form={form} onBack={back} />}
>     </form>
>   )
> }
> ```

> [!example]- `src/features/apply/steps/personal-step.tsx`: step 1
> ```tsx
> import { withForm } from '../../../hooks/form'
> import { applyFormOpts } from '../apply-options'
> import { personalSchema } from '../apply-schema'
> import { hasApplied } from '../api'
>
> // Step 1 as its own file. withForm gives us a typed `form` without generics.
> export const PersonalStep = withForm({
>   ...applyFormOpts,
>   props: { onNext: () => {} }, // default value; the page passes the real one
>   render: function Render({ form, onNext }) {
>     return (
>       // FormGroup = a sub-form for `personal`: own validation, own submit
>       <form.FormGroup
>         name="personal"
>         validators={{ onDynamic: personalSchema }} // only this step's schema
>         onGroupSubmit={() => onNext()}              // runs only if the step is valid
>       >
>         {(group) => (
>           <fieldset>
>             <legend>1 · About you</legend>
>             <form.AppField name="personal.name">
>               {(f) => <f.TextField label="Full name" />}
>             </form.AppField>
>             <form.AppField
>               name="personal.email"
>               asyncDebounceMs={500} // wait for a typing pause before calling the API
>               validators={{
>                 onChangeAsync: async ({ value }) =>
>                   (await hasApplied(value)) ? 'You already applied with this email' : undefined,
>               }}
>             >
>               {(f) => <f.TextField label="Email" type="email" />}
>             </form.AppField>
>             <form.AppField name="personal.portfolio">
>               {(f) => <f.TextField label="Portfolio URL (optional)" type="url" />}
>             </form.AppField>
>             {/* validates ONLY this group, then calls onGroupSubmit */}
>             <button type="button" onClick={() => void group.handleSubmit()}>
>               Next
>             </button>
>           </fieldset>
>         )}
>       </form.FormGroup>
>     )
>   },
> })
> ```

> [!example]- `src/features/apply/steps/work-step.tsx`: step 2 (array)
> ```tsx
> import { withForm } from '../../../hooks/form'
> import { applyFormOpts, emptyJob } from '../apply-options'
> import { workSchema } from '../apply-schema'
> import { toMessage } from '../../../components/form/field-errors'
>
> export const WorkStep = withForm({
>   ...applyFormOpts,
>   props: { onNext: () => {}, onBack: () => {} },
>   render: function Render({ form, onNext, onBack }) {
>     return (
>       <form.FormGroup
>         name="work"
>         validators={{ onDynamic: workSchema }}
>         onGroupSubmit={() => onNext()}
>       >
>         {(group) => (
>           <fieldset>
>             <legend>2 · Work experience</legend>
>             {/* mode="array" gives the list helpers: pushValue, removeValue… */}
>             <form.AppField name="work.jobs" mode="array">
>               {(jobs) => (
>                 <>
>                   {jobs.state.value.map((_, i) => (
>                     // each row's inputs are their own fields, addressed by index
>                     <div key={i} data-testid="job-row">
>                       <form.AppField name={`work.jobs[${i}].company`}>
>                         {(f) => <f.TextField label="Company" />}
>                       </form.AppField>
>                       <form.AppField name={`work.jobs[${i}].title`}>
>                         {(f) => <f.TextField label="Job title" />}
>                       </form.AppField>
>                       <form.AppField name={`work.jobs[${i}].start`}>
>                         {(f) => <f.TextField label="Start" type="date" />}
>                       </form.AppField>
>                       <form.AppField name={`work.jobs[${i}].end`}>
>                         {(f) => <f.TextField label="End" type="date" />}
>                       </form.AppField>
>                       <button type="button" onClick={() => jobs.removeValue(i)}>
>                         Remove job
>                       </button>
>                     </div>
>                   ))}
>                   <button type="button" onClick={() => jobs.pushValue({ ...emptyJob })}>
>                     Add job
>                   </button>
>                   {/* list-level error, e.g. "Add at least one job" */}
>                   {jobs.state.meta.errors.length > 0 && (
>                     <em role="alert">{jobs.state.meta.errors.map(toMessage).join(', ')}</em>
>                   )}
>                 </>
>               )}
>             </form.AppField>
>             <button type="button" onClick={onBack}>Back</button>
>             <button type="button" onClick={() => void group.handleSubmit()}>Next</button>
>           </fieldset>
>         )}
>       </form.FormGroup>
>     )
>   },
> })
> ```

> [!example]- `src/features/apply/steps/role-step.tsx`: step 3 (listener)
> ```tsx
> import { withForm } from '../../../hooks/form'
> import { applyFormOpts } from '../apply-options'
> import { positionSchema, ROLES, type Role } from '../apply-schema'
>
> const ROLE_OPTIONS = ROLES.map((r) => ({ value: r, label: r }))
>
> // Which stacks make sense for which role
> const STACKS: Record<Role, { value: string; label: string }[]> = {
>   frontend: [{ value: 'react', label: 'React' }, { value: 'vue', label: 'Vue' }],
>   backend: [{ value: 'go', label: 'Go' }, { value: 'node', label: 'Node.js' }],
>   fullstack: [{ value: 'next', label: 'Next.js' }, { value: 'rails', label: 'Rails' }],
> }
>
> export const RoleStep = withForm({
>   ...applyFormOpts,
>   props: { onNext: () => {}, onBack: () => {} },
>   render: function Render({ form, onNext, onBack }) {
>     return (
>       <form.FormGroup
>         name="position"
>         validators={{ onDynamic: positionSchema }}
>         onGroupSubmit={() => onNext()}
>       >
>         {(group) => (
>           <fieldset>
>             <legend>3 · Role and availability</legend>
>             <form.AppField
>               name="position.role"
>               listeners={{
>                 // side effect: a new role makes the old stack meaningless
>                 onChange: () => form.setFieldValue('position.stack', ''),
>               }}
>             >
>               {(f) => <f.SelectField label="Role" options={ROLE_OPTIONS} />}
>             </form.AppField>
>
>             {/* re-render only this part when the role changes */}
>             <form.Subscribe selector={(s) => s.values.position.role}>
>               {(role) => (
>                 <form.AppField name="position.stack">
>                   {(f) => (
>                     <f.SelectField label="Main stack" options={role ? STACKS[role] : []} />
>                   )}
>                 </form.AppField>
>               )}
>             </form.Subscribe>
>
>             <form.AppField name="position.startDate">
>               {(f) => <f.TextField label="Can start on" type="date" />}
>             </form.AppField>
>             <button type="button" onClick={onBack}>Back</button>
>             <button type="button" onClick={() => void group.handleSubmit()}>Next</button>
>           </fieldset>
>         )}
>       </form.FormGroup>
>     )
>   },
> })
> ```

> [!example]- `src/features/apply/steps/review-step.tsx`: step 4
> ```tsx
> import { withForm } from '../../../hooks/form'
> import { applyFormOpts } from '../apply-options'
>
> export const ReviewStep = withForm({
>   ...applyFormOpts,
>   props: { onBack: () => {} },
>   render: function Render({ form, onBack }) {
>     return (
>       <fieldset>
>         <legend>4 · Review and send</legend>
>         {/* read-only summary; Subscribe keeps it live */}
>         <form.Subscribe selector={(s) => s.values}>
>           {(v) => (
>             <dl>
>               <dt>Name</dt><dd>{v.personal.name}</dd>
>               <dt>Email</dt><dd>{v.personal.email}</dd>
>               <dt>Jobs</dt><dd>{v.work.jobs.map((j) => `${j.title} @ ${j.company}`).join(', ')}</dd>
>               <dt>Role</dt><dd>{v.position.role} · {v.position.stack} · from {v.position.startDate}</dd>
>             </dl>
>           )}
>         </form.Subscribe>
>         <button type="button" onClick={onBack}>Back</button>
>         {/* a form component: needs AppForm for its context */}
>         <form.AppForm>
>           <form.SubmitButton label="Send application" />
>         </form.AppForm>
>       </fieldset>
>     )
>   },
> })
> ```

## Run it

```bash
npm create vite@latest job-apply -- --template react-ts   # a fresh React + TS project
cd job-apply
npm i @tanstack/react-form zod                            # the two libraries this app uses
# replace src/ with the files above (keep index.html: it has <div id="root">)
npm run dev
```
**You should see:** "Step 1 of 4" and "1 · About you". Click Next with empty fields, and errors appear under Full name and Email.

> [!ai] Not run in Vite
> The scaffold commands are standard Vite usage, but this exact setup was only type-checked and run in jsdom (see Verified).

## Mistakes we avoided

| Tempting shortcut | Where it would have bitten us | Chapter |
|---|---|---|
| Four separate forms, one per step | merging on submit, no single full validation | 1 |
| Zod schema inside a component file | the server can't reuse the rules | 1 |
| Validators only in the page's `useAppForm` | `withForm` steps stop type-checking | 3 |
| `form.handleSubmit()` on "Next" | errors on unseen steps; sends early | 4 |
| All four steps in one 400-line file | hard to read, review and test | 4 |
| Job list in `useState` beside the form | never validated, never submitted | 5 |
| `useEffect` to clear the stack | one render with a wrong combination; loop risk | 6 |
| Server call in `onSubmitAsync` with no guard | the application is sent on every "Next" | 7 |
| A toast for server errors | the user can't find the field on a hidden step | 7 |
| Letting Enter submit the `<form>` | a half-filled application gets sent | 7 |

## What we'd do next

- **Save a draft:** a debounced form-level `onChange` listener[^4] writing to `localStorage`, so a refresh doesn't lose four steps of work.
- **Focus the first error:** after the jump in `onSubmitInvalid`, focus the `[aria-invalid="true"]` input (the docs' focus-management guide).
- **Real tests:** turn the click-through into a Vitest + Testing Library suite.

## Check yourself

> [!question]- Why one form with four groups instead of four forms?
> One form gives one typed value and one final validation (`applicationSchema`), and nothing to merge. The groups still let each step validate and "submit" on its own.

> [!question]- Why does the server call check `formApi.state.isSubmitting`?
> A group's Next also runs the parent's submit validators (filtered to that group). Only a real form submit sets `isSubmitting`, so the guard skips the send on Next.

> [!question]- Where does "end ≥ start" live, and why does its error show on `end`?
> On the job object (`.refine`), because it needs two fields. `path: ['end']` attaches the message to the end-date field, where the user fixes it.

## Related

[[_TanStack Form|TanStack Form]] · [[TanStack Form Project Structure]] · [[TanStack Form Composition]] · [[TanStack Form Validation]] · [[TanStack Form Listeners and Linked Fields]] · [[_Zod|Zod]]

[^1]: [[src 2026-11-29 tanstack form docs]]: form-groups
[^2]: [[src 2026-11-29 tanstack form docs]]: validation ("Setting field-level errors from the form's validators")
[^3]: [[src 2026-11-29 tanstack form docs]]: arrays, basic-concepts
[^4]: [[src 2026-11-29 tanstack form docs]]: listeners
[^5]: [[src 2026-11-29 tanstack form docs]]: form-composition
[^6]: [[src 2026-11-29 tanstack form docs]]: dynamic-validation
[^7]: [[src 2026-11-29 tanstack form docs]]: reactivity

> [!lesson-nav] TanStack Form · 10 of 11
> [[TanStack Form Scenario - Standardize Forms Across an App|← Previous]] · [[_TanStack Form|Topic map]] · [[TanStack Form Options Cheatsheet|Next → Options Cheatsheet]]
