---
type: concept
status: draft
sources: ["[[src 2026-11-29 tanstack form docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior]
aliases: [formOptions, form.Field, field state, isDirty]
tags: [react, forms, tanstack]
---

# TanStack Form Core Concepts

> [!abstract] In one breath
> You create a **form instance** from default values, then bind each input to it with a **Field**.
> Each field exposes its live **state** (value and meta flags) and an **API** (`handleChange`, `handleBlur`) to update it.

## The story

First version of the signup page: just **name** and **age**, no fancy components yet.
You want the bare library first, so you understand what every later shortcut hides.

## The picture

```mermaid
flowchart LR
  O["formOptions({ defaultValues })<br/>shared config"] --> F["useForm(...)<br/>form instance"]
  F --> FA["form.Field name='name'"]
  F --> FB["form.Field name='age'"]
  FA --> S["field.state<br/>value + meta"]
  FA --> A["field API<br/>handleChange · handleBlur"]
  F -- "form.handleSubmit()" --> SUB(["onSubmit({ value })"])
```
*One form instance owns everything. Each field is a typed window onto one value.*[^1]

## How it works

### 1. Describe the shape once
**`formOptions`** is a typed, reusable config. Later, the page, its sections and the server all share it.[^1]

**Pattern:**
```ts
const opts = formOptions({
  defaultValues: { /* every field, with its starting value */ },
})
```

**In the signup form:**
```ts
const signupOpts = formOptions({
  defaultValues: { name: '', age: 0 }, // '' → string field, 0 → number field
})
```

### 2. Create the form instance
The **form instance** holds the state, runs validation and submits.[^1]

**Pattern:**
```ts
const form = useForm({
  ...opts,                                  // shape and types
  onSubmit: async ({ value }) => { /* … */ }, // runs only when validation passes
})
```

**In the signup form:**
```ts
const form = useForm({
  ...signupOpts,
  onSubmit: async ({ value }) => {
    console.log(value)   // { name: 'Ada', age: 30 }: fully typed, no casting
  },
})
```

### 3. Bind a field
`form.Field` takes a `name` that's type-checked against `defaultValues`, including deep paths like `'details.email'`. A render function receives the `field`.[^1]

**Pattern:**
```tsx
<form.Field name="someKey">
  {(field) => <Input value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} />}
</form.Field>
```

**In the signup form:** the age input.
```tsx
<form.Field name="age">
  {(field) => (
    <input
      type="number"
      value={field.state.value}         // a number, because the default is 0
      onBlur={field.handleBlur}          // marks the field touched/blurred
      onChange={(e) => field.handleChange(e.target.valueAsNumber)} // keep it a number, not "30"
    />
  )}
</form.Field>
```

### 4. Read the field's meta flags
Each field tracks how the user has interacted with it.[^1]

```mermaid
stateDiagram-v2
  [*] --> Fresh
  Fresh: isPristine true, isDirty false, isTouched false, isDefaultValue true
  Fresh --> Changed: user changes the value
  Fresh --> Blurred: user leaves the field
  Changed: isDirty true, isPristine false, isTouched true
  Blurred: isBlurred true, isTouched true
  Changed --> Reverted: user types the default back
  Reverted: isDirty STILL true, isDefaultValue true
```
*`isDirty` never goes back to false. Use `isDefaultValue` to check "is it back to the original?"*[^1]

| Flag | True when |
|---|---|
| `isTouched` | the user changed or blurred the field |
| `isBlurred` | the field lost focus at least once |
| `isDirty` | the value was ever changed (persistent) |
| `isPristine` | the value was never changed (the opposite of `isDirty`) |
| `isDefaultValue` | the current value equals the default |

**Pattern:**
```ts
const { isTouched, isDirty, isDefaultValue } = field.state.meta
const changedFromDefault = !isDefaultValue // the react-hook-form meaning of "dirty"
```

**In the signup form:** only show an error once the user has interacted with the name field.
```tsx
{field.state.meta.isTouched && !field.state.meta.isValid && (
  <em>{field.state.meta.errors.join(', ')}</em>  // errors come from the validators
)}
```

### 5. Lists of values (arrays)
Use `mode="array"` on the parent field, then bind each item by its index.[^1]
Helpers: `pushValue`, `removeValue`, `insertValue`, `replaceValue`, `swapValues`, `moveValue`, `clearValues`.

**Pattern (from the docs):**
```tsx
<form.Field name="hobbies" mode="array">        {/* the parent manages the list */}
  {(list) => list.state.value.map((_, i) => (
    <form.Field key={i} name={`hobbies[${i}].name`}>{/* one Field per item */}</form.Field>
  ))}
</form.Field>
```

> [!ai] In the signup form
> The signup form has no list yet. A natural extension would be "social links", built with `pushValue({ url: '' })` and one `form.Field` per `socials[${i}].url`.

## Real implementation

> [!example]- `signup-v1.tsx`: bare `useForm` with name and age
> ```tsx
> import { formOptions, useForm } from '@tanstack/react-form'
>
> // the shape lives outside the component, so it can be shared later
> const signupOpts = formOptions({
>   defaultValues: { name: '', age: 0 },
> })
>
> export function SignupV1() {
>   const form = useForm({
>     ...signupOpts,
>     onSubmit: async ({ value }) => console.log(value), // only called when the form is valid
>   })
>
>   return (
>     <form
>       onSubmit={(e) => {
>         e.preventDefault()   // stop the browser's full-page submit
>         e.stopPropagation()  // don't trigger a parent form, if nested
>         form.handleSubmit()  // validate, then call onSubmit
>       }}
>     >
>       <form.Field name="name">
>         {(field) => (
>           <label>
>             Name
>             <input
>               value={field.state.value}
>               onBlur={field.handleBlur}
>               onChange={(e) => field.handleChange(e.target.value)}
>             />
>           </label>
>         )}
>       </form.Field>
>
>       <form.Field name="age">
>         {(field) => (
>           <label>
>             Age
>             <input
>               type="number"
>               value={field.state.value}
>               onBlur={field.handleBlur}
>               onChange={(e) => field.handleChange(e.target.valueAsNumber)} // number, not string
>             />
>           </label>
>         )}
>       </form.Field>
>
>       <button type="submit">Sign up</button>
>     </form>
>   )
> }
> ```
> Notice how each input repeats the same wiring. That repetition is what [[TanStack Form Composition]] removes.

> [!ai] Not run
> This v1 is assembled from the docs' basic-concepts examples. It passed `tsc --strict` on 2026-11-29 (v1.33.6), but it hasn't been run in a browser. The fully tested version is in [[TanStack Form Project Structure]].

## Gotchas

> [!warning] "Dirty" means something different here
> In react-hook-form and Formik, a field is dirty while it **differs from its default**. Here, dirty is **persistent**. For the other meaning, use `!isDefaultValue`.[^1]

> [!warning] `<button type="reset">` breaks `<select>`
> The native HTML reset also fires. Call `event.preventDefault()` before `form.reset()`, or use `type="button"`.[^1]

> [!warning] Blur-based logic needs `onBlur`
> If the input never calls `field.handleBlur`, `isBlurred` and blur validators never fire.[^2]

## Check yourself

> [!question]- What decides the types of every field name?
> The `defaultValues` passed in (via `formOptions` or `useForm`). There's no generic parameter.

> [!question]- A user types "Bob" into an empty name field, then deletes it again. What are `isDirty` and `isDefaultValue`?
> `isDirty` is true (persistent) and `isDefaultValue` is true (it's back to `''`).

> [!question]- Where does a field's current value live: the DOM or the form?
> The form. The input is controlled and only displays `field.state.value`.

## Related

[[_TanStack Form|TanStack Form]] · [[TanStack Form Validation]] · [[TanStack Form Reactivity]] · [[TanStack Form Options Cheatsheet]]

[^1]: [[src 2026-11-29 tanstack form docs]]: basic-concepts, quick-start
[^2]: [[src 2026-11-29 tanstack form docs]]: validation

> [!lesson-nav] TanStack Form · 3 of 11
> [[TanStack Form Setup|← Previous]] · [[_TanStack Form|Topic map]] · [[TanStack Form Validation|Next → Validation]]
