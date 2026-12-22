---
type: concept
status: draft
sources: ["[[src 2026-12-22 google ml training and validation]]", "[[src 2026-12-22 google ml framing and regression]]"]
created: 2026-12-22
updated: 2026-12-22
verified:
review_after: 2027-06-22
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [ai-fundamentals, enriched]
---

# AI Loss and Optimization

> [!abstract] In one breath
> A model predicts too few applications. The loss measures how bad the misses are. A gradient tells us how each adjustable number affects that loss, so we can improve the next prediction.[^1]

## Decide how to count a miss

Suppose three Job Board forecasts miss by 0, 0 and 6 applications. Let $r_i=\hat y_i-y_i$ be the signed prediction error on row $i$. Different losses express different preferences about large errors.[^2]

| Measure | Calculation over $n$ rows | Example | Units |
|---|---|---:|---|
| Mean absolute error (MAE) | $\sum_i\lvert r_i\rvert/n$ | 2 | applications |
| Mean squared error (MSE) | $\sum_i r_i^2/n$ | 12 | applications squared |
| Root mean squared error (RMSE) | $\sqrt{\mathrm{MSE}}$ | 3.46 | applications |

A competing model misses by 3, 3 and 3. Its MAE is 3 and its MSE is 9. MAE favors the first model. Squaring makes the single large miss matter enough to reverse the choice. RMSE preserves the MSE ordering because the square root increases with its input.[^2]

## Follow one slope

Start with a constant prediction $b$ for the counts 8, 7 and 3. Expand the squares to see how its loss depends on one number.[^2]

$$L(b)=\frac{(b-8)^2+(b-7)^2+(b-3)^2}{3}=(b-6)^2+\frac{14}{3}.$$

The **derivative** measures the local rate of change. Move from $b$ to $b+h$ and divide the change in loss by the move. Expanding gives $[L(b+h)-L(b)]/h=2(b-6)+h$. As $h$ approaches zero the slope becomes $2(b-6)$.[^1][^2]

At $b=0$ the slope is −12. Increasing the prediction a little lowers the loss. **Gradient descent** subtracts the slope times a positive **learning rate** $\eta$. With $\eta=0.25$, the next prediction is $0-0.25(-12)=3$.[^1]

```mermaid
flowchart TB
  A["Predict"] --> B["Measure loss"]
  B --> C["Find slopes"]
  C --> D["Update weights"]
  D --> A
```
*Each new step evaluates the model at the updated parameters.*[^1]

> [!ai] Experiment
> Save `ai_loss_and_optimization.py` to compare three step sizes on the same loss. Predict the second value before running it.

```python
def trace(rate: float) -> list[float]:
    b = 0.0
    history = [b]
    for _ in range(3):
        slope = 2 * (b - 6)  # Exact derivative for these three rows.
        b -= rate * slope
        history.append(b)
    return history

print([trace(rate) for rate in (0.25, 1.0, 1.5)])
```

Expect `[[0.0, 3.0, 4.5, 5.25], [0.0, 12.0, 0.0, 12.0], [0.0, 18.0, -18.0, 54.0]]`. The first run closes half the gap per update. The second bounces between 0 and 12. The third doubles its distance from the optimum every step. Even a bowl-shaped loss needs a sensible learning rate.[^1]

## Give each parameter a slope

#level/mid For $\hat y_i=b+wx_i$, a change $h$ to $w$ changes prediction $i$ by $hx_i$. Expanding $(r_i+hx_i)^2$ as above gives the weight slope. For $b$, every prediction moves by $h$. The **gradient** collects the two slopes at one parameter setting.[^1][^2]

$$\frac{\partial L}{\partial b}=\frac2n\sum_i r_i,\qquad
\frac{\partial L}{\partial w}=\frac2n\sum_i r_i x_i.$$

With inputs 1, 2, 3 and both parameters zero, the slopes are $-12$ and $-2(8+14+9)/3=-62/3$. Compute both before changing either parameter. Rescaling a feature changes its slope, so a rate that worked in one unit can become unstable in another.[^1]

## Budget updates

#level/senior A **batch** is the group used for one update. Full-batch descent uses all rows. Stochastic descent can use one. Mini-batches compromise between frequent, noisy estimates and more expensive averages. An **epoch** is a full pass through the data.[^1]

For 100 rows divided into batches of 10, five epochs give 50 updates. With batches of 100 the same five passes give five updates. Log both counts when comparing runs. The rate, batch size and epoch budget are **hyperparameters** chosen outside the fitted weights.[^1]

A flat training curve can mean convergence or tiny steps. Check how much the parameters move. A decreasing training curve with rising validation loss calls for [[AI Generalization and Overfitting]], even if the optimizer is making progress.[^1]

> [!ai] Verified
> Ran the standalone experiment with Python 3.14.10. The Job Board data and decisions are invented for practice.

## Check yourself

> [!question]- Why does a negative derivative increase the parameter?
> The update subtracts the derivative multiplied by a positive rate. Subtracting a negative quantity adds to the parameter.

> [!question]- Which rate reaches 6 in one update in the constant example?
> A rate of 0.5 moves 0 to 6. That answer depends on the scale of this loss.

## Related

[[AI Linear Regression]] · [[AI Logistic Classification]] · [[AI Generalization and Overfitting]]

[^1]: [[src 2026-12-22 google ml training and validation]] — gradient descent, training controls and normalization.
[^2]: [[src 2026-12-22 google ml framing and regression]] — loss definitions and least squares.

> [!lesson-nav] AI Fundamentals · 11 of 20
> [[AI Clustering|← Previous]] · [[_AI Fundamentals|Topic map]] · [[AI Generalization and Overfitting|Next → AI Generalization and Overfitting]]
