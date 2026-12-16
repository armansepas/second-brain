---
type: source
status: draft
sources: []
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-01-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, langchain]
---

# langchain and langgraph

## Origin

LangChain maintainers, Python documentation and API reference fetched 2026-12-16 under `raw/2026-12-16-rag/`. The guides are rolling. The tagged releases and locked project fix the versions used for exercises.

| Python package | Version | Upload date |
|---|---|---|
| [LangChain](https://github.com/langchain-ai/langchain/releases/tag/langchain%3D%3D1.7.0) | 1.7.0 | 2026-12-15 |
| [LangGraph](https://github.com/langchain-ai/langgraph/releases/tag/1.3.3) | 1.3.3 | 2026-12-12 |
| [Core](https://pypi.org/project/langchain-core/1.9.5/) | 1.9.5 | 2026-12-14 |
| [Text splitters](https://pypi.org/project/langchain-text-splitters/1.2.0/) | 1.2.0 | 2026-11-23 |
| [OpenAI integration](https://pypi.org/project/langchain-openai/1.8.10/) | 1.8.10 | 2026-12-14 |

## Summary

Retrieval supplies evidence at question time. Each specialist uses a LangChain tool loop. The parent LangGraph workflow controls which evidence is combined and when the request ends.

## Evidence

- [Retrieval](https://docs.langchain.com/oss/python/langchain/retrieval) — “fetching relevant external knowledge at query time”.
- [Recursive splitting](https://docs.langchain.com/oss/python/integrations/splitters/recursive_text_splitter) — “Target overlap between chunks.”
- [Agents](https://docs.langchain.com/oss/python/langchain/agents) — “An agent is a model calling tools in a loop until a given task is complete.” [create_agent](https://reference.langchain.com/python/langchain/agents/factory/create_agent) · [tools](https://docs.langchain.com/oss/python/langchain/tools) · [messages](https://docs.langchain.com/oss/python/langchain/messages).
- [Custom workflows](https://docs.langchain.com/oss/python/langchain/multi-agent/custom-workflow) · [Graph API](https://docs.langchain.com/oss/python/langgraph/graph-api) — “Each key has its own reducer.” and “You must compile the graph before you invoke or stream it.”
- [Graph construction](https://docs.langchain.com/oss/python/langgraph/use-graph-api) · [persistence](https://docs.langchain.com/oss/python/langgraph/persistence) · [testing](https://docs.langchain.com/oss/python/langgraph/test).
- [ChatOpenAI](https://docs.langchain.com/oss/python/integrations/chat/openai) · [OpenAIEmbeddings](https://docs.langchain.com/oss/python/integrations/embeddings/openai) · [structured output](https://docs.langchain.com/oss/python/langchain/structured-output).
- [Changelog](https://docs.langchain.com/oss/python/releases/changelog) — “Python 3.11 or later required” for LangGraph 1.3. Tagged updates above include “deprecate the agent's v3 event streaming hooks” and “deprecate v3 event streaming”.

## Notes

[[_LangChain]] and [[_LangGraph]] teach the application in [[FastAPI RAG Local Lab]]. The fixture data, tool scope, evidence checks and limits are original lab decisions.
