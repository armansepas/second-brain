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
tags: [enriched, langchain, interview]
topics: ["[[_LangChain]]"]
lessons: ["[[LangChain Retrieval and Generation]]", "[[LangChain Splitting and Embeddings]]", "[[LangChain Agents and Tool Messages]]", "[[LangChain pgvector Retrieval]]", "[[LangChain Model Providers]]", "[[LangChain Evidence and Structured Output]]"]
questions: 12
---

# LangChain Interview - Retrieval and Evidence

> [!abstract] Retrieval and Evidence in the Runbook Assistant. Start with [[LangChain Retrieval and Generation]]. Answer aloud, then check the explanation.

> [!ai] Verification
> The questions use the linked lessons’ examples and recorded versions. The design prompts are hypothetical.


## Easy

### Q1 · easy · What does retrieval contribute at question time?

> [!success]- Answer
> **Short answer** — Relevant external evidence.
>
> **Why** — The model can use facts beyond what it learned during training.
>
> **Learn it** — [[LangChain Retrieval and Generation#The pattern]]

### Q2 · easy · Why split a long policy before indexing?

> [!success]- Answer
> **Short answer** — Smaller passages can be retrieved selectively.
>
> **Why** — The answer only needs relevant parts of the document.
>
> **Learn it** — [[LangChain Splitting and Embeddings#The pattern]]

### Q3 · easy · Which message carries the result of a lookup?

> [!success]- Answer
> **Short answer** — A ToolMessage.
>
> **Why** — The next model turn can use its observation.
>
> **Learn it** — [[LangChain Agents and Tool Messages#The pattern]]

## Medium

### Q4 · medium · Why can the same text query yield different tenant results? #level/mid

> [!success]- Answer
> **Short answer** — The SQL predicate restricts the candidate set.
>
> **Why** — Access is determined before the model sees any row.
>
> **Learn it** — [[LangChain pgvector Retrieval#Follow one request]]

### Q5 · medium · Which provider change lets the team reuse the existing lexical index? #level/mid

> [!success]- Answer
> **Short answer** — Switch only the chat model.
>
> **Why** — The existing document and question vectors still use the same representation.
>
> **Learn it** — [[LangChain Model Providers#Try it]]

### Q6 · medium · What if the provider returns fewer vectors than the number of passages? #level/mid

> [!success]- Answer
> **Short answer** — Strict pairing fails and the transaction rolls back.
>
> **Why** — A partial document must not appear complete.
>
> **Learn it** — [[LangChain Splitting and Embeddings#Follow one request]]

## Hard

### Q7 · hard · Does a request to call a tool once enforce that limit? #level/senior

> [!success]- Answer
> **Short answer** — No.
>
> **Why** — A model can propose more calls and a graph step can contain several requests.
>
> **Learn it** — [[LangChain Agents and Tool Messages#Design decision]]

### Q8 · hard · Why check both the reference and the quoted substring? #level/senior

> [!success]- Answer
> **Short answer** — A genuine reference can accompany invented text.
>
> **Why** — The check binds the quote to an observed source.
>
> **Learn it** — [[LangChain Evidence and Structured Output#Follow one request]]

### Q9 · hard · How would you choose an index for a growing tenant corpus? #level/senior

> [!success]- Answer
> **Short answer** — Benchmark against exact search.
>
> **Why** — Compare filtered recall and latency before switching to approximate search.
>
> **Learn it** — [[LangChain pgvector Retrieval#Design decision]]

## Expert

### Q10 · expert · How can post-filtering hashed matches still lose a relevant passage? #level/senior

> [!success]- Answer
> **Short answer** — Collisions can occupy the limited candidate window.
>
> **Why** — Rejecting them afterward cannot recover a displaced row.
>
> **Learn it** — [[LangChain pgvector Retrieval#Follow one request]]

### Q11 · expert · How can a perfectly copied quotation still reverse a policy? #level/senior

> [!success]- Answer
> **Short answer** — It can exclude a nearby negation.
>
> **Why** — Review surrounding context and assess entailment independently.
>
> **Learn it** — [[LangChain Evidence and Structured Output#Design decision]]

### Q12 · expert · Can hosted chat expose private text when embeddings remain local? #level/senior

> [!success]- Answer
> **Short answer** — Yes.
>
> **Why** — Chat receives selected passages as context even if vector computation never left the machine.
>
> **Learn it** — [[LangChain Model Providers#Design decision]]

## Related

[[_LangChain Interview]] · [[_LangChain]]

> [!lesson-nav] LangChain Interview · 1 of 1
> [[_LangChain Interview|← Previous]] · [[_LangChain Interview|Interview map]] · [[_LangGraph|Next → LangGraph]]
