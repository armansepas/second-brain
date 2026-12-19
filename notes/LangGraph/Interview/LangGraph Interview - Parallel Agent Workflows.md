---
type: interview
status: draft
sources: ["[[src 2026-12-16 fastapi and pydantic]]", "[[src 2026-12-16 langchain and langgraph]]", "[[src 2026-12-16 pgvector and rag services]]", "[[src 2026-12-16 python libraries]]", "[[src 2026-12-16 sqlalchemy and alembic]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, langgraph, interview]
topics: ["[[_LangGraph]]"]
lessons: ["[[LangGraph State and Nodes]]", "[[LangGraph Parallel Specialists]]", "[[LangGraph Persistence and Recovery]]", "[[LangGraph Answer Assembly]]"]
questions: 12
---

# LangGraph Interview - Parallel Agent Workflows

> [!abstract] Parallel Agent Workflows in the Runbook Assistant. Start with [[LangGraph State and Nodes]]. Answer aloud, then check the explanation.

> [!ai] Verification
> The questions use the linked lessons’ examples and recorded versions. The design prompts are hypothetical.


## Easy

### Q1 · easy · What does a graph node return?

> [!success]- Answer
> **Short answer** — Updates to the state.
>
> **Why** — Downstream nodes consume the resulting values.
>
> **Learn it** — [[LangGraph State and Nodes#The pattern]]

### Q2 · easy · Which branches start together?

> [!success]- Answer
> **Short answer** — Research and operations.
>
> **Why** — START has an edge to each branch.
>
> **Learn it** — [[LangGraph Parallel Specialists#The pattern]]

### Q3 · easy · What identifies a series of saved graph checkpoints?

> [!success]- Answer
> **Short answer** — A thread identifier.
>
> **Why** — The checkpointer uses it to associate state with a workflow thread.
>
> **Learn it** — [[LangGraph Persistence and Recovery#The pattern]]

## Medium

### Q4 · medium · Which component validates the external question? #level/mid

> [!success]- Answer
> **Short answer** — The Pydantic Ask model.
>
> **Why** — A partial TypedDict annotation alone does not validate network input.
>
> **Learn it** — [[LangGraph State and Nodes#Follow one request]]

### Q5 · medium · Why is an empty live list useful when the user declines a status check? #level/mid

> [!success]- Answer
> **Short answer** — The join can read a predictable state key.
>
> **Why** — The branch returns before making any HTTP call.
>
> **Learn it** — [[LangGraph Parallel Specialists#Follow one request]]

### Q6 · medium · What does the user receive when only health data is available? #level/mid

> [!success]- Answer
> **Short answer** — A partial result.
>
> **Why** — This contract always expects runbook evidence.
>
> **Learn it** — [[LangGraph Answer Assembly#Follow one request]]

## Hard

### Q7 · hard · Why can two successful branches produce an invalid state update? #level/senior

> [!success]- Answer
> **Short answer** — They may both overwrite the same key in one step.
>
> **Why** — Separate their fields or define how to combine the updates.
>
> **Learn it** — [[LangGraph Parallel Specialists#Try it]]

### Q8 · hard · Why is a successful HTTP response insufficient for measuring coverage? #level/senior

> [!success]- Answer
> **Short answer** — The body can report partial or insufficient evidence.
>
> **Why** — Monitor the application outcome as well as the status.
>
> **Learn it** — [[LangGraph Answer Assembly#Try it]]

### Q9 · hard · Why does a restart preserve policy retrieval without preserving prior answers? #level/senior

> [!success]- Answer
> **Short answer** — The passages live in PostgreSQL.
>
> **Why** — The compiled graph does not use persistent checkpoints.
>
> **Learn it** — [[LangGraph Persistence and Recovery#Follow one request]]

## Expert

### Q10 · expert · When can parallelism reduce individual latency but hurt throughput? #level/senior

> [!success]- Answer
> **Short answer** — Both branches may demand downstream capacity simultaneously.
>
> **Why** — A saturated pool can force other requests to queue.
>
> **Learn it** — [[LangGraph Parallel Specialists#Design decision]]

### Q11 · expert · Why might a resumed review need to repeat a previously successful lookup? #level/senior

> [!success]- Answer
> **Short answer** — Live conditions may have changed during the pause.
>
> **Why** — Recheck the observation before treating it as current.
>
> **Learn it** — [[LangGraph Persistence and Recovery#Design decision]]

### Q12 · expert · How would you support questions about service health alone? #level/senior

> [!success]- Answer
> **Short answer** — Make required evidence explicit for each mode.
>
> **Why** — Compute completeness against those requirements and test every combination.
>
> **Learn it** — [[LangGraph Answer Assembly#Design decision]]

## Related

[[_LangGraph Interview]] · [[_LangGraph]]

> [!lesson-nav] LangGraph Interview · 1 of 1
> [[_LangGraph Interview|← Previous]] · [[_LangGraph Interview|Interview map]] · [[_Project Architectures|Next → Project Architectures]]
