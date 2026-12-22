---
type: concept
status: draft
sources: ["[[src 2026-12-22 slp chapter 2]]", "[[src 2026-12-22 slp chapter 3]]", "[[src 2026-12-22 slp chapter 7]]"]
created: 2026-12-22
updated: 2026-12-22
verified:
review_after: 2027-06-22
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: ["ai", "enriched"]
---

# AI Tokens and Language Models

> [!abstract] When the Job Board suggests a completion for “remote Python”, what exactly is it predicting? Start by counting continuations, then replace a table of counts with a learned function.

```mermaid
flowchart TB
  A["Text"] --> B["Token pieces"]
  B --> C["Vocabulary IDs"]
  C --> D["Prefix and next-token target"]
```
*A tokenizer decides which pieces can receive probabilities.*[^1]

## Pick the pieces

A token is one unit from the tokenizer’s vocabulary. It might represent a space plus a word, a word fragment or a byte. An ID is an index. Subtracting two IDs tells you nothing about their meanings.[^1][^3]

Byte pair encoding (BPE) starts with small units. Count adjacent pairs, merge the most frequent pair, update counts and repeat to a budget. At inference, apply the learned priorities to new input using the same preprocessing. Relearning them on the prompt could change what the embedding rows mean.[^1]

> [!ai] Try a merge by hand
> Take two copies of “jobs” and one of “job” with no cross-word merges. Both j+o and o+b occur three times. Break the tie in favor of j+o. The next merge jo+b occurs three times. Now “jobs” can be represented by job and s. A different vocabulary can encode it as one piece.

## Turn text into targets

For the rest of the experiment use a toy vocabulary where each word is one token. From a title “remote Python engineer” make a sequence of supervised pairs. The input text supplies its own labels, which is why this is called **self-supervision**.[^3]

| Visible prefix | Correct next token |
|---|---|
| Start marker | remote |
| Start marker, remote | Python |
| Start marker, remote, Python | engineer |
| Start marker, remote, Python, engineer | End marker |

The probability chain rule multiplies conditional probabilities. For a fixed three-token prefix it gives $P(a,b,c)=P(a)P(b\mid a)P(c\mid a,b)$. Include the end probability to score a completed title. A **bigram** makes the approximation $P(c\mid a,b)\approx P(c\mid b)$.[^2]

## Count before training #level/mid

> [!ai] Save as `titles.py`
> Predict the completion twice, once using only “Python” and once using “remote Python”.

```python
from collections import Counter
rows = ["remote Python engineer", "remote Python engineer",
        "office Python tutor", "office Python tutor", "office Python tutor"]
for size in (1, 2):
    prefix = "remote Python".split()[-size:]
    # Only count training titles matching this much context.
    counts = Counter(row.split()[-1] for row in rows
                     if row.split()[:-1][-size:] == prefix)
    print(size, counts["engineer"] / counts.total())
```

The estimate changes from 2/5 to 2/2. Longer context distinguishes the two groups but leaves fewer observations. Replace “remote” with “hybrid”. The two-word denominator becomes zero. Smoothing assigns mass to unseen outcomes and backoff can consult shorter histories.[^2]

## Score a whole prediction #level/mid

A neural language model uses learned parameters to produce next-token probabilities from the prefix. Pretraining repeatedly minimizes the negative log probability of the observed next token. A wrong prediction near certainty is expensive because $-\log p$ grows without bound as the true token’s probability approaches zero.[^3]

For true-token probabilities 0.5 and 0.125 the product is 0.0625. The mean loss in natural logs is $-\log(0.0625)/2=\log4$. Exponentiating this mean gives **perplexity** 4. A model assigning equal mass to four choices every step would incur the same average loss.[^2][^3]

## Fair comparisons #level/senior

Compare perplexities on the same held-out text, tokenization and scoring convention. Splitting a word changes the number of terms in the mean. A lower per-token loss on a differently segmented dataset cannot by itself show a better predictor.[^2]

> [!ai] Failure test
> Keep the training titles fixed and test “office Python engineer”. A model that memorizes both observed two-word contexts assigns the final word zero probability. This exposes a sparse estimate even though both familiar training contexts appeared perfectly predictable.

> [!ai] Verified
> I ran the illustrative Job Board experiment with Python 3.14.10 and checked it with mypy 2.5.0 in strict mode. All inputs are synthetic.

## Check yourself

> [!question]- Does the chain rule discard earlier words?
> No. Limiting the conditioning history is an additional modeling choice.

> [!question]- Why include an end token?
> It lets the model assign probability to stopping here instead of continuing a longer title.

## Related

[[AI Embeddings and Similarity]] · [[AI Attention and Transformers]] · [[AI Generalization and Overfitting]]

[^1]: [[src 2026-12-22 slp chapter 2]]
[^2]: [[src 2026-12-22 slp chapter 3]]
[^3]: [[src 2026-12-22 slp chapter 7]]

> [!lesson-nav] AI Fundamentals · 17 of 20
> [[AI Embeddings and Similarity|← Previous]] · [[_AI Fundamentals|Topic map]] · [[AI Attention and Transformers|Next → AI Attention and Transformers]]
