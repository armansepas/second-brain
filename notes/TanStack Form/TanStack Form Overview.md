---
type: concept
status: draft
sources: ["[[src 2026-11-29 tanstack form docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
aliases: [TanStack Form, what is TanStack Form]
tags: [react, forms, tanstack]
---

# TanStack Form Overview

TanStack Form is a **headless, controlled, fully type-inferred** form state library. It handles values, validation, errors and submission. You bring the UI. Map: [[TanStack Form]]

## Why it exists

Most frameworks don't ship a full form solution, so teams hand-roll one or use a weaker library. TanStack Form aims to be the all-in-one answer, and it works the same way in React, Vue, Angular, Solid, Lit and Svelte.[^1]

## The four ideas that shape everything

1. **Controlled.** Every input's value lives in the form state. That makes the form predictable, easy to test and easy to log, and it works outside the DOM (React Native).[^1]
2. **No generics.** Types are inferred from `defaultValues`. Write `useForm({ defaultValues: person })`, never `useForm<Person>()`.[^1]
3. **Wrap it once.** You're meant to build your own `useAppForm` with your design-system inputs pre-bound. See [[TanStack Form Composition]].[^1]
4. **Opt-in reactivity.** Typing in a field doesn't re-render the whole form. You subscribe to exactly what you need. See [[TanStack Form Reactivity]].[^1]

## When to use it

- Forms with real validation: async checks, cross-field rules, server errors mapped back onto fields.
- Apps with many forms, where one `useAppForm` with shared inputs pays off.
- TypeScript codebases that want deep field-name checking. A typo'd `name="firstNmae"` is a compile error.[^1]
- SSR or meta-frameworks: there are dedicated adapters for TanStack Start, Next.js and Remix.[^1]

> [!ai] When it's probably overkill
> For a single search box, or a two-field form with no validation, plain `useState` or a native `<form>` with `FormData` is simpler.
> The library itself admits it is "verbose out-of-the-box" without composition.

## Compared to others

The official comparison table claims TanStack Form is the only one in the list with first-class SSR integrations, and the only one besides Final Form that is framework-agnostic.[^1]

> [!conflict] The comparison table is out of date
> The comparison page lists first-party devtools as "🛑 Planned". But the devtools guide in the same docs documents `@tanstack/react-form-devtools` as available.
> The page itself warns: "This comparison table is under construction and is still not completely accurate." Trust the devtools guide.

[^1]: [[src 2026-11-29 tanstack form docs]]: overview, philosophy, comparison, installation, form-composition
