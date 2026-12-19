---
type: howto
status: draft
sources: ["[[src 2026-12-16 langchain and langgraph]]", "[[src 2026-12-16 pgvector and rag services]]", "[[src 2026-12-16 fastapi and pydantic]]", "[[src 2026-12-16 sqlalchemy and alembic]]", "[[src 2026-12-16 python libraries]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, langgraph]
---

# LangGraph Parallel Specialists

> [!abstract] A status call takes time. Start it alongside runbook retrieval and wait for both before writing one answer.[^1]

## The pattern

Two outgoing edges from START schedule both branches in the same graph step. A list of source nodes on the edge to combine expresses a barrier. Both branches must finish. With no explicit reducer a state key normally accepts a single update per step.[^1]

```mermaid
flowchart LR
  A["START"] --> B["Runbook specialist"] --> D["Join both updates"]
  A --> C["Status specialist or empty list"] --> D
  D --> E["Compose and validate"] --> F["END"]
```
*Both branches publish one result even when status is disabled.*[^1]

## Follow one request

From `app/workflow.py` in the local lab[^1]

```python
    graph = StateGraph(State)
    graph.add_node("research", research)
    graph.add_node("operations", operations)
    graph.add_node("combine", combine)
    graph.add_edge(START, "research")
    graph.add_edge(START, "operations")
    graph.add_edge(["research", "operations"], "combine")
    graph.add_edge("combine", END)
    return graph.compile()
```

Research writes docs and operations writes live. No shared list needs concurrent mutation. If include_status is false, operations returns immediately with an empty list before creating its agent. Combine always presents document evidence first regardless of completion order.

## Try it #level/mid

Run the workflow with status enabled, then disabled. Check the status service log. Next make operations write docs as well. The two parallel updates compete for the same key. Restore distinct names or define an explicit reducer and deterministic ordering if multiple producers are intended.

## Design decision #level/senior

> [!ai] In this application
> When both branches are required, elapsed time includes the slower branch plus combination and overhead. Parallelism may reduce latency but increases simultaneous downstream demand. Separate sessions and cap concurrency before growing the number of specialists.

> [!ai] Tested example · 2026-12-16
> The Runbook Assistant uses Python 3.15.3, LangChain 1.7.0 and LangGraph 1.3.3. Local tests used scripted chat and lexical vectors. Hosted model behavior and the suggested design exercises remain unverified.

## Check yourself

> [!question]- Why use a list of source nodes?
> It explicitly waits for both named branches.

> [!question]- Does disabling status skip the graph node?
> The node still runs but exits before the agent and HTTP call.

## Related

[[LangGraph State and Nodes]] · [[Python Async with asyncio]] · [[FastAPI RAG Local Lab]] · [[_LangGraph]]

[^1]: [[src 2026-12-16 langchain and langgraph]] · [[src 2026-12-16 pgvector and rag services]] · [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — LangGraph use-graph-api parallel execution and reducers.

> [!lesson-nav] LangGraph · 2 of 5
> [[LangGraph State and Nodes|← Previous]] · [[_LangGraph|Topic map]] · [[LangGraph Answer Assembly|Next → Answer Assembly]]
