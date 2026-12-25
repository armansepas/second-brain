---
type: concept
status: draft
sources: ["[[src 2026-12-22 slp chapter 5]]", "[[src 2026-12-22 slp chapter 7]]", "[[src 2026-12-22 slp chapter 11]]"]
created: 2026-12-22
updated: 2026-12-22
verified:
review_after: 2028-12-22
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: ["ai", "enriched"]
---

# AI Embeddings and Similarity

> [!abstract] A search for “backend engineer” should find a listing for “server developer”. A vector lets us ask how close the descriptions are under a particular representation.

```mermaid
flowchart TB
  A["Context counts or training examples"] --> B["Vector for each term"]
  B --> C["Compare directions"]
  C --> D["Rank candidate passages"]
```
*A similarity score depends on how the vectors were learned.*[^1]

## Build a vector by counting

A **vector** is an ordered list of numbers. An embedding represents an item as a point in such a space. Start with a coordinate for each neighboring word. The distributional intuition is that words with similar uses often have similar neighbors.[^1]

> [!ai] Counts from an imaginary corpus
> In coordinate order (API, database, design), use backend $q=(2,1,0)$, server $s=(4,2,0)$ and illustrator $i=(0,0,8)$. These three coordinates have explicit names. Learned coordinates need not have individual labels.

A one-hot code gives each term its own coordinate, with a single 1. Different terms always have dot product zero. Context counts let distinct terms share coordinates, so backend and server can score highly together.[^1]

## Measure direction #level/mid

Multiply corresponding coordinates and sum to get a **dot product**. Here $q\cdot s=2(4)+1(2)+0(0)=10$. The length $\|q\|=\sqrt{q\cdot q}=\sqrt5$. Dividing by both lengths gives cosine similarity.[^1]

$$\cos(q,s)=\frac{q\cdot s}{\|q\|\|s\|}=\frac{10}{\sqrt5\sqrt{20}}=1.$$

The server vector is twice as long but points the same way. Illustrator scores zero because the vectors share no nonzero coordinates. Zero indicates a right angle in this representation. It does not prove two meanings are unrelated.[^1]

> [!ai] Save as `similarity.py`
> Compare one ordinary description with a very long one that mentions API repeatedly.

```python
from math import sqrt
Vector = tuple[float, ...]
def dot(a: Vector, b: Vector) -> float:
    return sum(x*y for x, y in zip(a, b, strict=True))

def cosine(a: Vector, b: Vector) -> float:
    size = sqrt(dot(a, a) * dot(b, b))
    if size == 0:  # An empty context has no direction.
        raise ValueError("missing context")
    return dot(a, b) / size

q = (2.0, 1.0, 0.0)
for item in [(4., 2., 0.), (0., 0., 8.), (20., 0., 0.)]:
    print(dot(q, item), round(cosine(q, item), 3))
```

The raw scores are 10, 0 and 40. Cosines are 1, 0 and 0.894. Normalizing flips the winner. Decide whether magnitude should matter before choosing a score.[^1][^3]

## How coordinates are learned #level/mid

Skip-gram with negative sampling creates positive pairs from nearby words and negative pairs from sampled words. A dot product becomes a score. A sigmoid turns it into a probability for this pair classification task. Training raises scores for observed pairs and lowers them for sampled alternatives.[^1]

For one positive context $c$ and negative example $n$, a loss is $-\log\sigma(q\cdot c)-\log\sigma(-q\cdot n)$. High similarity to the negative makes the second term costly. Backpropagation changes the vectors themselves.[^1]

## When similarity misleads #level/senior

A static embedding gives “Go” one vector. A contextual model can represent it differently in “Go engineer” and “go home” because other tokens influence its state. Similar context can also bring opposites together. Retrieval relevance still needs a task-specific evaluation.[^1][^2][^3]

> [!ai] Deployment check
> Rotate every stored vector by 90 degrees in a two-dimensional toy index. Document-to-document angles survive. An old query pointing east now sees its former best match pointing north. Equal dimensions alone cannot establish that two encoders share coordinates. Rebuild and test query and document representations together.

> [!ai] Verified
> I ran the illustrative Job Board experiment with Python 3.14.10 and checked it with mypy 2.5.0 in strict mode. All inputs are synthetic.

## Check yourself

> [!question]- What if the query has no counts?
> Its cosine is undefined. Route to a fallback instead of dividing by zero.

> [!question]- Which score changes if a document vector is doubled?
> The dot product doubles. Cosine stays fixed for nonzero vectors.

## Related

[[AI Backpropagation]] · [[AI Tokens and Language Models]] · [[LangChain Splitting and Embeddings]] · [[Elasticsearch Vector and Hybrid Search]]

[^1]: [[src 2026-12-22 slp chapter 5]]
[^2]: [[src 2026-12-22 slp chapter 7]]
[^3]: [[src 2026-12-22 slp chapter 11]]

> [!lesson-nav] AI Fundamentals · 16 of 20
> [[AI Backpropagation|← Previous]] · [[_AI Fundamentals|Topic map]] · [[AI Tokens and Language Models|Next → AI Tokens and Language Models]]
