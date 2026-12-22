---
type: concept
status: draft
sources: ["[[src 2026-12-22 slp chapter 11]]", "[[src 2026-12-22 ai rag paper]]"]
created: 2026-12-22
updated: 2026-12-22
verified:
review_after: 2027-06-22
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: ["ai", "enriched"]
---

# AI Retrieval and Failure Analysis

> [!abstract] A support assistant cites the right company and still gives the wrong remote policy. Trace the evidence from the index to the answer to find where the failure occurred.

```mermaid
flowchart TB
  A["Question"] --> B["Rank passages"]
  B --> C["Assemble prompt with evidence"]
  C --> D["Generate response"]
  D --> E["Compare claims with passages"]
```
*Retrieval and generation are separate stages. The final comparison is an added audit.*[^1]

## What retrieval contributes

Retrieval-augmented generation (RAG) supplies external evidence at answer time. A **retriever** ranks candidate passages for a question. A **generator** produces text conditioned on the question and the selected evidence. Updating the index can expose a new listing without retraining the generator.[^1][^2]

Lexical retrieval scores overlapping terms and can emphasize rare words. Dense retrieval compares learned vectors and can recover paraphrases. A listing ID benefits from exact matching. “Work from home” and “remote” make a useful test of semantic matching.[^1]

> [!ai] Build a controlled case
> A asks about listing 42. Passage **old** says “fully remote” for last year’s listing 42. Passage **current** says “two office days” for this year’s listing 42. Passage **other** describes listing 43. Only **current** supports an answer about today’s requirement.

## Measure the evidence #level/mid

For a labeled set $G$ of relevant passages and the first $k$ results $R_k$, recall is $|G\cap R_k|/|G|$. Precision is $|G\cap R_k|/|R_k|$. Recall asks how much relevant material survived. Precision asks how much returned material is useful.[^1]

> [!ai] Save as `evidence.py`
> Turn the ranking into a reproducible test. Change the first result to “current” and predict which measurements improve.

```python
ranked = ["old", "current", "other"]
gold = {"current"}
for k in (1, 2, 3):
    selected = set(ranked[:k])  # Unique passage IDs in this test.
    hits = len(gold & selected)
    print(k, hits / len(gold), round(hits / len(selected), 3))
assert "current" in ranked[:2]
```

At one result both scores are zero. At two, recall reaches 1 and precision is 0.5. At three, recall stays at 1 while precision falls to 0.333. A larger context can include a correct passage and a contradiction together.

## Localize the failure #level/senior

> [!ai] Run a controlled substitution
> Freeze the question, model and decoding settings. Log passage IDs, versions and the text actually sent. Repeat with the current passage alone, then with no policy evidence. Treat these outcomes as clues and repeat stochastic trials.

| Observation in the experiment | Next check |
|---|---|
| Correct passage absent from index | Ingestion and version selection |
| Indexed, absent from top results | Filters, query representation and rank |
| Retrieved, missing from prompt | Truncation or prompt assembly |
| Present alone, answer still wrong | Interpretation and response instructions |
| Correct alone, wrong with old policy | Version conflict and evidence selection |
| Invents a rule without evidence | Abstention and unsupported claims |

A citation can point to a real document while its quoted sentence fails to support the claim. For the worked case, “two office days” supports an attendance requirement. It cannot establish which weekdays are mandatory. Compare the answer against the passage at claim level. See [[LangChain Evidence and Structured Output]] for the application example.[^1]

> [!ai] Release test
> Separate questions with no supporting passage. Their recall denominator would be zero. Report how often the assistant appropriately declines to answer. Enforce access restrictions before ranking and test them independently of relevance.

## What the original paper did #level/senior

Lewis and colleagues treated document identity as an unobserved choice and added up probabilities across retrieved documents. In RAG-Sequence each candidate document contributes a probability for the entire response. In RAG-Token the mixture is computed for each next token.[^2]

For two equally weighted documents, suppose the probabilities for two successive target tokens are (0.9, 0.1) under the first and (0.1, 0.9) under the second. The sequence mixture gives $0.5(0.09)+0.5(0.09)=0.09$. Mixing at each token gives $0.5\times0.5=0.25$. The second method can draw on different documents at different steps.[^2]

Concatenating passages into one prompt, as in the experiment, implements a common retrieval pattern. It does not explicitly calculate either of those probability mixtures.[^1][^2]

> [!ai] Verified
> I ran the illustrative Job Board experiment with Python 3.14.10 and checked it with mypy 2.5.0 in strict mode. All inputs are synthetic.

## Check yourself

> [!question]- Does perfect recall guarantee an accurate answer?
> No. The correct passage can be truncated, ignored or outweighed by conflicting material.

> [!question]- Why repeat with exactly one known-good passage?
> It removes ranking and distracting passages from the trial. A persistent error then directs attention to prompt construction or generation.

## Related

[[AI Evaluation and Bias]] · [[AI Embeddings and Similarity]] · [[AI Post-Training and Preferences]] · [[FastAPI RAG Local Lab]] · [[LangChain pgvector Retrieval]]

[^1]: [[src 2026-12-22 slp chapter 11]]
[^2]: [[src 2026-12-22 ai rag paper]]

> [!lesson-nav] AI Fundamentals · 20 of 20
> [[AI Post-Training and Preferences|← Previous]] · [[_AI Fundamentals|Topic map]] · [[_AI Fundamentals Interview|Next → AI Fundamentals Interview]]
