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
tags: [enriched, langchain]
---

# LangChain Retrieval and Generation

> [!abstract] A customer asks when a refund expires and whether support is healthy. One fact lives in a private policy. The other can change while you read it.[^1]

## The pattern

Retrieval-augmented generation (RAG) supplies external evidence when answering. Indexing prepares the documents ahead of time. Retrieval chooses a small relevant subset for this question. Generation uses the selected evidence to compose the reply. Each stage can fail independently.[^1]

```mermaid
flowchart TB
  A["Upload"] --> B["Split and embed"] --> C["Tenant index"]
  D["Question"] --> E["Search"]
  C --> E --> F["Verified excerpts"] --> G["Answer"]
```
*The document path and question path meet at retrieval.*[^1]

## Follow one request

From `app/workflow.py` in the local lab[^1]

```python
    async def research(state: State) -> dict[str, list[Evidence]]:
        question = state["request"].question

        @tool
        async def runbook_search() -> str:
            """Find relevant private runbook passages for this request."""
            hits = await search(factory, state["tenant"], question, embeddings, space)
            return json.dumps([hit.model_dump() for hit in hits])

        return {"docs": await specialist(runbook_search, question, model)}
```

The specialist gets one read-only tool. The application supplies the tenant and question. The model sees the hits as data. For Alice, a request containing refund retrieves the policy. For Bob the same request cannot use Alice’s documents.

## Try it #level/mid

Run demo.py. Compare the citations arrays. Then ask about seahorses with include_status false. Expect insufficient. For the same question with status enabled the monitor can still contribute a partial answer.

## Design decision #level/senior

> [!ai] In this application
> Use a direct lookup when the query and destination are known. The example deliberately keeps tool selection narrow for learning. For a high-volume FAQ, measure a fixed retrieve-then-answer pipeline against this more expensive design. Keep the separate status branch only when the user asks for fresh service data.

> [!ai] Tested example · 2026-12-16
> The Runbook Assistant uses Python 3.15.3, LangChain 1.7.0 and LangGraph 1.3.3. Local tests used scripted chat and lexical vectors. Hosted model behavior and the suggested design exercises remain unverified.

## Check yourself

> [!question]- When do documents enter the index?
> During upload, before a later question is submitted.

> [!question]- How could a fluent answer still be wrong?
> The source may be stale, retrieval may miss the right paragraph or generation may misrepresent the evidence.

## Related

[[LangChain Splitting and Embeddings]] · [[LangGraph Parallel Specialists]] · [[FastAPI RAG Local Lab]] · [[_LangChain]]

[^1]: [[src 2026-12-16 langchain and langgraph]] · [[src 2026-12-16 pgvector and rag services]] · [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — retrieval guide, custom workflows and the local research node.

> [!lesson-nav] LangChain · 1 of 7
> [[_LangChain|← Previous]] · [[_LangChain|Topic map]] · [[LangChain Splitting and Embeddings|Next → Splitting and Embeddings]]
