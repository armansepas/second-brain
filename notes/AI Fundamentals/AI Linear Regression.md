---
type: concept
status: draft
sources: ["[[src 2026-12-22 google ml framing and regression]]"]
created: 2026-12-22
updated: 2026-12-22
verified:
review_after: 2027-06-22
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [ai-fundamentals, enriched]
---

# AI Linear Regression

> [!abstract] In one breath
> A line turns a listing feature into an expected count. Fitting it means choosing the slope and intercept that make the observed misses small under a stated rule.[^1]

## Read a line in units

The recruiter needs a forecast for a listing with two requirements. Start with $\hat y=b+wx$, where $x$ counts requirements. The **intercept** $b$ is the prediction at zero. The **weight** $w$ is the change in the prediction for one extra requirement.[^1]

For $b=11$ and $w=-2.5$, the forecast at $x=2$ is $11-5=6$. A fractional forecast like 8.5 describes a central estimate across similar listings. The observed number of applications is still an integer.[^1]

```mermaid
flowchart TB
  A["2 requirements"] --> B["Multiply by −2.5"]
  B --> C["Add 11"]
  C --> D["6 applications"]
```
*The slope has units of applications per requirement. The intercept has units of applications.*[^1]

## Give the misses a cost

A **residual** $y-\hat y$ is positive when the forecast is too low. Adding signed residuals lets opposite mistakes cancel. Least squares picks the line that minimizes $\sum_i(y_i-\hat y_i)^2$, the sum of squared residuals across rows.[^1]

| $x$ | $y$ | $\hat y$ | Residual | Square |
|---:|---:|---:|---:|---:|
| 1 | 8 | 8.5 | −0.5 | 0.25 |
| 2 | 7 | 6 | 1 | 1 |
| 3 | 3 | 3.5 | −0.5 | 0.25 |

The residuals sum to zero, yet the squared errors total 1.5. The constant forecast of 6 has squared errors $4+1+9=14$. These are training scores. Reserve other listings to compare future performance, as in [[AI Generalization and Overfitting]].[^1]

## Find the line from scratch

#level/mid A bar means an average. Here $\bar x=2$ and $\bar y=6$. Subtracting these means gives centered inputs $(-1,0,1)$ and centered counts $(2,1,-3)$. The symbol $\sum$ means add the term once per row.[^1]

$$
w=\frac{\sum_i(x_i-\bar x)(y_i-\bar y)}{\sum_i(x_i-\bar x)^2}
=\frac{-2+0-3}{1+0+1}=-2.5,\qquad b=\bar y-w\bar x=11.
$$

Why those numbers? For any slope, centering the fitted line on $(\bar x,\bar y)$ makes its mean residual zero. Shifting that line up by $d$ adds $3d^2$ to the squared error because the cross term sums to zero.[^1]

With the intercept fixed by that rule, expand the centered residuals. The total becomes $(2+w)^2+1+(-3-w)^2=2(w+2.5)^2+1.5$. A square cannot go below zero. This proves the best slope for these rows.[^1]

> [!ai] Experiment
> Save `ai_linear_regression.py` to fit the line directly. Change one count, then compare the fitted parameters.

```python
rows = [(1, 8), (2, 7), (3, 3)]
mx = sum(x for x, y in rows) / len(rows)
my = sum(y for x, y in rows) / len(rows)
spread = sum((x - mx) ** 2 for x, y in rows)
if not spread:
    raise ValueError("Need distinct feature values to estimate a slope")
w = sum((x - mx) * (y - my) for x, y in rows) / spread
b = my - w * mx  # Force the line through the mean point.
print(w, b, b + w * 2)
```

Expect `-2.5 11.0 6.0`. Set every input to 2. Only the combination $b+2w$ can be learned. Infinitely many pairs give the same fitted value, so the denominator vanishes.[^1]

## Know where the line fails

#level/senior For several features use $\hat y=b+w_1x_1+w_2x_2$. With promotion coded as 0 or 1, $w_2$ shifts the prediction at the same requirement count. Changing an input in this formula describes the model’s response. The table alone never tested editing the same listing under controlled conditions.[^1]

> [!ai] Boundary test
> At five requirements the line predicts −1.5. Five lies outside the observed range of 1–3. Flag such forecasts, collect examples there and compare against a nonnegative rule on held-out listings. Clipping to zero changes the prediction rule and needs its own evaluation.

> [!ai] Verified
> Ran the standalone experiment with Python 3.14.10. The Job Board data and decisions are invented for practice.

## Check yourself

> [!question]- Can a perfect zero sum of residuals hide large errors?
> Yes. Opposite signs cancel. Squares expose both errors.

> [!question]- Suppose the input is now measured in pairs of requirements. What happens to the slope?
> The new input is half as large, so the slope doubles to −5 per pair. The intercept stays 11.

## Related

[[AI Learning from Data]] · [[AI Loss and Optimization]] · [[AI Generalization and Overfitting]]

[^1]: [[src 2026-12-22 google ml framing and regression]] — linear regression equation, multiple features, NIST least squares and loss.

> [!lesson-nav] AI Fundamentals · 8 of 20
> [[AI Learning from Data|← Previous]] · [[_AI Fundamentals|Topic map]] · [[AI Logistic Classification|Next → AI Logistic Classification]]
