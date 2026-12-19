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

# LangChain Model Providers

> [!abstract] Start with predictable local evidence. Turn on semantic retrieval and language generation independently so you can tell which change improved the answer.[^1]

## The pattern

A chat model consumes messages and may request tools. An embedding model converts text into vectors. The two interfaces have separate jobs and separate cost and privacy implications. The default lab uses neither hosted service.[^1]

## Follow one request

From `app/main.py` in the local lab[^1]

```python
    embeddings: Embeddings = (
        OpenAIEmbeddings(
            model=config.embedding_model,
            dimensions=DIM,
            timeout=12,
            max_retries=0,
        )
        if config.embedding_model
        else WordBuckets()
    )
    space = (
        f"openai:{config.embedding_model}:{DIM}:v1"
        if config.embedding_model
        else "words:256:v1"
    )
    graph = workflow(factory, client, embeddings, space, config.chat_model)
```

WordBuckets marks SHA-256-derived positions for input words. It is lexical and has collisions. ScriptedChat deterministically selects the first hit. To exercise hosted models, supply OPENAI_API_KEY securely to the API process, set RAG_CHAT_MODEL to a tool-calling, structured-output capable model and optionally RAG_EMBEDDING_MODEL to text-embedding-3-large with 256 dimensions. Restart the API. Use only data approved for that provider.

## Try it #level/mid

First enable only chat. The existing lexical index remains usable. Next enable embeddings and upload again. The space key has changed, so old rows are intentionally absent. Compare refund with a paraphrase such as reimbursement. Measure retrieval before judging generated prose.

## Design decision #level/senior

> [!ai] In this application
> The hosted chat path sends the question and selected context outside the local service. Hosted embeddings send document chunks and query text. Use synthetic data for the first run. Evaluate latency, cost, retention requirements and model compatibility before authorizing sensitive documents. Unset both RAG model variables and restart for the offline path.

> [!ai] Tested example · 2026-12-16
> The Runbook Assistant uses Python 3.15.3, LangChain 1.7.0 and LangGraph 1.3.3. Local tests used scripted chat and lexical vectors. Hosted model behavior and the suggested design exercises remain unverified.

## Check yourself

> [!question]- Which change requires reindexing?
> Changing the embedding space or chunking policy.

> [!question]- Does the lexical fixture demonstrate semantic similarity?
> No. It tests pipeline mechanics and word overlap.

## Related

[[LangChain Splitting and Embeddings]] · [[FastAPI RAG Evaluation]] · [[FastAPI RAG Local Lab]] · [[_LangChain]]

[^1]: [[src 2026-12-16 langchain and langgraph]] · [[src 2026-12-16 pgvector and rag services]] · [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — LangChain OpenAI chat and embedding integrations, backend configuration.

> [!lesson-nav] LangChain · 6 of 7
> [[LangChain Evidence and Structured Output|← Previous]] · [[_LangChain|Topic map]] · [[LangChain What Is New|Next → What Is New]]
