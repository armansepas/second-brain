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

# LangGraph Answer Assembly

> [!abstract] A valid status observation cannot answer a missing policy question. Preserve partial evidence without claiming the entire task succeeded.[^1]

## The pattern

The join is a deterministic policy boundary around the optional model call. It collects evidence, records missing sources and gives the response a machine-readable outcome. The caller can decide how to present missing information.[^1]

## Follow one request

From `app/workflow.py` in the local lab[^1]

```python
    async def combine(state: State) -> dict[str, Answer]:
        warnings = []
        if not state["docs"]:
            warnings.append("No supported runbook excerpt")
        if state["request"].include_status and not state["live"]:
            warnings.append("No verified status observation")
        items = state["docs"] + state["live"]
        text, generated = await summarize(state["request"].question, items, model)
        if model and items and not generated:
            warnings.append("Citation check failed. Showing excerpts.")
        return {
            "answer": Answer(
                outcome="insufficient"
                if not items
```

No items means insufficient. A document with the requested monitor missing is partial. A status observation alone is partial because this application always asks for policy evidence. A document alone is enough when status was optional and disabled. Invalid writer references trigger a warning and an excerpt fallback.

## Try it #level/mid

Compare test_flow and test_outage. Write down the status of the HTTP response and the outcome in its body separately. A successful HTTP exchange can return an incomplete business answer. Try a pure service-health question and identify why this policy still warns.

## Design decision #level/senior

> [!ai] In this application
> The lab intentionally treats every request as a runbook question. If you add a status-only mode, make required sources explicit in the input schema and compute completion against that set. Test all source combinations. An exception before the join is a separate failure and may abort the graph.

> [!ai] Tested example · 2026-12-16
> The Runbook Assistant uses Python 3.15.3, LangChain 1.7.0 and LangGraph 1.3.3. Local tests used scripted chat and lexical vectors. Hosted model behavior and the suggested design exercises remain unverified.

## Check yourself

> [!question]- What wins when evidence is empty and warnings exist?
> The insufficient branch is checked first.

> [!question]- When is a missing status observation acceptable?
> When the caller never requested the status source.

## Related

[[LangChain Evidence and Structured Output]] · [[FastAPI RAG Service Calls]] · [[FastAPI RAG Local Lab]] · [[_LangGraph]]

[^1]: [[src 2026-12-16 langchain and langgraph]] · [[src 2026-12-16 pgvector and rag services]] · [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — graph updates, structured output and application outcome policy.

> [!lesson-nav] LangGraph · 3 of 5
> [[LangGraph Parallel Specialists|← Previous]] · [[_LangGraph|Topic map]] · [[LangGraph Persistence and Recovery|Next → Persistence and Recovery]]
