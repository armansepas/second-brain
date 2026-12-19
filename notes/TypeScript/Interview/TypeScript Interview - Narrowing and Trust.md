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
lessons: ["[[TypeScript Unions and Narrowing]]", "[[TypeScript Assertion Functions]]", "[[TypeScript Unknown Input and Validation]]"]
questions: 12
---

# TypeScript Interview - Narrowing and Trust

> [!abstract] Practice aloud
> A valid page contains a salary of zero and one row with a numeric title. Explain each answer, then name one change that would invalidate it.

> [!ai] Verified on 2026-12-16
> Ran the linked lesson fixtures with TypeScript 7.0.2 and Node 24.22.3. Use the linked section to reproduce the behavior.

## Easy

### Q1 · easy · Why does a truthiness test lose a zero salary?

> [!success]- Answer
> Zero is falsy. Compare against the actual missing value.
>
> **Learn it** · [[TypeScript Unions and Narrowing#Preserve zero and exhaust the alternatives]]

### Q2 · easy · What happens after a successful assertion call?

> [!success]- Answer
> Control flow treats the checked argument as the asserted type.
>
> **Learn it** · [[TypeScript Assertion Functions#Require a usable identifier]]

### Q3 · easy · Why start an API decoder with unknown?

> [!success]- Answer
> It accepts any input but forces evidence before unsafe property access.
>
> **Learn it** · [[TypeScript Unknown Input and Validation#Decode a job before rendering]]

## Medium

### Q4 · medium · How does a kind tag make a field safe to access? #level/mid

> [!success]- Answer
> Each literal selects a member whose fields the checker knows.
>
> **Learn it** · [[TypeScript Unions and Narrowing#Preserve zero and exhaust the alternatives]]

### Q5 · medium · When is a boolean predicate a better fit? #level/mid

> [!success]- Answer
> Use one when both valid and invalid inputs have useful branches and neither should throw.
>
> **Learn it** · [[TypeScript Assertion Functions#Require a usable identifier]]

### Q6 · medium · Why exclude null after testing typeof object? #level/mid

> [!success]- Answer
> JavaScript classifies null as an object for typeof. A property check still requires a usable object.
>
> **Learn it** · [[TypeScript Unknown Input and Validation#Decode a job before rendering]]

## Hard

### Q7 · hard · How does a new variant reveal forgotten consumers? #level/senior

> [!success]- Answer
> An exhaustive switch leaves never. An unhandled variant makes the remainder assignable to something else and breaks the check.
>
> **Learn it** · [[TypeScript Unions and Narrowing#Preserve zero and exhaust the alternatives]]

### Q8 · hard · Can a broken assertion implementation compile? #level/senior

> [!success]- Answer
> Yes. The signature is trusted. Exercise the failure paths with actual malformed values.
>
> **Learn it** · [[TypeScript Assertion Functions#Require a usable identifier]]

### Q9 · hard · Why read title once when checking an unfamiliar object? #level/senior

> [!success]- Answer
> A getter can produce a different value on a later access. Return the value actually checked.
>
> **Learn it** · [[TypeScript Unknown Input and Validation#Decode a job before rendering]]

## Expert

### Q10 · expert · When can a catch-all case conceal a bug? #level/senior

> [!success]- Answer
> Returning a generic success for every unmatched variant hides newly introduced states. Make exhaustiveness explicit.
>
> **Learn it** · [[TypeScript Unions and Narrowing#Preserve zero and exhaust the alternatives]]

### Q11 · expert · Does asserting string prove that a job id is nonblank to every caller? #level/senior

> [!success]- Answer
> The runtime check can enforce it locally, but the resulting string type also admits empty text elsewhere.
>
> **Learn it** · [[TypeScript Assertion Functions#Require a usable identifier]]

### Q12 · expert · Does the in operator enforce an own property? #level/senior

> [!success]- Answer
> It also sees inherited properties. Add a separate ownership check if the contract requires one.
>
> **Follow-up** · What policy must the API decide? Decide whether one bad row rejects the page. Keep a valid zero distinct from absence.
>
> **Learn it** · [[TypeScript Unknown Input and Validation#Decode a job before rendering]] · [[TypeScript Unions and Narrowing#Preserve zero and exhaust the alternatives]] · [[TypeScript Assertion Functions#Require a usable identifier]]

## Related

[[_TypeScript Interview|All TypeScript interviews]] · [[_TypeScript|Study path]]

> [!lesson-nav] TypeScript Interview · 2 of 12
> [[TypeScript Interview - Modeling Job Data|← Previous]] · [[_TypeScript Interview|Interview map]] · [[TypeScript Interview - Functions and Tuples|Next → Functions and Tuples]]
