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
aliases: ["LangGraph"]
tags: [enriched, langgraph]
---

# LangGraph

> [!abstract] Coordinate the two specialists from [[_LangChain|LangChain]]. Use the graph as the execution plan for [[FastAPI RAG Local Lab]].

## The journey

```mermaid
flowchart TB
  A["LangGraph State and Nodes"] --> B["LangGraph Parallel Specialists"] --> C["LangGraph Answer Assembly"] --> D["LangGraph Persistence and Recovery"]
  class A,B,C,D internal-link
```
*Select any step to open that lesson.*

## Reading order

1. [[LangGraph State and Nodes]] · Two specialists work on one question. Give them a shared request and separate places to put their findings.
2. [[LangGraph Parallel Specialists]] · A status call takes time. Start it alongside runbook retrieval and wait for both before writing one answer.
3. [[LangGraph Answer Assembly]] · A valid status observation cannot answer a missing policy question. Preserve partial evidence without claiming the entire task succeeded.
4. [[LangGraph Persistence and Recovery]] · A user closes the browser during a question. Decide whether repeating the request or resuming a saved workflow is appropriate.

## Practice

| Kind | Note | Trains |
|---|---|---|
| Interview | [[_LangGraph Interview\|LangGraph questions]] | 12 questions, easy → expert |

Start with [[LangGraph Interview - Parallel Agent Workflows#Easy|the first three]], then try [[LangGraph Interview - Parallel Agent Workflows#Medium|applied questions]] and [[LangGraph Interview - Parallel Agent Workflows#Expert|design trade-offs]].

Predict both branch outputs before running demo.py. Stop the status process, preserve the document answer and explain which data survives an API restart.

## Coverage

2026-12-16 · LangGraph 1.3.3 · [[LangGraph What Is New]] · [[src 2026-12-16 langchain and langgraph]]. This path covers the Runbook Assistant. It leaves production identity, hosted model evaluation and durable conversation storage as design exercises.

> [!lesson-nav] LangGraph
> [[LangChain Interview - Retrieval and Evidence|← Previous]] · [[index|All topics]] · [[LangGraph State and Nodes|Next → State and Nodes]]
