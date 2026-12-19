---
type: interview
status: draft
sources: ["[[src 2026-11-30 python docs]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, python, interview]
topics: ["[[_Python]]"]
lessons: ["[[Python Objects Names and Mutability]]", "[[Python Built-in Types and Comprehensions]]", "[[Python Functions Closures and Decorators]]"]
questions: 12
---

# Python Interview - Objects and Functions

> [!abstract] Objects and Functions in the Job Board. Start with [[Python Objects Names and Mutability]]. Answer aloud, then check the explanation.

> [!ai] Verification
> The questions use the linked lessons’ examples and recorded versions. The design prompts are hypothetical.


## Easy

### Q1 · easy · Does assigning a second name make a copy?

> [!success]- Answer
> **Short answer** — No.
>
> **Why** — Both names initially reference the same object.
>
> **Learn it** — [[Python Objects Names and Mutability#How it works]]

### Q2 · easy · Which built-in container preserves first-seen key order?

> [!success]- Answer
> **Short answer** — A dictionary.
>
> **Why** — Iterating its keys follows insertion order.
>
> **Learn it** — [[Python Built-in Types and Comprehensions#How it works]]

### Q3 · easy · When is a function body executed?

> [!success]- Answer
> **Short answer** — When the function is called.
>
> **Why** — Executing def creates the function and binds its name.
>
> **Learn it** — [[Python Functions Closures and Decorators#How it works]]

## Medium

### Q4 · medium · How can a shallow copy leak a nested edit? #level/mid

> [!success]- Answer
> **Short answer** — Only the outer container was copied.
>
> **Why** — Inner mutable objects remain shared.
>
> **Learn it** — [[Python Objects Names and Mutability#How it works]]

### Q5 · medium · What breaks if a decorator omits wraps? #level/mid

> [!success]- Answer
> **Short answer** — Metadata may describe the wrapper.
>
> **Why** — Tools inspecting the decorated callable can lose the original name and documentation.
>
> **Learn it** — [[Python Functions Closures and Decorators#How it works]]

### Q6 · medium · A repeated ID gets a new title. Where does it appear in the dictionary? #level/mid

> [!success]- Answer
> **Short answer** — At its first insertion position.
>
> **Why** — Replacing a value keeps the key in place.
>
> **Learn it** — [[Python Built-in Types and Comprehensions#Diagnose it in the Job Board]]

## Hard

### Q7 · hard · Why can three callbacks all report the last loop number? #level/senior

> [!success]- Answer
> **Short answer** — The closures read one shared binding later.
>
> **Why** — Bind a per-definition default to capture the current object.
>
> **Learn it** — [[Python Functions Closures and Decorators#Diagnose it in the Job Board]]

### Q8 · hard · Why can appending to the first repeated empty list change all buckets? #level/senior

> [!success]- Answer
> **Short answer** — Repetition replicates references.
>
> **Why** — A comprehension can create a new list on each iteration.
>
> **Learn it** — [[Python Objects Names and Mutability#Diagnose it in the Job Board]]

### Q9 · hard · Why does adding a local increment break a previously readable global? #level/senior

> [!success]- Answer
> **Short answer** — Assignment makes that name local throughout the function.
>
> **Why** — The increment reads it before it has a local value.
>
> **Learn it** — [[Python Functions Closures and Decorators#How it works]]

## Expert

### Q10 · expert · Is a tuple containing a list a usable dictionary key? #level/senior

> [!success]- Answer
> **Short answer** — No.
>
> **Why** — Hashing a tuple requires every member to be hashable.
>
> **Learn it** — [[Python Objects Names and Mutability#How it works]]

### Q11 · expert · Does capturing a list in a default freeze its state? #level/senior

> [!success]- Answer
> **Short answer** — No.
>
> **Why** — The default captures the object and later edits remain visible.
>
> **Learn it** — [[Python Functions Closures and Decorators#Diagnose it in the Job Board]]

### Q12 · expert · How would you preserve the first corrected-or-original record exactly? #level/senior

> [!success]- Answer
> **Short answer** — Insert with setdefault in source order.
>
> **Why** — A later assignment would keep position but replace content.
>
> **Learn it** — [[Python Built-in Types and Comprehensions#Diagnose it in the Job Board]]

## Related

[[_Python Interview]] · [[_Python]]

> [!lesson-nav] Python Interview · 2 of 10
> [[Python Interview - First Programs|← Previous]] · [[_Python Interview|Interview map]] · [[Python Interview - Classes and Types|Next → Classes and Types]]
