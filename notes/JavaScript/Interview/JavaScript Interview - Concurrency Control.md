---
type: interview
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
topics: ["[[JavaScript Concurrency and Backpressure]]", "[[JavaScript P Limit and Task Queues]]", "[[JavaScript Lodash and Native Utilities]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, interview]
---

# JavaScript Interview - Concurrency Control

> [!abstract] Practice aloud
> Give a direct answer, explain the behavior and offer one test that would expose a mistake. Open the answer only after committing to a prediction.

> [!ai] Verified on 2026-12-15
> The linked lesson exercises ran on Node 26.15.0 and passed strict JavaScript checks with TypeScript 7.0.2. Browser compatibility is documented separately in [[JavaScript What Is New]].

## Easy

### Q1 · easy · Why does Promise.all not limit concurrency?

> [!success]- Answer
> It observes its inputs. Work usually starts when the async functions are called during mapping.
>
> **Learn it** · [[JavaScript Concurrency and Backpressure#Design and behavior]]

### Q2 · easy · What should be passed to the limiter?

> [!success]- Answer
> Pass a function that starts work when admitted. An already running promise cannot be unstarted.
>
> **Learn it** · [[JavaScript P Limit and Task Queues#Design and behavior]]

### Q3 · easy · Which interaction suits debounce?

> [!success]- Answer
> A search should often wait for a quiet period. Debounce coalesces a burst and forwards the latest arguments.
>
> **Learn it** · [[JavaScript Lodash and Native Utilities#Design and behavior]]

## Medium

### Q4 · medium · How can a worker pool preserve input order when calls finish out of order? #level/mid

> [!success]- Answer
> Record each result at the claimed input index. Completing out of order no longer changes output position.
>
> **Learn it** · [[JavaScript Concurrency and Backpressure#How can a worker pool preserve input order when calls finish out of order?]]

### Q5 · medium · What does p-limit clearQueue do to an active request? #level/mid

> [!success]- Answer
> It discards work waiting for admission. Active operations keep running and need their own cancellation mechanism.
>
> **Learn it** · [[JavaScript P Limit and Task Queues#What does p-limit clearQueue do to an active request?]]

### Q6 · medium · Why create one debounced wrapper for a whole stream of input events? #level/mid

> [!success]- Answer
> The timer belongs to the wrapper. Recreating it per event leaves independent timers alive.
>
> **Learn it** · [[JavaScript Lodash and Native Utilities#Why create one debounced wrapper for a whole stream of input events?]]

## Hard

### Q7 · hard · Why can async workers in one agent safely claim a shared index with next++ before awaiting? #level/senior

> [!success]- Answer
> A single agent runs the check and increment without an await between them. Moving a yield into that gap can give multiple workers the same index.
>
> **Learn it** · [[JavaScript Concurrency and Backpressure#What can break]]

### Q8 · hard · Why enable rejectOnClear? #level/senior

> [!success]- Answer
> In this version the default can leave returned promises for discarded jobs unsettled. Opt into rejection when callers await those promises.
>
> **Learn it** · [[JavaScript P Limit and Task Queues#What can break]]

### Q9 · hard · Does Lodash debounce cancellation stop a request already in flight? #level/senior

> [!success]- Answer
> Cancel prevents a pending delayed invocation. Already-started work needs its own AbortSignal and a stale-result guard.
>
> **Learn it** · [[JavaScript Lodash and Native Utilities#What can break]]

## Expert

### Q10 · expert · Can a concurrency limit prevent overload by itself? #level/senior

> [!success]- Answer
> Fast completions can still exceed a per-second quota. An unbounded waiting queue can still exhaust memory. Control rate and admission separately.
>
> **Learn it** · [[JavaScript Concurrency and Backpressure#What can break]]

### Q11 · expert · How can a limiter deadlock? #level/senior

> [!success]- Answer
> A running task holding the only slot can await another task queued on the same limiter. Release the slot before nesting work or use a separate appropriate budget.
>
> **Learn it** · [[JavaScript P Limit and Task Queues#What can break]]

### Q12 · expert · With both edges enabled, does one Lodash debounce call invoke twice? #level/senior

> [!success]- Answer
> With both enabled, Lodash invokes on the trailing edge only when more than one call occurred in the wait interval. Test a single event as well as a burst.
>
> **Learn it** · [[JavaScript Lodash and Native Utilities#What can break]]

## Related

[[JavaScript Concurrency and Backpressure]] · [[JavaScript P Limit and Task Queues]] · [[JavaScript Lodash and Native Utilities]] · [[_JavaScript Interview|Interview bank]]

> [!lesson-nav] JavaScript Interview · 11 of 17
> [[JavaScript Interview - Network Requests|← Previous]] · [[_JavaScript Interview|Interview map]] · [[JavaScript Interview - Performance and Workers|Next → Performance and Workers]]
