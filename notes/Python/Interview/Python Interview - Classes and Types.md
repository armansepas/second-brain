---
type: interview
status: draft
sources: ["[[src 2026-11-30 python docs]]", "[[src 2026-12-16 python and uv]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, python, interview]
topics: ["[[_Python]]"]
lessons: ["[[Python Classes and Dunder Methods]]", "[[Python Dataclasses and Protocols]]", "[[Python Type Hints and Type Checkers]]", "[[Python Enums and Exhaustive Matching]]", "[[Python Dispatch and Class Hooks]]"]
questions: 12
---

# Python Interview - Classes and Types

> [!abstract] Classes and Types in the Job Board. Start with [[Python Classes and Dunder Methods]]. Answer aloud, then check the explanation.

> [!ai] Verification
> The questions use the linked lessons’ examples and recorded versions. The design prompts are hypothetical.


## Easy

### Q1 · easy · What does self identify in an ordinary bound method?

> [!success]- Answer
> **Short answer** — The receiving instance.
>
> **Why** — Attribute access binds that instance to the method.
>
> **Learn it** — [[Python Classes and Dunder Methods#How it works]]

### Q2 · easy · How do two instances get independent list defaults?

> [!success]- Answer
> **Short answer** — Use a default factory.
>
> **Why** — The factory creates a separate list per instance.
>
> **Learn it** — [[Python Dataclasses and Protocols#How it works]]

### Q3 · easy · Will annotations alone reject a string at runtime?

> [!success]- Answer
> **Short answer** — No.
>
> **Why** — A static checker can flag the call before execution.
>
> **Learn it** — [[Python Type Hints and Type Checkers#How it works]]

## Medium

### Q4 · medium · Why can an uppercase enum lookup succeed when value construction fails? #level/mid

> [!success]- Answer
> **Short answer** — Names and values differ.
>
> **Why** — The sample name OPEN corresponds to the lowercase value open.
>
> **Learn it** — [[Python Enums and Exhaustive Matching#Run it]]

### Q5 · medium · Which implementation receives a byte title? #level/mid

> [!success]- Answer
> **Short answer** — The bytes registration.
>
> **Why** — Dispatch examines the first argument’s runtime class.
>
> **Learn it** — [[Python Dispatch and Class Hooks#Run it]]

### Q6 · medium · How can unrelated feed classes satisfy one interface? #level/mid

> [!success]- Answer
> **Short answer** — Implement the members required by a Protocol.
>
> **Why** — Static structural matching does not require inheriting that protocol.
>
> **Learn it** — [[Python Dataclasses and Protocols#How it works]]

## Hard

### Q7 · hard · Why can a property still win after writing its name into the instance dictionary? #level/senior

> [!success]- Answer
> **Short answer** — A property is a data descriptor.
>
> **Why** — Its lookup takes precedence over that dictionary entry.
>
> **Learn it** — [[Python Classes and Dunder Methods#Diagnose it in the Job Board]]

### Q8 · hard · Why might a frozen record still be unhashable? #level/senior

> [!success]- Answer
> **Short answer** — A field contains a list.
>
> **Why** — Freezing assignment does not make nested contents hashable.
>
> **Learn it** — [[Python Dataclasses and Protocols#Diagnose it in the Job Board]]

### Q9 · hard · How can a new state break an otherwise correct match? #level/senior

> [!success]- Answer
> **Short answer** — The unreachable branch becomes reachable.
>
> **Why** — An exhaustive checker flags the new member passed to assert_never.
>
> **Learn it** — [[Python Enums and Exhaustive Matching#Change one thing]]

## Expert

### Q10 · expert · A plugin subclass exists on disk but its registry entry is absent. What happened? #level/senior

> [!success]- Answer
> **Short answer** — Its defining module may never have executed.
>
> **Why** — Registration depends on creation of the class.
>
> **Learn it** — [[Python Dispatch and Class Hooks#Where it breaks]]

### Q11 · expert · Could a cast preserve a malformed string ID in an integer field? #level/senior

> [!success]- Answer
> **Short answer** — Yes.
>
> **Why** — A cast changes the checker’s view without converting the runtime object.
>
> **Learn it** — [[Python Type Hints and Type Checkers#Diagnose it in the Job Board]]

### Q12 · expert · Why does adding __len__ to one object fail to customize len? #level/senior

> [!success]- Answer
> **Short answer** — Special method lookup uses the type.
>
> **Why** — The instance dictionary is bypassed for this implicit operation.
>
> **Learn it** — [[Python Classes and Dunder Methods#How it works]]

## Related

[[_Python Interview]] · [[_Python]]

> [!lesson-nav] Python Interview · 3 of 10
> [[Python Interview - Objects and Functions|← Previous]] · [[_Python Interview|Interview map]] · [[Python Interview - Text Money and Time|Next → Text Money and Time]]
