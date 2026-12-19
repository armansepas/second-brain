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
lessons: ["[[Python Async with asyncio]]", "[[Python Threads Processes and Interpreters]]", "[[Python Async Queues and Backpressure]]"]
questions: 12
---

# Python Interview - Concurrency

> [!abstract] Concurrency in the Job Board. Start with [[Python Async with asyncio]]. Answer aloud, then check the explanation.

> [!ai] Verification
> The questions use the linked lessons’ examples and recorded versions. The design prompts are hypothetical.


## Easy

### Q1 · easy · What does calling an async function initially produce?

> [!success]- Answer
> **Short answer** — A coroutine object.
>
> **Why** — It needs to be awaited or scheduled.
>
> **Learn it** — [[Python Async with asyncio#How it works]]

### Q2 · easy · What is a future used for?

> [!success]- Answer
> **Short answer** — It represents eventual completion.
>
> **Why** — Retrieving its result can also surface an exception.
>
> **Learn it** — [[Python Threads Processes and Interpreters#The pattern]]

### Q3 · easy · What happens to an awaited put on a full bounded queue?

> [!success]- Answer
> **Short answer** — The producer suspends.
>
> **Why** — It resumes when capacity becomes available.
>
> **Learn it** — [[Python Async Queues and Backpressure#The pattern]]

## Medium

### Q4 · medium · Why does the pool example sort completed results? #level/mid

> [!success]- Answer
> **Short answer** — Completion order can vary.
>
> **Why** — Sorting makes this check independent of scheduling.
>
> **Learn it** — [[Python Threads Processes and Interpreters#Run it]]

### Q5 · medium · Why acknowledge a stop marker? #level/mid

> [!success]- Answer
> **Short answer** — It was retrieved like any other item.
>
> **Why** — The unfinished count includes it.
>
> **Learn it** — [[Python Async Queues and Backpressure#Run it]]

### Q6 · medium · Where should a blocking library call go in an async importer? #level/mid

> [!success]- Answer
> **Short answer** — Offload blocking I/O to a thread.
>
> **Why** — Running it directly can stall the event loop.
>
> **Learn it** — [[Python Async with asyncio#How it works]]

## Hard

### Q7 · hard · How can join finish while the task group still hangs? #level/senior

> [!success]- Answer
> **Short answer** — Another consumer can still await a stop marker.
>
> **Why** — Queue accounting and worker termination are distinct.
>
> **Learn it** — [[Python Async Queues and Backpressure#Change one thing]]

### Q8 · hard · Why can ten permitted downloads consume memory for a million jobs? #level/senior

> [!success]- Answer
> **Short answer** — The semaphore bounds entry.
>
> **Why** — It cannot prevent allocation of every waiting task.
>
> **Learn it** — [[Python Async with asyncio#Diagnose it in the Job Board]]

### Q9 · hard · Why might moving to processes break a local callable? #level/senior

> [!success]- Answer
> **Short answer** — Submission crosses a serialization boundary.
>
> **Why** — Use an importable top-level function with serializable arguments.
>
> **Learn it** — [[Python Threads Processes and Interpreters#Change one thing]]

## Expert

### Q10 · expert · Does an acknowledged job prove that its output is durable? #level/senior

> [!success]- Answer
> **Short answer** — No.
>
> **Why** — Accounting can finish in finally even after a write fails.
>
> **Learn it** — [[Python Async Queues and Backpressure#Where it breaks]]

### Q11 · expert · How can workers deadlock without explicit locks? #level/senior

> [!success]- Answer
> **Short answer** — Every slot can wait for another queued future.
>
> **Why** — No free worker remains to execute the dependency.
>
> **Learn it** — [[Python Threads Processes and Interpreters#Where it breaks]]

### Q12 · expert · Is queue capacity the maximum number of in-flight items? #level/senior

> [!success]- Answer
> **Short answer** — No.
>
> **Why** — Consumers may each hold an item outside the queue.
>
> **Learn it** — [[Python Async Queues and Backpressure#Where it breaks]]

## Related

[[_Python Interview]] · [[_Python]]

> [!lesson-nav] Python Interview · 7 of 10
> [[Python Interview - Files and Failures|← Previous]] · [[_Python Interview|Interview map]] · [[Python Interview - Packaging and Quality|Next → Packaging and Quality]]
