---
type: interview
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
topics: ["[[JavaScript Event Loop]]", "[[JavaScript Promises and Async Await]]", "[[JavaScript Error Handling]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, interview]
---

# JavaScript Interview - Promises and the Event Loop

> [!abstract] Practice aloud
> Give a direct answer, explain the behavior and offer one test that would expose a mistake. Open the answer only after committing to a prediction.

> [!ai] Verified on 2026-12-15
> The linked lesson exercises ran on Node 26.15.0 and passed strict JavaScript checks with TypeScript 7.0.2. Browser compatibility is documented separately in [[JavaScript What Is New]].

## Easy

### Q1 · easy · Can a timer interrupt a filter loop?

> [!success]- Answer
> A synchronous task runs to completion. A timer delay is a threshold for eligibility, not a deadline.
>
> **Learn it** · [[JavaScript Event Loop#Review exercise]]

### Q2 · easy · Which combinator waits for every outcome?

> [!success]- Answer
> allSettled fulfills with ordered status records, carrying value for success and reason for failure.
>
> **Learn it** · [[JavaScript Promises and Async Await#Review exercise]]

### Q3 · easy · Why retain cause?

> [!success]- Answer
> A higher-level error gives operation context. Its cause preserves the lower-level failure for diagnostics.
>
> **Learn it** · [[JavaScript Error Handling#Review exercise]]

## Medium

### Q4 · medium · Why did a microtask beat nextTick? #level/mid

> [!success]- Answer
> At ESM top level the microtask queue is already draining. Execution context matters when predicting the order.
>
> **Learn it** · [[JavaScript Event Loop#Why did a microtask beat nextTick?]]

### Q5 · medium · What happens if the fastest replica fails? #level/mid

> [!success]- Answer
> race adopts that failure. any waits for a fulfillment and rejects with AggregateError only when all inputs reject.
>
> **Learn it** · [[JavaScript Promises and Async Await#What happens if the fastest replica fails?]]

### Q6 · medium · Can a catch assume an Error instance? #level/mid

> [!success]- Answer
> JavaScript permits throwing arbitrary values. Narrow before reading message or cause and preserve unexpected values.
>
> **Learn it** · [[JavaScript Error Handling#Can a catch assume an Error instance?]]

## Hard

### Q7 · hard · Why does await on a resolved promise fail to unblock painting? #level/senior

> [!success]- Answer
> The continuation joins the microtask queue. Repeated microtasks can delay the next task and rendering opportunity.
>
> **Learn it** · [[JavaScript Event Loop#What can break]]

### Q8 · hard · Does a winner stop the remaining HTTP work? #level/senior

> [!success]- Answer
> Settlement does not cancel the other operations. Give each loser an abort signal if its work can be abandoned.
>
> **Learn it** · [[JavaScript Promises and Async Await#What can break]]

### Q9 · hard · Why avoid returning from finally? #level/senior

> [!success]- Answer
> An abrupt completion in finally overrides a pending return or throw. A cleanup return can silently convert failure into success.
>
> **Learn it** · [[JavaScript Error Handling#What can break]]

## Expert

### Q10 · expert · Is setImmediate always earlier than a zero timer? #level/senior

> [!success]- Answer
> At Node top level their relative order is unreliable. When both are scheduled inside an I/O callback, the immediate runs in the following check phase before the timer.
>
> **Learn it** · [[JavaScript Event Loop#What can break]]

### Q11 · expert · Compare all, allSettled, any and race on empty input. #level/senior

> [!success]- Answer
> all and allSettled fulfill with empty arrays. any rejects and race stays pending indefinitely. Handle the empty set before waiting for a winner.
>
> **Learn it** · [[JavaScript Promises and Async Await#What can break]]

### Q12 · expert · How do multiple cleanup failures differ from independent failures? #level/senior

> [!success]- Answer
> Explicit resource disposal can chain SuppressedError objects as cleanup failures replace pending errors. AggregateError groups peer failures such as rejected replicas.
>
> **Learn it** · [[JavaScript Error Handling#What can break]]

## Related

[[JavaScript Event Loop]] · [[JavaScript Promises and Async Await]] · [[JavaScript Error Handling]] · [[_JavaScript Interview|Interview bank]]

> [!lesson-nav] JavaScript Interview · 9 of 17
> [[JavaScript Interview - Time and Scheduling|← Previous]] · [[_JavaScript Interview|Interview map]] · [[JavaScript Interview - Network Requests|Next → Network Requests]]
