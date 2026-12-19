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
lessons: ["[[TypeScript tsconfig and Strict Options]]", "[[TypeScript Project References]]"]
questions: 12
---

# TypeScript Interview - Compiler and Builds

> [!abstract] Practice aloud
> The app builds against a shared model. Patch objects may omit fields and lookups may miss. Explain each answer, then name one change that would invalidate it.

> [!ai] Verified on 2026-12-16
> Ran the linked lesson fixtures with TypeScript 7.0.2 and Node 24.22.3. Use the linked section to reproduce the behavior.

## Easy

### Q1 · easy · Which strictness option covers unknown dictionary keys?

> [!success]- Answer
> noUncheckedIndexedAccess includes undefined when a key is not known to exist.
>
> **Learn it** · [[TypeScript tsconfig and Strict Options#Model absent keys and missing lookups]]

### Q2 · easy · What does a project reference express?

> [!success]- Answer
> A dependency on another project’s outputs. It lets build mode determine project order.
>
> **Learn it** · [[TypeScript Project References#Build a dependency before its consumer]]

### Q3 · easy · Why might reading an optional property still yield undefined with exact optional types?

> [!success]- Answer
> An absent property still reads as undefined. The option tightens which values may be written.
>
> **Learn it** · [[TypeScript tsconfig and Strict Options#Model absent keys and missing lookups]]

## Medium

### Q4 · medium · Which compiler option must a referenced project enable? #level/mid

> [!success]- Answer
> composite. It makes inputs and declaration output predictable for downstream builds.
>
> **Learn it** · [[TypeScript Project References#Build a dependency before its consumer]]

### Q5 · medium · How can an API distinguish leave unchanged from clear? #level/mid

> [!success]- Answer
> Use omission for preserve and an explicitly allowed null for clear. Check presence before selecting a value.
>
> **Learn it** · [[TypeScript tsconfig and Strict Options#Model absent keys and missing lookups]]

### Q6 · medium · Why put an empty files array in the solution config? #level/mid

> [!success]- Answer
> The root orchestrates the references without separately compiling every source file again.
>
> **Learn it** · [[TypeScript Project References#Build a dependency before its consumer]]

## Hard

### Q7 · hard · Does strict automatically enable both extra absence checks? #level/senior

> [!success]- Answer
> No. Enable exactOptionalPropertyTypes and noUncheckedIndexedAccess explicitly.
>
> **Learn it** · [[TypeScript tsconfig and Strict Options#Model absent keys and missing lookups]]

### Q8 · hard · How do you inspect a build decision without rebuilding? #level/senior

> [!success]- Answer
> Use build mode with dry and verbose flags to see which projects are considered out of date.
>
> **Learn it** · [[TypeScript Project References#Build a dependency before its consumer]]

### Q9 · hard · Why can a truthiness test corrupt a patch? #level/senior

> [!success]- Answer
> An empty string is falsy and may be an intentional edit. Test key presence or the exact missing value.
>
> **Learn it** · [[TypeScript tsconfig and Strict Options#Model absent keys and missing lookups]]

## Expert

### Q10 · expert · Will more builders allow the app to type-check before required model declarations exist? #level/senior

> [!success]- Answer
> No. Independent projects can overlap, while a dependency still has to be ready.
>
> **Learn it** · [[TypeScript Project References#Build a dependency before its consumer]]

### Q11 · expert · Why store a dictionary result before narrowing it? #level/senior

> [!success]- Answer
> A local binding captures the checked value and avoids relying on another potentially different lookup.
>
> **Learn it** · [[TypeScript tsconfig and Strict Options#Model absent keys and missing lookups]]

### Q12 · expert · What is the downside of increasing both checkers and builders? #level/senior

> [!success]- Answer
> Several projects can each run multiple checkers. Memory demand can multiply. Measure clean and incremental builds under the actual limit.
>
> **Follow-up** · How would you separate a missing build output from a missing lookup? Inspect the project graph for absent declarations. Inspect the lookup type and runtime missing-key branch for absent data.
>
> **Learn it** · [[TypeScript Project References#Build a dependency before its consumer]] · [[TypeScript tsconfig and Strict Options#Model absent keys and missing lookups]]

## Related

[[_TypeScript Interview|All TypeScript interviews]] · [[_TypeScript|Study path]]

> [!lesson-nav] TypeScript Interview · 12 of 12
> [[TypeScript Interview - Declarations and Migration|← Previous]] · [[_TypeScript Interview|Interview map]] · [[_React|Next → React]]
