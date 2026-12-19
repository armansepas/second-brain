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

# LangGraph State and Nodes

> [!abstract] Two specialists work on one question. Give them a shared request and separate places to put their findings.[^1]

## The pattern

StateGraph describes a workflow. State names the information available between steps. A node is a function that consumes state and returns updates. Edges determine where work goes next. Compile the builder before invoking it.[^1]

## Follow one request

From `app/workflow.py` in the local lab[^1]

```python
class State(TypedDict, total=False):
    tenant: str
    request: Ask
    docs: list[Evidence]
    live: list[Evidence]
    answer: Answer
```

The API supplies tenant and request. Research produces docs. Operations produces live. Combine creates answer. TypedDict with total=False allows intermediate states to omit keys. It does not validate incoming HTTP traffic. The Pydantic Ask model performs that job.

## Try it #level/mid

Trace each key from assignment to read in the complete file below. Remove the empty live update in the disabled path and return an empty dictionary instead. Combine then reads a missing key. Restore an explicit empty list.

## Design decision #level/senior

> [!ai] In this application
> Keep user input and trusted context separate. Avoid storing a live database session or HTTP client in graph state. The workflow factory captures shared resources and each lookup obtains its own session. This also keeps runtime handles separate from values one might later checkpoint.

## Complete implementation

> [!example]- `app/workflow.py` · complete file
> ```python
> import json
> from typing import TypedDict
>
> import httpx
> from langchain_core.embeddings import Embeddings
> from langchain_core.tools import tool
> from langgraph.graph import END, START, StateGraph
> from pydantic import ValidationError
>
> from app.agents import specialist
> from app.contracts import Answer, Ask, Evidence, Status
> from app.storage import Factory, search
> from app.synthesis import summarize
>
>
> class State(TypedDict, total=False):
>     tenant: str
>     request: Ask
>     docs: list[Evidence]
>     live: list[Evidence]
>     answer: Answer
>
>
> def workflow(
>     factory: Factory,
>     client: httpx.AsyncClient,
>     embeddings: Embeddings,
>     space: str,
>     model: str | None,
> ):
>     async def research(state: State) -> dict[str, list[Evidence]]:
>         question = state["request"].question
>
>         @tool
>         async def runbook_search() -> str:
>             """Find relevant private runbook passages for this request."""
>             hits = await search(factory, state["tenant"], question, embeddings, space)
>             return json.dumps([hit.model_dump() for hit in hits])
>
>         return {"docs": await specialist(runbook_search, question, model)}
>
>     async def operations(state: State) -> dict[str, list[Evidence]]:
>         if not state["request"].include_status:
>             return {"live": []}
>
>         @tool
>         async def service_status() -> str:
>             """Read the public service health and observation time."""
>             try:
>                 response = await client.get("/status")
>                 response.raise_for_status()
>                 health = Status.model_validate_json(response.content)
>             except httpx.HTTPError, ValidationError:
>                 return "[]"
>             item = Evidence(
>                 ref="service:status",
>                 title="Service monitor",
>                 text=f"{health.state} at {health.checked_at}",
>             )
>             return json.dumps([item.model_dump()])
>
>         return {
>             "live": await specialist(service_status, state["request"].question, model)
>         }
>
>     async def combine(state: State) -> dict[str, Answer]:
>         warnings = []
>         if not state["docs"]:
>             warnings.append("No supported runbook excerpt")
>         if state["request"].include_status and not state["live"]:
>             warnings.append("No verified status observation")
>         items = state["docs"] + state["live"]
>         text, generated = await summarize(state["request"].question, items, model)
>         if model and items and not generated:
>             warnings.append("Citation check failed. Showing excerpts.")
>         return {
>             "answer": Answer(
>                 outcome="insufficient"
>                 if not items
>                 else "partial"
>                 if warnings
>                 else "answered",
>                 answer=text,
>                 citations=items,
>                 warnings=warnings,
>             )
>         }
>
>     graph = StateGraph(State)
>     graph.add_node("research", research)
>     graph.add_node("operations", operations)
>     graph.add_node("combine", combine)
>     graph.add_edge(START, "research")
>     graph.add_edge(START, "operations")
>     graph.add_edge(["research", "operations"], "combine")
>     graph.add_edge("combine", END)
>     return graph.compile()
> ```

> [!ai] Tested example · 2026-12-16
> The Runbook Assistant uses Python 3.15.3, LangChain 1.7.0 and LangGraph 1.3.3. Local tests used scripted chat and lexical vectors. Hosted model behavior and the suggested design exercises remain unverified.

## Check yourself

> [!question]- What is passed to ainvoke?
> The initial tenant and validated question.

> [!question]- Why can a typed graph still raise KeyError?
> A partial state annotation permits keys that have not yet been written.

## Related

[[Python Type Hints and Type Checkers]] · [[LangGraph Parallel Specialists]] · [[FastAPI RAG Local Lab]] · [[_LangGraph]]

[^1]: [[src 2026-12-16 langchain and langgraph]] · [[src 2026-12-16 pgvector and rag services]] · [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — LangGraph Graph API, state, nodes, compilation and partial updates.

> [!lesson-nav] LangGraph · 1 of 5
> [[_LangGraph|← Previous]] · [[_LangGraph|Topic map]] · [[LangGraph Parallel Specialists|Next → Parallel Specialists]]
