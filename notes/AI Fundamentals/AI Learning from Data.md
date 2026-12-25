---
type: concept
status: draft
sources: ["[[src 2026-12-22 google ml framing and regression]]", "[[src 2026-12-22 google ml training and validation]]"]
created: 2026-12-22
updated: 2026-12-22
verified:
review_after: 2027-06-22
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [ai-fundamentals, enriched]
---

# AI Learning from Data

> [!abstract] In one breath
> How many applications will a listing receive? Before choosing a model, decide when you make the prediction, what it can see and when the answer becomes known.[^1]

## Freeze the clock

A recruiter wants to plan how much time to set aside for a new posting. Use **one listing at publication** as one example. Predict the number of completed applications in its first seven days. A listing published yesterday cannot yet supply that label.[^1][^2]

| Listing | Requirements at publication $x$ | Completed applications after seven days $y$ |
|---|---:|---:|
| A | 1 | 8 |
| B | 2 | 7 |
| C | 3 | 3 |
| D, just published | 2 | ? |

The **feature** $x$ is an input. The **label** $y$ is the measured answer. The first three rows are labeled. D is ready for a prediction, even though its outcome is unknown.[^1]

```mermaid
flowchart TB
  A["Past listings and outcomes"] --> B["Train a model"]
  B --> C["Keep the fitted rule"]
  D["New listing at publication"] --> E["Predict applications"]
  C --> E
```
*Training uses completed examples. Inference applies the fitted rule to available inputs.*[^1]

## Choose what the model learns

A **model** is a rule $f$ that produces a prediction $\hat y=f(x)$. Read the hat as “estimated.” During supervised **training**, a procedure uses labeled examples to choose that rule. During **inference**, the chosen rule makes a prediction without seeing the answer.[^1]

| Question | Learning signal | Task |
|---|---|---|
| How many applications? | Measured counts | Regression |
| Will there be fewer than five? | A yes or no derived from the count | Classification |
| Which listings resemble each other? | Features and a definition of similarity | Unsupervised clustering |
| Which successive actions improve a long-term result? | Rewards following actions | Reinforcement learning |

These tasks can use the same listings. The feedback and the requested output determine which problem you have.[^1]

## Beat a constant first

A **baseline** is a simple reference prediction. Pick the training mean, $\bar y=(8+7+3)/3=6$. It ignores every feature. Compare it against a made-up rule that subtracts two applications for each requirement. Measure both on the same later listings using average absolute error, the average size of a miss.[^1][^2]

> [!ai] Experiment
> Save `ai_learning_from_data.py` in a scratch folder to compare the rules without fitting anything on the later listings.

```python
train = [8, 7, 3]
later = [(2, 7), (3, 4)]  # Each pair is (requirements, observed count).
baseline = sum(train) / len(train)
flat = [abs(baseline - y) for x, y in later]
line = [abs((10 - 2 * x) - y) for x, y in later]
print(sum(flat) / len(later), sum(line) / len(later))
```

The output is `1.5 0.5` applications per listing. The constant misses by 1 and 2. The rule misses by 1 and 0. Two outcomes illustrate the calculation. They give little evidence about next month’s traffic.[^2]

## Check the target

#level/mid A **proxy** is an observable stand-in for something harder to measure. Clicks can arrive sooner than applications. A misleading title might raise clicks while completions fall. Measuring clicks perfectly could still give the recruiter a poor staffing estimate.[^1]

**Label leakage** occurs when features expose information unavailable at prediction time. First-week page views might predict applications well in a historical table. A newly published listing has no such history. To use those views legitimately, change the decision time and define the remaining forecast window.[^2]

## Audit who appears

#level/senior Suppose every training row comes from promoted engineering listings. More rows from that channel still leave unpromoted jobs and other roles unrepresented. Separate performance by promotion status and role before extending the forecast to them.[^1][^2]

> [!ai] Try breaking it
> Replace the later outcomes with 6 and 6. The constant now wins. Keep this result separate from evidence collected on real future listings.

> [!ai] Verified
> Ran the standalone experiment with Python 3.14.10. The Job Board data and decisions are invented for practice.

## Check yourself

> [!question]- Can the same label support both regression and classification?
> Yes. Keep the count or convert it into a yes/no event using a specified cutoff.

> [!question]- Why is a two-day-old listing with zero applications dangerous as a training zero?
> Its seven-day window is incomplete. Later applications can still change the answer.

## Related

[[Python Loops and Lists]] · [[AI Linear Regression]] · [[AI Generalization and Overfitting]]

[^1]: [[src 2026-12-22 google ml framing and regression]] — supervised examples, proxies and prediction tasks.
[^2]: [[src 2026-12-22 google ml training and validation]] — monitoring, leakage and data splits.

> [!lesson-nav] AI Fundamentals · 7 of 20
> [[AI Reinforcement Learning|← Previous]] · [[_AI Fundamentals|Topic map]] · [[AI Linear Regression|Next → AI Linear Regression]]
