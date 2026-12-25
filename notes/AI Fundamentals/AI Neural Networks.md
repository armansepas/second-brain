---
type: concept
status: draft
sources: ["[[src 2026-12-22 d2l mlp]]"]
created: 2026-12-22
updated: 2026-12-22
verified:
review_after: 2028-12-22
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: ["ai", "enriched"]
---

# AI Neural Networks

> [!abstract] A job says “remote” in one field and “office only” in another. Can a model flag a disagreement in either direction while accepting both kinds of agreement?

```mermaid
flowchart TB
  A["Two remote flags"] --> B["First exceeds second"]
  A --> C["Second exceeds first"]
  B --> D["Add positive differences"]
  C --> D
```
*Two hidden units detect opposite directions of disagreement.*[^1]

## One neuron

Represent “remote” by 1 and “office only” by 0. A neuron forms $z=w_1x_1+w_2x_2+b$. A weight controls how an input affects the score. The bias $b$ moves its starting point. A function called an **activation** turns the score into the unit’s output.[^1]

For this audit the desired answer is exclusive OR (XOR). Each field alone is insufficient. Knowing the first says remote still leaves either answer possible.

| Listing | Feed | Flag | First excess | Second excess |
|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 |
| 1 | 0 | 1 | 1 | 0 |
| 0 | 1 | 1 | 0 | 1 |
| 1 | 1 | 0 | 0 | 0 |

## Why one boundary fails #level/mid

Predict disagreement when $z>0$. The two positive rows require $w_1+b>0$ and $w_2+b>0$. Add them to obtain $w_1+w_2+2b>0$. The negative rows require $b\le0$ and $w_1+w_2+b\le0$. Adding those gives the opposite conclusion. No choice of weights works.[^1]

A hidden layer creates intermediate features. ReLU, the rectified linear unit, keeps positive values and replaces negative ones with zero. With $r(t)=\max(0,t)$ the features are $r(x_1-x_2)$ and $r(x_2-x_1)$. Their sum is the absolute difference.[^1]

## Run the four corners

> [!ai] Worked example
> Save as `flags.py` to test every possible pair. Predict which unit fires for the third row.

```python
def mismatch(listing: int, feed: int) -> int:
    # Each unit discards evidence for the opposite direction.
    left = max(0, listing - feed)
    right = max(0, feed - listing)
    return left + right

for a, b in [(0, 0), (1, 0), (0, 1), (1, 1)]:
    assert mismatch(a, b) == int(a != b)
    print(a, b, mismatch(a, b))
```

The flags are 0, 1, 1, 0. Remove both clamps and the two differences cancel on every row. We chose these weights by hand. Learning them from errors is the next lesson.

## Depth and cost #level/senior

Two affine layers without an intervening nonlinearity collapse to one. Substitution gives $W_2(W_1x+b_1)+b_2=(W_2W_1)x+(W_2b_1+b_2)$. Here a matrix $W$ stacks one row of weights per neuron. Extra parameters alone cannot fix the contradiction.[^1]

A fully connected layer connects every input to every output. With two inputs, two hidden units and one output, the first layer has four weights and two biases. The second has two weights and one bias. That is nine adjustable numbers, even if our example sets the biases to zero.[^1]

> [!ai] Design decision
> For trusted binary flags, ship the direct inequality test. The network earns its complexity when the two flags themselves must be inferred from messy descriptions. Treat a missing field separately or a missing value coded as 0 will masquerade as an office requirement.

> [!ai] Verified
> I ran the illustrative Job Board experiment with Python 3.14.10 and checked it with mypy 2.5.0 in strict mode. All inputs are synthetic.

## Check yourself

> [!question]- Why does adding another linear score fail?
> Composing affine maps still leaves one affine boundary.

> [!question]- What happens if both inputs are 0.3?
> Both differences vanish. The output remains zero, but the binary audit never established how fractional inputs should be interpreted.

## Related

[[AI Logistic Classification]] · [[AI Backpropagation]]

[^1]: [[src 2026-12-22 d2l mlp]]

> [!lesson-nav] AI Fundamentals · 14 of 20
> [[AI Evaluation and Bias|← Previous]] · [[_AI Fundamentals|Topic map]] · [[AI Backpropagation|Next → AI Backpropagation]]
