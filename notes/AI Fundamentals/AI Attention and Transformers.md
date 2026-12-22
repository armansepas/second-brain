---
type: concept
status: draft
sources: ["[[src 2026-12-22 slp chapter 7]]", "[[src 2026-12-22 ai transformer paper]]"]
created: 2026-12-22
updated: 2026-12-22
verified:
review_after: 2027-06-22
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: ["ai", "enriched"]
---

# AI Attention and Transformers

> [!abstract] Trace “remote Python” through a decoder that predicts the next token. Each position can gather information from earlier positions before it votes on a continuation.

```mermaid
flowchart TB
  A["Token and position information"] --> B["Masked self-attention"]
  B --> C["Residual addition"]
  C --> D["Feedforward network and residual"]
  D --> E["Final normalization and vocabulary scores"]
```
*A simplified decoder path through one block. The pre-normalization steps are spelled out below.*[^1]

## From IDs to rows

Suppose our toy tokenizer assigns remote ID 0 and Python ID 1. Look up two learned vectors and add position information. If each vector has four numbers, the result is a $2\times4$ matrix, one row per position. Position information lets the model distinguish arrangements of the same words.[^1]

In a **decoder-only** model each position predicts the token after it. During training the whole title is available at once. A causal mask prevents the first row from consulting the second and seeing its own answer. The current position can attend to itself.[^1][^2]

## One attention head #level/mid

Three learned projections turn each row into a query (what to seek), a key (what can match) and a value (what to contribute). Multiply each query by every permitted key using dot products, scale and normalize the scores, then mix the values.[^2]

$$A=\operatorname{softmax}\left(\frac{QK^\top}{\sqrt{d_k}}+M\right),\qquad H=AV.$$

The transpose puts keys in columns. With two tokens, $QK^\top$ is a two-by-two table. $d_k$ counts features in each key. Scaling limits score growth as that dimension increases. The mask $M$ adds zero to allowed entries and negative infinity to forbidden entries.[^2]

Softmax turns each score $s_i$ into $e^{s_i}/\sum_j e^{s_j}$ within its row. An excluded entry therefore gets zero probability. Masking after normalization without renormalizing leaves too little total weight.[^1][^2]

> [!ai] Save as `head.py`
> Start after projection. For the Python row use a one-dimensional query of 1 and keys 0 and 1. Use scalar values 2 and 6. Only two next tokens compete in this toy vocabulary projection.

```python
from math import exp
def softmax(scores: list[float]) -> list[float]:
    scale = max(scores)  # Subtract a shared offset to avoid overflow.
    weights = [exp(s - scale) for s in scores]
    return [w / sum(weights) for w in weights]

assert softmax([0, -float("inf")]) == [1, 0]  # First row.
a, b = softmax([0, 1])
h = 2*a + 6*b
logits = [h - 4, 0.0]  # Illustrative projection to engineer and tutor.
print(round(h, 3), round(softmax(logits)[0], 3))
```

The attention weights are about 0.269 and 0.731. They produce 4.924. The final softmax assigns engineer about 0.716. The first distribution ranges over **positions**, the second over **vocabulary items**. This calculation bypasses the rest of the block to isolate that distinction.

## Rebuild the block #level/mid

Multiple heads use separate projections. Concatenate their outputs and project back to the original width. That makes residual addition possible. In a pre-normalized block with input $X$, compute the following two updates.[^1][^2]

$$U=X+\operatorname{Attention}(\operatorname{Norm}(X))$$
$$Y=U+\operatorname{MLP}(\operatorname{Norm}(U))$$

Normalization controls the scale of features within a row. The residual preserves a direct path for previously computed features. The same feedforward network transforms each row separately. Attention is where information moves between positions. Repeat blocks, normalize, then project the last row to one **logit**, or raw score, per vocabulary entry.[^1]

The original translation Transformer used an encoder for the source text and a decoder with cross-attention to that encoder. It applied normalization after the residual additions. The decoder-only example above uses a different block arrangement and no separate source encoder.[^1][^2]

## Generate and diagnose #level/senior

Greedy decoding chooses the largest logit. Sampling draws from the distribution. For positive temperature $T$, use $\operatorname{softmax}(s/T)$. Lowering $T$ sharpens probabilities while preserving their order. Top-p sampling keeps a high-probability prefix of the sorted candidates reaching the chosen mass, then renormalizes.[^1]

Append the chosen token and predict again until an end token or a length limit. For $n$ positions a full attention score table has $n^2$ entries per head. Doubling context quadruples pair counts. This count describes dense interactions, not a requirement to store every entry simultaneously.[^1][^2]

> [!ai] Leakage test
> Change a future token while holding the prefix fixed. In deterministic evaluation the earlier logits should stay the same, apart from numerical tolerance. If they change materially, inspect the mask and target shift before trusting a low training loss.

> [!ai] Verified
> I ran the illustrative Job Board experiment with Python 3.14.10 and checked it with mypy 2.5.0 in strict mode. All inputs are synthetic.

## Check yourself

> [!question]- What happens if both allowed keys give identical scores?
> Each gets half the weight. The result is the mean of the two values.

> [!question]- Does the largest attention weight identify the predicted token?
> No. It selects a source position within a head. The vocabulary projection scores possible output tokens.

## Related

[[AI Neural Networks]] · [[AI Embeddings and Similarity]] · [[AI Tokens and Language Models]] · [[AI Post-Training and Preferences]]

[^1]: [[src 2026-12-22 slp chapter 7]]
[^2]: [[src 2026-12-22 ai transformer paper]]

> [!lesson-nav] AI Fundamentals · 18 of 20
> [[AI Tokens and Language Models|← Previous]] · [[_AI Fundamentals|Topic map]] · [[AI Post-Training and Preferences|Next → AI Post-Training and Preferences]]
