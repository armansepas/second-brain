---
type: concept
status: draft
sources: ["[[src 2026-12-22 d2l backprop]]", "[[src 2026-12-22 d2l mlp]]"]
created: 2026-12-22
updated: 2026-12-22
verified:
review_after: 2028-12-22
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: ["ai", "enriched"]
---

# AI Backpropagation

> [!abstract] A tiny predictor estimates six applications when the listing gets four. Backpropagation tells us how sensitive the loss is to each weight and which direction would reduce it locally.

```mermaid
flowchart TB
  A["Input x"] --> B["Hidden activation h"]
  B --> C["Prediction p"]
  C --> D["Loss L"]
  D -.-> E["Multiply local slopes in reverse"]
```
*The forward pass supplies the values needed for the reverse pass.*[^1]

## A slope you can measure

A derivative measures how quickly an output changes for a tiny change in one input. If a weight increases by 0.001 and loss increases by about 0.012, the local slope is about 12. A **gradient** collects these slopes for all parameters.[^1]

> [!ai] Keep the arithmetic small
> Let $x=2$ represent two units of exposure, $w=1$ the incoming weight, $v=3$ the outgoing weight and $y=4$ the observed count. Hold biases at zero.

Carry the values forward. The factor of one half in the loss cancels the 2 produced by differentiating a square.[^1][^2]

$$h=\max(0,wx)=2,\quad p=vh=6,\quad L=\tfrac12(p-y)^2=2.$$

## Walk backward #level/mid

An extra unit of prediction increases loss locally at rate $p-y=2$. An extra unit of hidden activation adds $v=3$ to prediction. So its effect on loss is $2\times3=6$. This multiplication of successive rates is the **chain rule**.[^1]

| Quantity | Local calculation | Result |
|---|---|---|
| Output weight gradient | $(p-y)h$ | 4 |
| Hidden activation gradient | $(p-y)v$ | 6 |
| Input weight gradient | $(p-y)v\,\mathbf{1}_{wx>0}x$ | 12 |

The indicator is one on the positive side of ReLU and zero on the negative side. The function has a corner at zero, where there is no unique derivative. Our calculation stays away from it.[^1][^2]

Backpropagation computes gradients. An optimizer chooses the update. At learning rate 0.01, updating both weights from the same forward pass gives $w'=0.88$ and $v'=2.96$. The new prediction is 5.2096, closer to four.[^1]

## Audit a gradient

> [!ai] Save as `gradient.py`
> Perturb only the input weight. Use the loss on either side to estimate its slope independently.

```python
def loss(w: float, v: float) -> float:
    prediction = v * max(0.0, w * 2)
    return 0.5 * (prediction - 4) ** 2

eps = 1e-5  # Straddle the original weight symmetrically.
slope = (loss(1 + eps, 3) - loss(1 - eps, 3)) / (2 * eps)
assert abs(slope - 12) < 1e-6
assert loss(0.88, 2.96) < loss(1, 3)
print(round(slope, 3), round(loss(0.88, 2.96), 4))
```

Expect 12.0 and 0.7316. Changing the sign of the update makes the loss grow here. At $w=-1$ both probes sit on the flat side and return slope zero despite a nonzero loss.

## Shared paths #level/senior

If the same hidden value feeds two losses, $L=L_a+L_b$, its gradient is the sum of the two contributions. Overwriting one with the other silently optimizes a different objective. Reverse traversal accumulates the contributions before continuing into shared layers.[^1]

The reverse pass needs intermediate values such as $h$. Retaining activations costs memory. Recomputing discarded activations later trades extra arithmetic for space. A numerical probe is useful on a tiny case, but checking every parameter this way requires two forward evaluations per parameter.[^1]

> [!ai] Verified
> I ran the illustrative Job Board experiment with Python 3.14.10 and checked it with mypy 2.5.0 in strict mode. All inputs are synthetic.

## Check yourself

> [!question]- Why use the old value of v when differentiating w?
> Both components describe the loss at one parameter setting. Updating v early shifts the point being measured.

> [!question]- Can a large error produce zero gradient here?
> Yes. A negative preactivation closes the ReLU path for this input.

## Related

[[AI Loss and Optimization]] · [[AI Neural Networks]] · [[AI Embeddings and Similarity]]

[^1]: [[src 2026-12-22 d2l backprop]]
[^2]: [[src 2026-12-22 d2l mlp]]

> [!lesson-nav] AI Fundamentals · 15 of 20
> [[AI Neural Networks|← Previous]] · [[_AI Fundamentals|Topic map]] · [[AI Embeddings and Similarity|Next → AI Embeddings and Similarity]]
