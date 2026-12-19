---
type: map
status: draft
sources: ["[[src 2026-12-16 langchain and langgraph]]", "[[src 2026-12-16 pgvector and rag services]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: ["LangChain"]
tags: [enriched, langchain]
---

# LangChain

> [!abstract] Follow a support question from private source text to a cited reply. Begin in [[FastAPI RAG Local Lab]] and keep the model settings unset for your first pass.

## The journey

```mermaid
flowchart TB
  A["LangChain Retrieval and Generation"] --> B["LangChain Splitting and Embeddings"] --> C["LangChain pgvector Retrieval"] --> D["LangChain Agents and Tool Messages"] --> E["LangChain Evidence and Structured Output"] --> F["LangChain Model Providers"]
  class A,B,C,D,E,F internal-link
```
*Select any step to open that lesson.*

## Reading order

1. [[LangChain Retrieval and Generation]] · A customer asks when a refund expires and whether support is healthy. One fact lives in a private policy. The other can change while you read it.
2. [[LangChain Splitting and Embeddings]] · A handbook can be larger than the model context. Split it into passages small enough to retrieve but large enough to preserve meaning.
3. [[LangChain pgvector Retrieval]] · A customer must never receive a different organization’s policy. Make tenant membership and embedding compatibility part of the search itself.
4. [[LangChain Agents and Tool Messages]] · The support agent needs a controlled way to inspect a runbook. Follow the exchange until a tool result becomes a proposed quote.
5. [[LangChain Evidence and Structured Output]] · An agent invents a plausible refund period and attaches a real source ID. Check its proposed quotation against the tool results before composing a reply.
6. [[LangChain Model Providers]] · Start with predictable local evidence. Turn on semantic retrieval and language generation independently so you can tell which change improved the answer.

## Practice

| Kind | Note | Trains |
|---|---|---|
| Interview | [[_LangChain Interview\|LangChain questions]] | 12 questions, easy → expert |

Start with [[LangChain Interview - Retrieval and Evidence#Easy|the first three]], then try [[LangChain Interview - Retrieval and Evidence#Medium|applied questions]] and [[LangChain Interview - Retrieval and Evidence#Expert|design trade-offs]].

Upload one policy, retrieve it as its owner and inspect the result as another tenant. Explain why checking a quote and verifying a claim require different tests.

## Coverage

2026-12-16 · LangChain 1.7.0 · [[LangChain What Is New]] · [[src 2026-12-16 langchain and langgraph]]. This path covers the Runbook Assistant. It leaves production identity, hosted model evaluation and durable conversation storage as design exercises.

> [!lesson-nav] LangChain
> [[FastAPI Interview - RAG Services|← Previous]] · [[index|All topics]] · [[LangChain Retrieval and Generation|Next → Retrieval and Generation]]
