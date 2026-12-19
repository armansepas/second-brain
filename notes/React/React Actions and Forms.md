---
type: concept
status: draft
sources: ["[[src 2026-11-29 react docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid]
aliases: [Actions, useActionState, useOptimistic, useFormStatus, form action, optimistic update, React 19 forms, useFormState]
tags: [react, frontend, hooks, forms, react-19]
---

# React Actions and Forms

> [!abstract] In one breath
> An **Action** is a function (often async) run inside a Transition. React tracks its pending state, sends its errors to Error Boundaries, and lets `<form action={fn}>` submit without `onSubmit`. On top of that: `useActionState` (state = the Action's result), `useFormStatus` (is my parent form submitting?) and `useOptimistic` (show the expected result now).

## The story

Two small mutations on the jobs page:
1. **Job alerts:** "Email me new React jobs". It needs a pending button, a server-side error ("Enter a valid email") that keeps what was typed, and a success message.
2. **Save job:** the ★ should flip *instantly*, then quietly roll back if the request fails.

Before React 19 that meant hand-rolled `isPending`, `error` and rollback state in every component.[^1]

## The picture

```mermaid
sequenceDiagram
  participant U as User
  participant F as form action
  participant R as React
  participant S as Server
  U->>F: submit
  F->>R: Transition starts (isPending = true, pending in useFormStatus)
  F->>S: subscribeToAlerts(formData)
  S-->>F: { ok: false, error }
  F->>R: reducerAction returns new state
  R->>U: one commit: error shown, isPending = false, form reset to defaultValues
```
*A form Action is a Transition: pending state on, await the work, then commit the result in one render.*[^2][^3]

## How it works

### 1. Actions and `<form action>`
"The function passed to `startTransition` is called an 'Action'."[^4] Pass a function to a form's `action` prop and React runs it in a Transition, calls it with the form's `FormData`, and resets uncontrolled fields after it succeeds.[^3]

**Pattern**
```tsx
<form action={async (formData: FormData) => { await save(formData.get('email')) }}>
  <input name="email" />            {/* uncontrolled: read from FormData, not state */}
  <button type="submit">Save</button>
</form>
```

### 2. `useActionState`: the Action's result as state
**Pattern**
```tsx
const [state, dispatchAction, isPending] = useActionState(reducerAction, initialState)
// reducerAction(previousState, payload) → next state (may be async, may have side effects)
```
"Conceptually, `useActionState` is like `useReducer`, but you can do side effects in the reducer." Calls are **queued**: each one receives the previous call's result.[^2]

**In the jobs page** (`src/features/jobs/JobAlertForm.tsx`; `subscribeToAlerts` is the API stub)
```tsx
type AlertState = { status: 'idle' | 'subscribed' | 'error'; error: string | null; email: string }
const initial: AlertState = { status: 'idle', error: null, email: '' }

async function subscribeAction(prev: AlertState, formData: FormData): Promise<AlertState> {
  const email = String(formData.get('email') ?? '')
  const res = await subscribeToAlerts(email, String(formData.get('tag') ?? 'react'))
  if (!res.ok) return { status: 'error', error: res.error, email } // known error → state
  return { status: 'subscribed', error: null, email: '' }
}

export function JobAlertForm() {
  const [state, formAction, isPending] = useActionState(subscribeAction, initial)
  return (
    <form action={formAction}>{/* form action = already a Transition */}
      {/* defaultValue: the auto-reset after an error restores what they typed */}
      <input name="email" aria-label="Email" defaultValue={state.email} />
      <input type="hidden" name="tag" value="react" />
      <SubmitButton />
      {state.error && <p role="alert">{state.error}</p>}
      {state.status === 'subscribed' && <p role="status">Subscribed!</p>}
      {isPending && <small>…</small>}   {/* the hook's own pending flag */}
    </form>
  )
}
```
This is the docs' "Displaying validation errors and preserving form values" pattern: return the submitted values with the error and use them as `defaultValue`.[^2]

### 3. `useFormStatus`: a button that knows its form
From `react-dom`. It reads the status of the **parent** `<form>`: `pending`, `data`, `method`, `action`.[^5]
```tsx
import { useFormStatus } from 'react-dom'

function SubmitButton() {
  const { pending } = useFormStatus()   // must be rendered INSIDE the <form>
  return <button type="submit" disabled={pending}>{pending ? 'Subscribing…' : 'Subscribe'}</button>
}
```
Reusable across every form, with no props.

### 4. `useOptimistic`: show the result before the server answers
**Pattern**
```tsx
const [optimistic, setOptimistic] = useOptimistic(realValue, reducer?)
// inside an Action: setOptimistic(x) shows x until the Action ends, then realValue again
```
There's "no extra render to 'clear' the optimistic state": when the Transition ends, optimistic and real state converge in one render. If the Action throws, React renders the current real value, so a failure rolls back by itself.[^6]

**In the jobs page** (`src/features/jobs/OptimisticSaveButton.tsx`)
```tsx
export function OptimisticSaveButton({ jobId, initialSaved = false }: { jobId: string; initialSaved?: boolean }) {
  const [saved, setSaved] = useState(initialSaved)                  // the truth
  const [optimisticSaved, setOptimisticSaved] = useOptimistic(saved) // what we show meanwhile
  const [error, setError] = useState<string | null>(null)

  function toggle() {
    const next = !optimisticSaved
    startTransition(async () => {
      setOptimisticSaved(next)                      // instant ★
      try {
        const confirmed = await saveJobOnServer(jobId, next)
        startTransition(() => setSaved(confirmed))  // after await: wrap again
        setError(null)
      } catch {
        setError('Could not save. Try again.')      // optimistic value falls back to `saved`
      }
    })
  }
  return (
    <>
      <button aria-pressed={optimisticSaved} onClick={toggle}>{optimisticSaved ? 'Saved' : 'Save'}</button>
      {error && <p role="alert">{error}</p>}
    </>
  )
}
```

## Which tool?

| You need | Use |
|---|---|
| pending flag for any async click | `useTransition` ([[React Transitions and Deferred Values]]) |
| a form that submits with no `onSubmit` | `<form action={fn}>` |
| the last result / error of a submission | `useActionState` |
| a submit button that disables itself | `useFormStatus` |
| instant feedback that rolls back on failure | `useOptimistic` |
| field-level validation as you type, multi-step forms | [[_TanStack Form\|TanStack Form]] with [[_Zod\|Zod]] |

> [!tip] Server Functions
> With a framework, `reducerAction` can be a Server Function, so the form works before JavaScript loads (progressive enhancement, the `permalink` argument). That's covered in [[_Next.js|Next.js]].[^2]

## History

- (until 2024-12) `useActionState` was called `ReactDOM.useFormState` in Canary releases; React 19 renamed it and deprecated `useFormState`.[^1] `react-dom` 19.3.1 still exports `useFormState`.
- (until 19.3, 2026-09) `useActionState` error messages said "form state"; they now say "action state".[^7]

## Gotchas

> [!warning] `dispatchAction` must be called from an Action
> Call it via a form/`action` prop or inside `startTransition`. Otherwise it isn't part of a Transition and React logs an error in development.[^2]

> [!warning] Unknown errors go to the Error Boundary
> If the `reducerAction` throws, "React cancels all queued actions and shows the nearest Error Boundary." Return *expected* errors as state, throw only bugs.[^2]

> [!warning] `useFormStatus` in the same component as the form returns nothing useful
> It only reports a *parent* `<form>`. Put the button in its own component.[^5]

> [!warning] Calls queue up
> Four quick submits run four `reducerAction`s one after another, by design, since each needs the previous state. Pair with `useOptimistic` for instant feedback.[^2]

## Check yourself

> [!question]- Why doesn't the email field clear after a failed submit?
> The Action returns the submitted email in state, and the input uses it as `defaultValue`, so the automatic reset restores it.

> [!question]- What does the ★ show if `saveJobOnServer` throws?
> The real `saved` value. Optimistic state only lives while the Action runs.

> [!question]- `useActionState` vs `useReducer`?
> Same `(state, payload) → state` shape, but the Action version runs in a Transition, may be async and may have side effects.

> [!ai] Verified (2026-11-29, react 19.3.1, react-dom 19.3.1, TypeScript 6.0.3, Vitest 5.1.2 + jsdom 31 + Testing Library 16.3.3)
> Tests: submitting "ada" showed "Subscribing…", then "Enter a valid email" with the field still "ada"; submitting a valid email showed "Subscribed!" and the field reset to empty. The Save button read "Saved" synchronously after the click, stayed saved after the fake server confirmed, and for a failing request showed the error and flipped back to "Save".
> `useFormState` being exported from `react-dom` 19.3.1 was checked with `Object.keys(require('react-dom'))`.

## Related

[[React Transitions and Deferred Values]] · [[React Suspense and Error Boundaries]] · [[React Reducers and Context]] · [[_TanStack Form|TanStack Form]] · [[_Zod|Zod]] · [[_Next.js|Next.js]] · [[TanStack Form Capstone - Multi-Step Job Application]]

[^1]: [[src 2026-11-29 react docs]]: blog React 19 (Actions, useActionState)
[^2]: [[src 2026-11-29 react docs]]: reference/useActionState (Reference, Using with form, Handling errors, Troubleshooting)
[^3]: [[src 2026-11-29 react docs]]: react-dom/components/form (action prop, Caveats)
[^4]: [[src 2026-11-29 react docs]]: reference/useTransition (Functions called in startTransition are called Actions)
[^5]: [[src 2026-11-29 react docs]]: react-dom/hooks/useFormStatus
[^6]: [[src 2026-11-29 react docs]]: reference/useOptimistic (How optimistic state works)
[^7]: [[src 2026-11-29 react docs]]: blog React 19.3 (Changelog)

> [!lesson-nav] React · 10 of 12
> [[React Transitions and Deferred Values|← Previous]] · [[_React|Topic map]] · [[React Suspense and Error Boundaries|Next → Suspense and Error Boundaries]]
