---
type: interview
status: draft
sources: ["[[src 2026-12-16 typescript language and compiler]]", "[[src 2026-12-16 typescript projects and releases]]", "[[src 2026-11-29 typescript docs]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [typescript, enriched, interview]
topics: ["[[_TypeScript]]"]
lessons: ["[[TypeScript Modules]]", "[[TypeScript Package Exports]]"]
questions: 12
---

# TypeScript Interview - Modules and Packages

> [!abstract] Practice aloud
> A shared job package checks inside the repository but fails when installed. Explain each answer, then name one change that would invalidate it.

> [!ai] Verified on 2026-12-16
> Ran the linked lesson fixtures with TypeScript 7.0.2 and Node 24.22.3. Use the linked section to reproduce the behavior.

## Easy

### Q1 · easy · What happens to an import type during emit?

> [!success]- Answer
> The import disappears from the emitted program.
>
> **Learn it** · [[TypeScript Modules#Trace an import into emitted JavaScript]]

### Q2 · easy · What does the dot key mean in package exports?

> [!success]- Answer
> It names the package root that consumers import by the bare package name.
>
> **Learn it** · [[TypeScript Package Exports#Test the installed consumer]]

### Q3 · easy · How do you keep registration that occurs while a module loads?

> [!success]- Answer
> Add an explicit side-effect import for that module.
>
> **Learn it** · [[TypeScript Modules#Trace an import into emitted JavaScript]]

## Medium

### Q4 · medium · Which two files does this consumer exercise? #level/mid

> [!success]- Answer
> The declaration supplies the type contract and the JavaScript file supplies the executable behavior.
>
> **Learn it** · [[TypeScript Package Exports#Test the installed consumer]]

### Q5 · medium · Why does a NodeNext .ts file import a .js path? #level/mid

> [!success]- Answer
> The emitted ESM will load JavaScript. TypeScript can use extension substitution to find the corresponding source.
>
> **Learn it** · [[TypeScript Modules#Trace an import into emitted JavaScript]]

### Q6 · medium · Why put types before the default condition? #level/mid

> [!success]- Answer
> Conditional exports are matched in order. A general fallback should not mask the more specific declaration branch.
>
> **Learn it** · [[TypeScript Package Exports#Test the installed consumer]]

## Hard

### Q7 · hard · Why can a paths alias pass checking but break deployment? #level/senior

> [!success]- Answer
> The compiler resolves it for checking while leaving the specifier unchanged. The host needs matching support.
>
> **Learn it** · [[TypeScript Modules#Trace an import into emitted JavaScript]]

### Q8 · hard · Why might a physically present index.js be unreachable through a deep import? #level/senior

> [!success]- Answer
> An exports map can expose only the root. Other subpaths need explicit entries or patterns.
>
> **Learn it** · [[TypeScript Package Exports#Test the installed consumer]]

### Q9 · hard · Which setting makes the type versus value import decision explicit? #level/senior

> [!success]- Answer
> verbatimModuleSyntax preserves value imports while type-only imports disappear. Choose the correct file format too.
>
> **Learn it** · [[TypeScript Modules#Trace an import into emitted JavaScript]]

## Expert

### Q10 · expert · How can a monorepo mask a packaging mistake? #level/senior

> [!success]- Answer
> An alias can route consumers directly to source and bypass the public package metadata. Test from an isolated consumer.
>
> **Learn it** · [[TypeScript Package Exports#Test the installed consumer]]

### Q11 · expert · How would you catch a missing module registration in CI? #level/senior

> [!success]- Answer
> Execute the emitted entry point and observe registration. Type checking alone cannot establish that the module ran.
>
> **Learn it** · [[TypeScript Modules#Trace an import into emitted JavaScript]]

### Q12 · expert · Why might a dual package ship two declaration files? #level/senior

> [!success]- Answer
> Import and require can resolve to different module formats or shapes. Provide declarations matching each runtime branch.
>
> **Follow-up** · Which evidence isolates a package problem? Inspect the emitted import, package export map and declaration target, then execute an isolated consumer.
>
> **Learn it** · [[TypeScript Package Exports#Test the installed consumer]] · [[TypeScript Modules#Trace an import into emitted JavaScript]]

## Related

[[_TypeScript Interview|All TypeScript interviews]] · [[_TypeScript|Study path]]

> [!lesson-nav] TypeScript Interview · 10 of 12
> [[TypeScript Interview - Runtime Syntax|← Previous]] · [[_TypeScript Interview|Interview map]] · [[TypeScript Interview - Declarations and Migration|Next → Declarations and Migration]]
