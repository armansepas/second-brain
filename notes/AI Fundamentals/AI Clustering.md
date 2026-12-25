---
type: concept
status: draft
sources: ["[[src 2026-12-22 google and sklearn clustering]]", "[[src 2026-12-22 google ml training and validation]]"]
created: 2026-12-22
updated: 2026-12-22
verified:
review_after: 2027-06-22
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [ai-fundamentals, enriched]
---

# AI Clustering

> [!abstract] In one breath
> A recruiter wants to browse groups of similar listings without predefined categories. K-means makes a tentative grouping by repeatedly assigning listings to nearby centers and moving the centers.[^1]

## Decide what similar means

Suppose four past listings received 1, 3, 9 and 11 applications. We want two response groups. There is no label saying which group is correct. The input here is the completed count, so these groups describe past outcomes. A new listing has no count yet.[^1][^2]

A **centroid** is the coordinate-wise average of the points in a group. Set $k$, the number of groups, to two. Start the centers at 1 and 9. Assign each count to the closest center, then recompute the means.[^1]

| Current centers | Groups after assignment | New centers |
|---|---|---|
| 1 and 9 | {1, 3} and {9, 11} | 2 and 10 |
| 2 and 10 | {1, 3} and {9, 11} | 2 and 10 |

```mermaid
flowchart TB
  A["Choose k and start centers"] --> B["Assign to nearest center"]
  B --> C["Recompute group means"]
  C --> D{"Centers unchanged?"}
  D -->|No| B
  D -->|Yes| E["Inspect actual members"]
```
*Repeat until the grouping stabilizes or a stopping limit is reached. Different starts can lead to different results.*[^1]

## Measure what improved

#level/mid **Inertia** is the sum of squared distances to assigned centers. For one feature, write it as $J=\sum_i(x_i-c_{a_i})^2$, where $a_i$ is the group of listing $i$ and $c_{a_i}$ its center. The first assignment costs $0+4+0+4=8$. Moving the centers lowers it to $1+1+1+1=4$.[^1]

With centers fixed, choosing the nearest minimizes each term separately. With an assignment fixed, its mean minimizes the sum of squares. For the pair 1 and 3, $(1-c)^2+(3-c)^2=2(c-2)^2+2$. No choice beats $c=2$.[^1]

> [!ai] Experiment
> Save `ai_clustering.py` to trace two groups. Ties use the first center. An empty group retains its previous center in this toy implementation.

```python
points = [1, 3, 9, 11]
centers = [1.0, 9.0]
for step in range(10):  # Cap the work even if the input changes.
    groups: list[list[int]] = [[], []]
    for x in points:
        j = min(range(2), key=lambda i: abs(x - centers[i]))
        groups[j].append(x)
    updated = [sum(g) / len(g) if g else c for g, c in zip(groups, centers)]
    if updated == centers:
        break
    centers = updated
print(centers, groups)
```

Expect `[2.0, 10.0] [[1, 3], [9, 11]]`. Change 11 to 99. The first centers now assign 9 and 99 together. Their mean moves to 54, so 9 switches groups. One extreme observation changes the grouping of another point.[^1]

## Challenge the distance

#level/senior For two coordinates the squared distance is $(x_1-c_1)^2+(x_2-c_2)^2$. A difference of 100 page views contributes 10,000 while two additional requirements contribute 4. Raw units silently choose which difference dominates.[^1]

Standardizing each feature as $(x-\mu)/s$ subtracts its training mean and divides by its standard deviation, a measure of spread. Drop constant coordinates to avoid division by zero. Reuse the fitted statistics for new inputs. Equalizing scales still leaves the question of which dimensions are useful.[^1][^2]

## Pick a useful grouping

#level/senior At $k=4$ each count can be its own center. Inertia becomes zero and the recruiter gets no compression. Compare more than one start for each $k$, inspect group sizes and examples, and check whether the groups support a real browsing decision. A stable assignment can still be a local solution.[^1]

K-means favors compact groups. A ring around a dense central group illustrates the problem. With two distinct centers, “closer to A than B” cuts the plane along a straight boundary. It cannot place an entire ring on one side while isolating the middle on the other.[^1]

> [!ai] Verified
> Ran the standalone experiment with Python 3.14.10. The Job Board data and decisions are invented for practice.

## Check yourself

> [!question]- Would swapping the two group numbers change inertia?
> No. The assigned center of each point is unchanged if labels and centers are swapped together.

> [!question]- Why can clustering historical application counts fail at publication?
> A just-published listing has no completed count. A publication-time grouping needs features available then.

## Related

[[AI Learning from Data]] · [[AI Generalization and Overfitting]]

[^1]: [[src 2026-12-22 google and sklearn clustering]] — k-means objective, initialization, preparation and diagnostics.
[^2]: [[src 2026-12-22 google ml training and validation]] — normalization and train-only preprocessing.

> [!lesson-nav] AI Fundamentals · 10 of 20
> [[AI Logistic Classification|← Previous]] · [[_AI Fundamentals|Topic map]] · [[AI Loss and Optimization|Next → AI Loss and Optimization]]
