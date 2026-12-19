---
type: concept
status: draft
sources: ["[[src 2026-11-29 tanstack form docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid]
aliases: [useSelector, form.Subscribe, useStore]
tags: [react, forms, tanstack, performance]
---

# TanStack Form Reactivity

> [!abstract] In one breath
> Typing in a field does **not** re-render your component.
> To show live form state, you subscribe to exactly the slice you need, with `useSelector` or `<form.Subscribe>`.

## The story

On the signup page, the Province dropdown must list Canadian provinces once "Canada" is picked. You write `form.state.values.country` in the component body…

…and it never updates. TanStack Form deliberately doesn't re-render the page on every keystroke.[^1] You have to *ask* for the values you want to react to.

## The picture

```mermaid
flowchart LR
  ST[("form.store<br/>(values, errors, flags)")]
  ST -- "useSelector(form.store, s => s.values.x)" --> C["Whole component<br/>re-renders"]
  ST -- "form.Subscribe selector" --> SB["Only the Subscribe<br/>children re-render"]
  ST -- "inside form.Field" --> F["That field's render prop<br/>re-renders (built in)"]
  ST -. "form.state.values.x<br/>read directly" .-> X["Stale: no re-render"]
```
*Three ways to subscribe, from the widest re-render to the narrowest, plus the trap.*[^1]

## How it works

### 1. UI that depends on a value: `form.Subscribe`
Only the children of `Subscribe` re-render, and only when the selected slice changes.[^1]

**Pattern:**
```tsx
<form.Subscribe selector={(state) => state.values.someField}> {/* pick the slice to watch */}
  {(someField) => <UiThatDependsOn value={someField} />}     {/* re-renders alone */}
</form.Subscribe>
```

**In the signup form:** the province list follows the chosen country.
```tsx
<form.Subscribe selector={(s) => s.values.country}>   {/* watch only the country */}
  {(country) => (
    <form.AppField name="province">
      {/* new country → new options; the rest of the page doesn't re-render */}
      {(f) => <f.SelectField label="Province" options={PROVINCES[country] ?? []} />}
    </form.AppField>
  )}
</form.Subscribe>
```

### 2. A value in component logic: `useSelector`
Use it when you need the value in JavaScript, not just in JSX. The whole component re-renders when it changes.[^1]

**Pattern:**
```tsx
import { useSelector } from '@tanstack/react-form'
const slice = useSelector(form.store, (state) => state.values.someField) // always pass a selector
```

**In the signup form:** for example, a "Welcome, Ana!" heading computed from the name.
```tsx
const name = useSelector(form.store, (s) => s.values.name) // re-renders this component on name change
const greeting = name ? `Welcome, ${name}!` : 'Create your account'
```

> [!ai] Illustration, not in the tested code
> The greeting example above is mine. The tested signup page uses `Subscribe` and field-level `useSelector` only.

### 3. Inside a field: nothing to do
`form.Field` already subscribes to its own field, so `field.state.value` and `field.state.meta` are live in its render prop.[^1]

```tsx
<form.Field name="age">
  {(field) => <input value={field.state.value} /* live: Field re-renders this for you */ />}
</form.Field>
```

### 4. Inside your own field components: `useSelector(field.store, …)`
Components like `TextField` get the field from `useFieldContext`. That's *outside* the Field render prop, so they have to subscribe themselves.[^1]

**Pattern:**
```tsx
const field = useFieldContext<string>()                         // the field this component is bound to
const errors = useSelector(field.store, (s) => s.meta.errors)  // subscribe to its meta
```

**In the signup form:** `TextField` shows a "checking…" hint while the email check runs.
```tsx
const field = useFieldContext<string>()
const isValidating = useSelector(field.store, (s) => s.meta.isValidating) // true during onChangeAsync
// …
{isValidating && <small>checking…</small>}
```

## Which one do I use?

```mermaid
flowchart TD
  Q{"Where do you need<br/>the value?"}
  Q -- "inside form.Field render prop" --> A["field.state: already live"]
  Q -- "in a custom field component" --> B["useSelector(field.store, …)"]
  Q -- "in JSX, show/hide or swap UI" --> C["form.Subscribe<br/>(narrowest re-render)"]
  Q -- "in component logic" --> D["useSelector(form.store, …)"]
```
*Pick the narrowest option that works.*[^1]

## Real implementation

> [!example]- `submit-button.tsx`: Subscribe for button state
> ```tsx
> export function SubmitButton({ label }: { label: string }) {
>   const form = useFormContext() // works because it's rendered inside <form.AppForm>
>   return (
>     // `as const` keeps the tuple types; only this button re-renders on change
>     <form.Subscribe selector={(s) => [s.canSubmit, s.isSubmitting] as const}>
>       {([canSubmit, isSubmitting]) => (
>         // aria-disabled instead of disabled: disabled buttons aren't accessible
>         <button type="submit" aria-disabled={!canSubmit || isSubmitting}>
>           {isSubmitting ? 'Saving…' : label}
>         </button>
>       )}
>     </form.Subscribe>
>   )
> }
> ```

> [!example]- `text-field.tsx`: useSelector on the field's store
> ```tsx
> export function TextField({ label, type = 'text' }: { label: string; type?: 'text' | 'email' | 'password' }) {
>   const field = useFieldContext<string>()                  // bound by form.AppField
>   const value = useSelector(field.store, (s) => s.value)  // see the [!ai] note below
>   const isValidating = useSelector(field.store, (s) => s.meta.isValidating)
>   return (
>     <label>
>       <span>{label}</span>
>       <input name={field.name} type={type} value={value}
>         onChange={(e) => field.handleChange(e.target.value)} onBlur={field.handleBlur} />
>       {isValidating && <small>checking…</small>}
>       <FieldErrors />
>     </label>
>   )
> }
> ```
> Full, tested project: [[TanStack Form Project Structure]].

> [!ai] Unconfirmed detail
> `TextField` above also reads `value` through `useSelector(field.store, s => s.value)`. That's the same rule as for meta, applied cautiously.
> The docs only show reading `field.state.value` directly in that spot, so this is not a documented requirement.

## Gotchas

> [!warning] Always pass a selector
> `useSelector(form.store)` with no selector re-renders on *every* state change.[^1]

> [!warning] `useStore` is deprecated
> Use `useSelector`, which takes the same arguments. Pass `{ compare }` as the third argument instead of a bare function.[^1]

> [!warning] Array fields don't re-render for item edits
> A `mode="array"` field doesn't re-render when a value *inside* an item changes. Render each item through its own `form.Field`.[^1]

> [!tip] Context is not a performance problem here
> The form and field objects passed through context are stable instances with reactive stores (TanStack Store) inside, so using context doesn't cause re-render storms.[^2]

## Check yourself

> [!question]- Your component shows `form.state.values.country`, but it never updates. Why?
> Reading state directly doesn't subscribe. Use `form.Subscribe` or `useSelector(form.store, s => s.values.country)`.

> [!question]- What's the narrowest way to swap the province options when the country changes?
> Wrap the province field in `<form.Subscribe selector={s => s.values.country}>`. Only that block re-renders.

> [!question]- Your custom `TextField` doesn't show new errors. What's missing?
> Read them with `useSelector(field.store, s => s.meta.errors)`.

## Related

[[TanStack Form Composition]] · [[TanStack Form Listeners and Linked Fields]] · [[TanStack Form Core Concepts]] · [[_TanStack Form|TanStack Form]]

[^1]: [[src 2026-11-29 tanstack form docs]]: reactivity, basic-concepts
[^2]: [[src 2026-11-29 tanstack form docs]]: form-composition

> [!lesson-nav] TanStack Form · 5 of 11
> [[TanStack Form Validation|← Previous]] · [[_TanStack Form|Topic map]] · [[TanStack Form Listeners and Linked Fields|Next → Listeners and Linked Fields]]
