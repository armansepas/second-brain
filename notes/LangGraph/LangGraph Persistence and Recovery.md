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

# LangGraph Persistence and Recovery

> [!abstract] A user closes the browser during a question. Decide whether repeating the request or resuming a saved workflow is appropriate.[^1]

## The pattern

A compiled graph can use a checkpointer to persist state across steps under a thread identifier. A store supports information outside one thread. The lab deliberately uses neither. Its PostgreSQL rows hold indexed evidence and Redis holds short-lived quotas.[^1]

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

The final compile call supplies no checkpointer. Starting a second ask runs a new workflow. It can find previously uploaded policy text because retrieval reads PostgreSQL. Earlier answers are absent from graph state. The second request consumes another quota slot.

## Try it #level/mid

Restart only the API, keeping both databases running. Repeat the same question. Then stop the monitor and ask again. Previously observed service health must not appear as fresh evidence. Inspect a partial result and distinguish it from a saved conversation.

## Design decision #level/senior

> [!ai] In this application
> For resumable reviews, authorize thread ownership before lookup, choose durable checkpoint storage and specify retention. Use stable operation IDs for side effects because replay may repeat a step. Keep historical citations associated with document revisions and recheck live facts after long pauses.

> [!ai] Tested example · 2026-12-16
> The Runbook Assistant uses Python 3.15.3, LangChain 1.7.0 and LangGraph 1.3.3. Local tests used scripted chat and lexical vectors. Hosted model behavior and the suggested design exercises remain unverified.

## Check yourself

> [!question]- Does a persistent vector index create conversation memory?
> No. It stores source passages independently of workflow checkpoints.

> [!question]- Why avoid trusting a caller-supplied thread ID alone?
> A thread identifier does not establish permission to read the saved state.

## Related

[[LangGraph Parallel Specialists]] · [[FastAPI Outbox Worker]] · [[FastAPI RAG Local Lab]] · [[_LangGraph]]

[^1]: [[src 2026-12-16 langchain and langgraph]] · [[src 2026-12-16 pgvector and rag services]] · [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — LangGraph persistence, threads, stores and graph compilation.

> [!lesson-nav] LangGraph · 4 of 5
> [[LangGraph Answer Assembly|← Previous]] · [[_LangGraph|Topic map]] · [[LangGraph What Is New|Next → What Is New]]
