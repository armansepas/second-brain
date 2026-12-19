---
type: map
status: draft
sources: ["[[src 2026-11-29 tanstack form docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [TanStack Form, TanStack Form map]
tags: [react, forms, tanstack]
---

# TanStack Form

> [!abstract] What this topic is
> TanStack Form is a headless, type-safe form library for React and other frameworks (v1.33.6, 2026-11).
> By the end you can build a production signup form: shared inputs, schema validation, async checks and server errors.

## The running example

You're building **the signup page for your side project**. It has name, email, age, country and province, and password plus confirm.
Every note adds one piece, and the last note puts it all together as tested code.

## The journey

```mermaid
flowchart LR
  subgraph why["Why"]
    A["TanStack Form Overview"]
  end
  subgraph basics["Basics"]
    B["TanStack Form Setup"] --> C["TanStack Form Core Concepts"]
  end
  subgraph behavior["Behavior"]
    D["TanStack Form Validation"] --> E["TanStack Form Reactivity"] --> F["TanStack Form Listeners and Linked Fields"]
  end
  subgraph scale["Scale it"]
    G["TanStack Form Composition"] --> H["TanStack Form Project Structure"]
  end
  A --> B
  C --> D
  F --> G
  I["TanStack Form Options Cheatsheet"]
  class A,B,C,D,E,F,G,H,I internal-link
```
*Click any box to open that note. Read left to right; keep the cheatsheet open while you build.*

## Reading order

| # | Note | You'll learn | Signup form gets… |
|---|---|---|---|
| 1 | [[TanStack Form Overview]] | why it exists, when to use it | the decision to use it |
| 2 | [[TanStack Form Setup]] | what to install | packages and devtools |
| 3 | [[TanStack Form Core Concepts]] | form, field, state, meta | a first bare field |
| 4 | [[TanStack Form Validation]] | when, where and how to validate | schema, async email check, server errors |
| 5 | [[TanStack Form Reactivity]] | what re-renders and how to subscribe | a live submit button |
| 6 | [[TanStack Form Listeners and Linked Fields]] | side effects vs re-validation | the country → province reset, password confirm |
| 7 | [[TanStack Form Composition]] | one app-wide `useAppForm` | reusable inputs, sections, field groups |
| 8 | [[TanStack Form Project Structure]] | folders and the full code | the finished, tested form |

## Practice

| Kind | Note | Trains |
|---|---|---|
| Scenario | [[TanStack Form Scenario - Standardize Forms Across an App]] | choosing an approach for 20 messy forms, then rolling out `createFormHook` |
| Capstone | [[TanStack Form Capstone - Multi-Step Job Application]] | the whole topic in one app: steps, arrays, async and server errors, with [[_Zod\|Zod]] |

## Reference

- [[TanStack Form Options Cheatsheet]]: every option and API the guides show, in one place

## Not covered yet

SSR adapters · UI libraries (shadcn, MUI…) · form groups (used in the capstone, no lesson yet) · custom errors · focus management · React Native

Source: [[src 2026-11-29 tanstack form docs]]

> [!lesson-nav] TanStack Form
> [[Zod Capstone - Job Board Shared Validators|← Previous]] · [[index|All topics]] · [[TanStack Form Overview|Next → Overview]]
