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
lessons: ["[[Python Paths and Atomic Files]]", "[[Python CSV and JSON Lines]]", "[[Python Exceptions and Context Managers]]", "[[Python Subprocesses and Exit Codes]]", "[[Python SQLite Transactions]]", "[[Python Logging and Diagnostics]]"]
questions: 12
---

# Python Interview - Files and Failures

> [!abstract] Files and Failures in the Job Board. Start with [[Python Paths and Atomic Files]]. Answer aloud, then check the explanation.

> [!ai] Verification
> The questions use the linked lessons’ examples and recorded versions. The design prompts are hypothetical.


## Easy

### Q1 · easy · What anchors a relative report path?

> [!success]- Answer
> **Short answer** — The working directory.
>
> **Why** — Launching the same script elsewhere can change its destination.
>
> **Learn it** — [[Python Paths and Atomic Files#The pattern]]

### Q2 · easy · What supplies keys for DictReader by default?

> [!success]- Answer
> **Short answer** — The first row.
>
> **Why** — Its fields become mapping keys for the following records.
>
> **Learn it** — [[Python CSV and JSON Lines#The pattern]]

### Q3 · easy · When does an exception handler run?

> [!success]- Answer
> **Short answer** — When a matching exception leaves the protected code.
>
> **Why** — Unmatched exceptions continue outward.
>
> **Learn it** — [[Python Exceptions and Context Managers#How it works]]

## Medium

### Q4 · medium · Why does API jobs arrive as one argument? #level/mid

> [!success]- Answer
> **Short answer** — The caller supplied one element in an argument sequence.
>
> **Why** — No shell split the space.
>
> **Learn it** — [[Python Subprocesses and Exit Codes#Run it]]

### Q5 · medium · Why did the second duplicate erase the earlier successful insert? #level/mid

> [!success]- Answer
> **Short answer** — Both writes belonged to one transaction.
>
> **Why** — The escaping exception caused rollback.
>
> **Learn it** — [[Python SQLite Transactions#Run it]]

### Q6 · medium · Can one valid input record occupy two lines? #level/mid

> [!success]- Answer
> **Short answer** — Yes.
>
> **Why** — CSV allows a quoted field to contain an embedded newline.
>
> **Learn it** — [[Python CSV and JSON Lines#Change one thing]]

## Hard

### Q7 · hard · Why keep staging files on the target filesystem? #level/senior

> [!success]- Answer
> **Short answer** — A move between filesystems can fail.
>
> **Why** — Same-filesystem replacement provides the intended visibility boundary.
>
> **Learn it** — [[Python Paths and Atomic Files#Where it breaks]]

### Q8 · hard · How can an importer return success while an exception is pending? #level/senior

> [!success]- Answer
> **Short answer** — A return in finally can suppress it.
>
> **Why** — Keep cleanup separate from successful return values.
>
> **Learn it** — [[Python Exceptions and Context Managers#Diagnose it in the Job Board]]

### Q9 · hard · Why can one warning be printed twice? #level/senior

> [!success]- Answer
> **Short answer** — Both child and parent handlers can process it.
>
> **Why** — Propagation passes records up the hierarchy.
>
> **Learn it** — [[Python Logging and Diagnostics#Where it breaks]]

## Expert

### Q10 · expert · How can handling an integrity error preserve half a batch? #level/senior

> [!success]- Answer
> **Short answer** — The context sees a normal exit.
>
> **Why** — An earlier successful statement may be committed.
>
> **Learn it** — [[Python SQLite Transactions#Change one thing]]

### Q11 · expert · Why is capturing a huge child report risky even with a timeout? #level/senior

> [!success]- Answer
> **Short answer** — Captured output accumulates in memory.
>
> **Why** — Redirect large streams to bounded storage.
>
> **Learn it** — [[Python Subprocesses and Exit Codes#Where it breaks]]

### Q12 · expert · Does replacing a file atomically prevent lost concurrent edits? #level/senior

> [!success]- Answer
> **Short answer** — No.
>
> **Why** — Independent complete writers can still replace one another’s work.
>
> **Learn it** — [[Python Paths and Atomic Files#Where it breaks]]

## Related

[[_Python Interview]] · [[_Python]]

> [!lesson-nav] Python Interview · 6 of 10
> [[Python Interview - Iteration and Algorithms|← Previous]] · [[_Python Interview|Interview map]] · [[Python Interview - Concurrency|Next → Concurrency]]
