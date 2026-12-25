---
type: interview
status: draft
sources: ["[[src 2026-12-22 ai instructgpt paper]]", "[[src 2026-12-22 ai rag paper]]", "[[src 2026-12-22 ai transformer paper]]", "[[src 2026-12-22 slp chapter 11]]", "[[src 2026-12-22 slp chapter 2]]", "[[src 2026-12-22 slp chapter 3]]", "[[src 2026-12-22 slp chapter 7]]", "[[src 2026-12-22 slp chapter 8]]"]
topics: ["[[_AI Fundamentals|AI Fundamentals]]"]
lessons: ["[[AI Tokens and Language Models]]", "[[AI Attention and Transformers]]", "[[AI Post-Training and Preferences]]", "[[AI Retrieval and Failure Analysis]]"]
questions: 12
created: 2026-12-22
updated: 2026-12-22
verified:
review_after: 2027-06-22
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: ["ai", "interview", "enriched"]
---

# AI Fundamentals Interview - Language Models and Retrieval

> [!abstract] Predict the outcome first, then explain the mechanism. Open each answer to check your reasoning against the linked Job Board experiment.

### Q1 · easy · Do adjacent vocabulary IDs imply related meanings?

> [!success]- Answer
> **Short answer** — No. IDs identify rows.
>
> **Why** — The tokenizer chooses pieces and assigns indices. Representation learning supplies the vectors.
>
> **Learn it** — [[AI Tokens and Language Models#Pick the pieces]]

### Q2 · easy · Can the Python position in “remote Python” attend to itself?

> [!success]- Answer
> **Short answer** — Yes. It can also attend to remote.
>
> **Why** — Its target is the following token. The causal mask blocks positions after Python.
>
> **Learn it** — [[AI Attention and Transformers#From IDs to rows]]

### Q3 · easy · Which component should locate the current policy passage?

> [!success]- Answer
> **Short answer** — The retriever.
>
> **Why** — It ranks evidence for a question. The generator then uses selected passages to compose an answer.
>
> **Learn it** — [[AI Retrieval and Failure Analysis#What retrieval contributes]]

### Q4 · medium · Why does the engineer estimate rise from 0.4 to 1 for remote Python? #level/mid

> [!success]- Answer
> **Short answer** — Conditioning on remote removes the three office examples.
>
> **Why** — The two matching rows both end in engineer. The narrower sample makes the estimate fragile.
>
> **Learn it** — [[AI Tokens and Language Models#Count before training]]

### Q5 · medium · Two allowed keys tie and their values are 2 and 6. What is the head output? #level/mid

> [!success]- Answer
> **Short answer** — Four.
>
> **Why** — Softmax assigns equal mass to equal scores. The weighted sum is half of each value.
>
> **Learn it** — [[AI Attention and Transformers#One attention head]]

### Q6 · medium · What happens if a reward model adds 100 to both answers in a pair? #level/mid

> [!success]- Answer
> **Short answer** — The predicted preference and pair loss remain the same.
>
> **Why** — Both depend on the difference, so the common offset cancels.
>
> **Learn it** — [[AI Post-Training and Preferences#From comparison to reward]]

### Q7 · hard · A top-three result contains the only relevant passage and two distractors. How good is retrieval? #level/senior

> [!success]- Answer
> **Short answer** — Recall is one and precision is one third.
>
> **Why** — The ranking finds all relevant material but spends two slots on distractions. Neither metric establishes answer accuracy.
>
> **Learn it** — [[AI Retrieval and Failure Analysis#Measure the evidence]]

### Q8 · hard · A future word changes earlier logits during deterministic evaluation. What would you check? #level/senior

> [!success]- Answer
> **Short answer** — Inspect causal masking and how training targets were shifted.
>
> **Why** — A valid earlier position depends only on the visible prefix. A leak could artificially lower the reported loss.
>
> **Learn it** — [[AI Attention and Transformers#Generate and diagnose]]

### Q9 · hard · Which preference approach avoids fitting a separate reward model, and what data does it still need? #level/senior

> [!success]- Answer
> **Short answer** — DPO uses prompt-matched preferred and rejected responses.
>
> **Why** — It compares their log probabilities relative to a reference. It still inherits gaps in the comparison data.
>
> **Learn it** — [[AI Post-Training and Preferences#Two training routes]]

### Q10 · expert · Two tokenizers split the same text differently. Does lower perplexity establish a better model? #level/senior

> [!success]- Answer
> **Short answer** — No. Use matching segmentation and scoring conventions for that comparison.
>
> **Why** — Per-token loss averages over different units. Even the number of terms in the denominator can change.
>
> **Learn it** — [[AI Tokens and Language Models#Fair comparisons]]

### Q11 · expert · Why can the token mixture score a response 0.25 when the sequence mixture gives 0.09? #level/senior

> [!success]- Answer
> **Short answer** — The mixture and multiplication occur in different orders.
>
> **Why** — With complementary documents each full sequence scores 0.09. Mixing each step first gives two probabilities of 0.5, allowing different evidence to dominate each step.
>
> **Learn it** — [[AI Retrieval and Failure Analysis#What the original paper did]]

### Q12 · expert · The correct passage is in the search logs. How do you isolate a wrong answer without retraining? #level/senior

> [!success]- Answer
> **Short answer** — Inspect the actual prompt, then compare the current passage alone, mixed versions and no evidence.
>
> **Why** — This separates truncation, distraction and unsupported guessing. Keep the question and decoding settings fixed so changes are interpretable.
>
> **Learn it** — [[AI Retrieval and Failure Analysis#Localize the failure]]

> [!lesson-nav] AI Fundamentals Interview · 6 of 6
> [[AI Fundamentals Interview - Neural Networks and Embeddings|← Previous]] · [[_AI Fundamentals Interview|Interview map]] · [[_FastAPI|Next → FastAPI]]
