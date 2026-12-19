---
type: howto
status: draft
sources: ["[[src 2026-12-16 langchain and langgraph]]", "[[src 2026-12-16 pgvector and rag services]]", "[[src 2026-12-16 fastapi and pydantic]]", "[[src 2026-12-16 sqlalchemy and alembic]]", "[[src 2026-12-16 python libraries]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-01-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior]
aliases: []
tags: [enriched, langgraph]
---

# LangGraph What Is New

> [!abstract] LangGraph 1.3.3 is the first Runbook Assistant baseline, checked December 16, 2026.[^1]

## Release impact

The December 12 release deprecates v3 event streaming and stops an async run after a failed save. The 1.3 series also raises the floor to Python 3.11. Upgrade the interpreter before moving a 3.10 worker to this series. The lab compiles without a checkpointer, so it exercises graph invocation but cannot demonstrate the save failure fix. [Tagged changes](https://github.com/langchain-ai/langgraph/releases/tag/1.3.3).[^1]

## Compatibility check

Use [[LangGraph Persistence and Recovery]]. Run the six tests against the candidate lock and compare the two-tenant demo before adopting another release.

## History

- 2026-12-16 · 1.3.3. Compare the next tag with this baseline and the [Python changelog](https://docs.langchain.com/oss/python/releases/changelog).

> [!ai] Tested example · 2026-12-16
> The Runbook Assistant uses Python 3.15.3, LangChain 1.7.0 and LangGraph 1.3.3. Local tests used scripted chat and lexical vectors. Hosted model behavior and the suggested design exercises remain unverified.

## Check yourself

> [!question]- Which interface does the lab call?
> It awaits ainvoke and reads the final state.

> [!question]- Does this test event consumers?
> No. A streaming integration needs its own contract checks.

## Related

[[LangGraph Persistence and Recovery]] · [[_LangGraph]]

[^1]: [[src 2026-12-16 langchain and langgraph]] · [[src 2026-12-16 pgvector and rag services]] · [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — official release tag and changelog.

> [!lesson-nav] LangGraph · 5 of 5
> [[LangGraph Persistence and Recovery|← Previous]] · [[_LangGraph|Topic map]] · [[_LangGraph Interview|Next → LangGraph Interview]]
