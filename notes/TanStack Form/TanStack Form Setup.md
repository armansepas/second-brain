---
type: howto
status: draft
sources: ["[[src 2026-11-29 tanstack form docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior]
aliases: [install TanStack Form]
tags: [react, forms, tanstack]
---

# TanStack Form Setup

> [!abstract] In one breath
> One package gets you started. The extras depend on your stack: a meta-framework adapter, a schema library, and devtools.
> As of 2026-11 the current version is v1.33.6.

## The story

The signup page needs a form library before it can have fields.
Before installing, answer three questions: *Where does the app run? How will I validate? Do I want to inspect form state while debugging?*

## The picture

```mermaid
flowchart TD
  A["npm i @tanstack/react-form"] --> B{"Meta-framework?"}
  B -- "TanStack Start" --> B1["+ @tanstack/react-form-start"]
  B -- "Next.js" --> B2["+ @tanstack/react-form-nextjs"]
  B -- "Remix" --> B3["+ @tanstack/react-form-remix"]
  B -- "plain React / Vite" --> C{"Schema validation?"}
  B1 & B2 & B3 --> C
  C -- yes --> C1["+ zod / valibot / arktype / yup"]
  C -- no --> D{"Debugging state?"}
  C1 --> D
  D -- yes --> D1["dev: @tanstack/react-devtools<br/>+ @tanstack/react-form-devtools"]
  D -- no --> Z(["Ready"])
  D1 --> Z
```
*One base package, then add only what your situation needs.*[^1]

## How it works

### 1. Install the core
**Pattern:**
```bash
npm i @tanstack/<framework>-form   # one adapter per UI framework
```

**In the signup form:** it's a Vite + React side project, so no meta-framework adapter is needed.
```bash
npm i @tanstack/react-form          # the React adapter (includes the core)
```
The other adapters are `@tanstack/vue-form`, `-angular-form`, `-solid-form`, `-lit-form` and `-svelte-form`.[^1]

### 2. Add a schema library (optional)
Any library that implements **Standard Schema** (a shared validation interface that many schema libraries implement) plugs straight into `validators`.[^2]

**Pattern:**
```ts
useForm({
  defaultValues,
  validators: { onChange: schema },  // a schema can go anywhere a validator function can
})
```

**In the signup form:**
```ts
import { z } from 'zod'               // npm i zod
const signupSchema = z.object({
  name: z.string().min(2, 'At least 2 characters'), // the message is shown on the field
  age: z.number().min(13, 'You must be 13 or older'),
})
useForm({ defaultValues: { name: '', age: 0 }, validators: { onChange: signupSchema } })
```

| Library | Minimum version |
|---|---|
| [[_Zod\|Zod]] | 3.24.0 |
| Valibot | 1.0.0 |
| ArkType | 2.1.20 |
| Yup | 1.7.0 |

Effect/Schema is also supported.[^3]

### 3. Add devtools (dev only)
**Pattern:**
```bash
npm i -D @tanstack/react-devtools @tanstack/react-form-devtools  # -D: dev dependency only
```
```tsx
<TanStackDevtools plugins={[formDevtoolsPlugin()]} />  {/* the shell, plus the form panel */}
```

**In the signup form:** render it next to `<App />` at the root, so you can watch the signup values and errors change live as you type.[^4] The full file is below.

## Real implementation

> [!example]- `src/main.tsx`: app root with devtools
> ```tsx
> import { StrictMode } from 'react'
> import { createRoot } from 'react-dom/client'
> import { TanStackDevtools } from '@tanstack/react-devtools'      // the generic devtools shell
> import { formDevtoolsPlugin } from '@tanstack/react-form-devtools' // the panel that shows form state
> import App from './App'
>
> createRoot(document.getElementById('root')!).render(
>   <StrictMode>
>     <App />
>     {/* sits beside the app, so it can inspect every form on the page */}
>     <TanStackDevtools plugins={[formDevtoolsPlugin()]} />
>   </StrictMode>,
> )
> ```

## Gotchas

> [!warning] ESLint complains about `children` as a prop
> Fields use a render function passed as `children`. Allow functions in the lint rule:
> `"react/no-children-prop": [true, { "allowFunctions": true }]`[^2]

> [!warning] Old browsers
> Depending on your targets you may need polyfills, or you may need to transpile the library from `node_modules` yourself.[^1]

> [!tip] Don't start by writing `useForm` everywhere
> Set up your app-wide form hook first: [[TanStack Form Project Structure]].

## Check yourself

> [!question]- You use Next.js App Router. What do you install?
> `@tanstack/react-form` plus `@tanstack/react-form-nextjs`.

> [!question]- Can you use Valibot instead of Zod?
> Yes. Any Standard Schema library works (Valibot ≥ 1.0.0).

## Related

[[_TanStack Form|TanStack Form]] · [[TanStack Form Overview]] · [[TanStack Form Core Concepts]] · [[TanStack Form Validation]] · [[_Zod|Zod]]

[^1]: [[src 2026-11-29 tanstack form docs]]: installation
[^2]: [[src 2026-11-29 tanstack form docs]]: basic-concepts
[^3]: [[src 2026-11-29 tanstack form docs]]: validation (Standard Schema Libraries)
[^4]: [[src 2026-11-29 tanstack form docs]]: devtools

> [!lesson-nav] TanStack Form · 2 of 11
> [[TanStack Form Overview|← Previous]] · [[_TanStack Form|Topic map]] · [[TanStack Form Core Concepts|Next → Core Concepts]]
