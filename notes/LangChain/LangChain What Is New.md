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
tags: [enriched, langchain]
---

# LangChain What Is New

> [!abstract] LangChain 1.7.0 is the first Runbook Assistant baseline, checked December 16, 2026.[^1]

## Release impact

The December 15 release deprecates the agent v3 event streaming hooks and fixes PIIMiddleware output handling before streaming or persistence. The lab uses final message state from ainvoke. If migrating a consumer that depends on v3 hooks, inventory the events it consumes, test the supported replacement in isolation and verify redaction on output and storage paths. The lab does not enable this middleware. [Tagged changes](https://github.com/langchain-ai/langchain/releases/tag/langchain%3D%3D1.7.0).[^1]

## Compatibility check

Use [[LangChain Agents and Tool Messages]]. Run the six tests against the candidate lock and compare the two-tenant demo before adopting another release.

## History

- 2026-12-16 · 1.7.0. Compare the next tag with this baseline and the [Python changelog](https://docs.langchain.com/oss/python/releases/changelog).

> [!ai] Tested example · 2026-12-16
> The Runbook Assistant uses Python 3.15.3, LangChain 1.7.0 and LangGraph 1.3.3. Local tests used scripted chat and lexical vectors. Hosted model behavior and the suggested design exercises remain unverified.

## Check yourself

> [!question]- Which interface does the lab call?
> It awaits ainvoke and reads the final state.

> [!question]- Does this test event consumers?
> No. A streaming integration needs its own contract checks.

## Related

[[LangChain Agents and Tool Messages]] · [[_LangChain]]

[^1]: [[src 2026-12-16 langchain and langgraph]] · [[src 2026-12-16 pgvector and rag services]] · [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — official release tag and changelog.

> [!lesson-nav] LangChain · 7 of 7
> [[LangChain Model Providers|← Previous]] · [[_LangChain|Topic map]] · [[_LangChain Interview|Next → LangChain Interview]]
