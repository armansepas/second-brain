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
lessons: ["[[TypeScript Declaration Files]]", "[[TypeScript Module Augmentation]]", "[[TypeScript Migrating JavaScript with JSDoc]]"]
questions: 12
---

# TypeScript Interview - Declarations and Migration

> [!abstract] Practice aloud
> A legacy JavaScript package gains declarations and a plugin that adds methods. Explain each answer, then name one change that would invalidate it.

> [!ai] Verified on 2026-12-16
> Ran the linked lesson fixtures with TypeScript 7.0.2 and Node 24.22.3. Use the linked section to reproduce the behavior.

## Easy

### Q1 · easy · Does a .d.ts file implement a library?

> [!success]- Answer
> It describes an API for checking. The runtime needs the actual implementation.
>
> **Learn it** · [[TypeScript Declaration Files#Describe an existing JavaScript module]]

### Q2 · easy · What part of this plugin creates the label method at runtime?

> [!success]- Answer
> The prototype assignment installs it. The interface merge only supplies the checker’s view.
>
> **Learn it** · [[TypeScript Module Augmentation#Keep runtime patches and types together]]

### Q3 · easy · What is the difference between allowJs and checkJs?

> [!success]- Answer
> One includes JavaScript in the project. The other requests diagnostics in those JavaScript files.
>
> **Learn it** · [[TypeScript Migrating JavaScript with JSDoc#Check a JavaScript helper in place]]

## Medium

### Q4 · medium · Where should you look before writing a local declaration? #level/mid

> [!success]- Answer
> Check the package’s bundled declarations and matching community @types packages first.
>
> **Learn it** · [[TypeScript Declaration Files#Describe an existing JavaScript module]]

### Q5 · medium · Why load a plugin through a side-effect import? #level/mid

> [!success]- Answer
> The program must evaluate its setup before callers rely on the augmented methods.
>
> **Learn it** · [[TypeScript Module Augmentation#Keep runtime patches and types together]]

### Q6 · medium · How do you preserve an input item type in a JSDoc helper? #level/mid

> [!success]- Answer
> Introduce a template parameter and reuse it in the array element and return positions.
>
> **Learn it** · [[TypeScript Migrating JavaScript with JSDoc#Check a JavaScript helper in place]]

## Hard

### Q7 · hard · Why is an empty ambient module a risky shortcut? #level/senior

> [!success]- Answer
> It permits any and hides mistakes at every use. Declare the small surface the app actually calls.
>
> **Learn it** · [[TypeScript Declaration Files#Describe an existing JavaScript module]]

### Q8 · hard · Why might a default-export-only design block augmentation? #level/senior

> [!success]- Answer
> Augmentation addresses named declarations. Expose a named target or wrap the default export.
>
> **Learn it** · [[TypeScript Module Augmentation#Keep runtime patches and types together]]

### Q9 · hard · How can JSDoc mention a model without executing its module? #level/senior

> [!success]- Answer
> Use an import type expression in the comment. It supplies checking information only.
>
> **Learn it** · [[TypeScript Migrating JavaScript with JSDoc#Check a JavaScript helper in place]]

## Expert

### Q10 · expert · Can adding an import to a declaration file change its meaning? #level/senior

> [!success]- Answer
> Yes. A script declaring a new ambient module can become a module augmenting an existing one.
>
> **Learn it** · [[TypeScript Declaration Files#Describe an existing JavaScript module]]

### Q11 · expert · How can an optional plugin create a false global guarantee? #level/senior

> [!success]- Answer
> The augmentation may be visible to all checked files even if a particular entry point never loads the patch. A wrapper can make availability explicit.
>
> **Learn it** · [[TypeScript Module Augmentation#Keep runtime patches and types together]]

### Q12 · expert · How would you spot lost type precision in a gradual migration? #level/senior

> [!success]- Answer
> Emit declarations and inspect the consumer contract for any or missing cases. Also run behavior tests across the rename.
>
> **Follow-up** · How can a green type check hide a missing plugin? The merged interface may describe a method even when the module that installs it never executes.
>
> **Learn it** · [[TypeScript Migrating JavaScript with JSDoc#Check a JavaScript helper in place]] · [[TypeScript Declaration Files#Describe an existing JavaScript module]] · [[TypeScript Module Augmentation#Keep runtime patches and types together]]

## Related

[[_TypeScript Interview|All TypeScript interviews]] · [[_TypeScript|Study path]]

> [!lesson-nav] TypeScript Interview · 11 of 12
> [[TypeScript Interview - Modules and Packages|← Previous]] · [[_TypeScript Interview|Interview map]] · [[TypeScript Interview - Compiler and Builds|Next → Compiler and Builds]]
