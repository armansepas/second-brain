---
type: howto
status: draft
sources: ["[[src 2026-11-29 tanstack form docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
aliases: [install TanStack Form]
tags: [react, forms, tanstack]
---

# TanStack Form Setup

How to install TanStack Form for React, plus the optional extras. Map: [[TanStack Form]]

## Install (as of 2026-11, v1.33.6)

```bash
npm i @tanstack/react-form
npm i zod                  # optional: any Standard Schema lib works
```

Meta-framework adapters, if you use one:[^1]

| Framework | Package |
|---|---|
| TanStack Start | `@tanstack/react-form-start` |
| Next.js | `@tanstack/react-form-nextjs` |
| Remix | `@tanstack/react-form-remix` |

Schema libraries it accepts through **Standard Schema**: Zod ≥ 3.24, Valibot ≥ 1.0, ArkType ≥ 2.1.20, Yup ≥ 1.7, and Effect/Schema.[^1]

## Devtools

```bash
npm i -D @tanstack/react-devtools @tanstack/react-form-devtools
```

```tsx
import { TanStackDevtools } from '@tanstack/react-devtools'
import { formDevtoolsPlugin } from '@tanstack/react-form-devtools'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <TanStackDevtools plugins={[formDevtoolsPlugin()]} />
  </StrictMode>,
)
```
[^1]

## One lint rule to change

Fields use a `children` render prop. If ESLint complains, allow functions:[^1]

```json
"react/no-children-prop": [true, { "allowFunctions": true }]
```

## Next step

Don't start by writing `useForm` everywhere. Set up your app's form hook first: [[TanStack Form Project Structure]].

[^1]: [[src 2026-11-29 tanstack form docs]]: installation, devtools, basic-concepts
