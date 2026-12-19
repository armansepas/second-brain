---
type: concept
status: draft
sources: ["[[src 2026-11-29 pandas docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [pivot_table, pivot, melt, crosstab, pd.cut, long vs wide, reshape]
tags: [pandas, python, data-analysis]
---

# pandas Pivot and Melt

> [!abstract] In one breath
> `pivot_table` turns **long** data (one row per fact) into a **wide** grid, aggregating as it goes. `melt` goes the other way, folding columns into rows.
> Pick the shape the next step needs: people read wide tables, while `groupby` and plotting libraries want long ones.

## The story

The admin wants a grid: **seniority down the side, remote yes/no across the top**, job counts in the cells. That's a pivot.
The chart for "salary range per job" wants one row per *(job, bound)* pair, with a `bound` column saying `salaryMin` or `salaryMax`. That's a melt.

## The picture

```mermaid
flowchart LR
  L["long<br/>id · seniority · bound · salary<br/>(22 rows)"] -->|"pivot / pivot_table"| W["wide<br/>id · salaryMin · salaryMax<br/>(11 rows)"]
  W -->|"melt(id_vars, value_vars)"| L
```
*The same facts in two shapes. `melt` is the inverse of `pivot`.*[^1]

## How it works

Snippets live in `scripts/scrape/analysis/metrics.py`, on the cleaned `jobs` frame.

### 1. `pivot_table`: a grid with aggregation
**Pattern**
```python
df.pivot_table(index="row key", columns="column key", values="measured", aggfunc="count", fill_value=0)
```
It builds "spreadsheet-style pivot tables".[^2]

**In the job board**
```python
jobs.pivot_table(index="seniority", columns="remote", values="id", aggfunc="count", fill_value=0)
# remote     False  True
# seniority
# junior         2     0
# lead           1     0
# mid            2     3
# senior         0     3
```
`margins=True` adds an `All` row and column with the totals.[^2]
```python
jobs.pivot_table(index="seniority", columns="remote", values="salaryMax", aggfunc="median", margins=True)
# All row: 66500.0 · 74000.0 · 74000.0
```

### 2. `crosstab`: counts of two columns
For pure counts, `pd.crosstab(a, b)` is shorter than `pivot_table(..., aggfunc="count")`.[^3]
```python
pd.crosstab(jobs["seniority"], jobs["location"])   # how many jobs per seniority per city
```

### 3. `melt`: wide to long
**Pattern:** `id_vars` stay as identifier columns; the `value_vars` are folded into a `variable` and a `value` column, which you can rename.[^1]
```python
long = jobs.melt(
    id_vars=["id", "seniority"],
    value_vars=["salaryMin", "salaryMax"],
    var_name="bound",          # instead of "variable"
    value_name="salary",       # instead of "value"
)
#    id seniority      bound  salary
#     1    junior  salaryMin   45000
#     1    junior  salaryMax   55000   … 11 jobs → 22 rows
```

### 4. `pivot`: long back to wide, no aggregation
```python
long.pivot(index="id", columns="bound", values="salary")
# bound  salaryMax  salaryMin
# id
# 1          55000      45000
```

| | `pivot` | `pivot_table` |
|---|---|---|
| Aggregates | ❌ | ✅ (`aggfunc`, default mean) |
| Duplicate index/column pairs | raises `ValueError` | combines them |
| Use for | reshaping unique facts | summaries |

`pivot_table` is the one "for pivoting with aggregation of numeric data".[^2]

### 5. `cut`: numbers into bands
`pd.cut` turns a continuous column into labelled bins.[^4]
```python
bands = pd.cut(jobs["salaryMax"], bins=[0, 60_000, 90_000, 200_000], labels=["<60k", "60-90k", "90k+"])
bands.value_counts(sort=False)   # <60k 2 · 60-90k 5 · 90k+ 2   (2 jobs have no salaryMax)
```
Bins include the right edge by default, so 60,000 falls in `<60k`.

## Gotchas

> [!warning] `pivot` with repeated pairs raises
> `long.pivot(index="seniority", columns="bound", values="salary")` raised `ValueError: Index contains duplicate entries, cannot reshape`, since several jobs share a seniority. Use `pivot_table` with an `aggfunc`.

> [!warning] `pivot_table`'s default is the mean
> Forget `aggfunc` and every cell is an average. Say what you mean: `"count"`, `"median"`, `"sum"`.

> [!ai] Added context, not from a source
> "Bins include the right edge" and "the default aggfunc is mean" come from the function signatures (`right=True`, `aggfunc="mean"`), confirmed by running them, not from the captured guide pages.

## Check yourself

> [!question]- Long or wide for a `groupby` by bound?
> Long: `bound` has to be a column you can group by.

> [!question]- Why did `pivot` fail but `pivot_table` work on the same data?
> `pivot` can't put two values in one cell. `pivot_table` aggregates them.

> [!question]- What do `id_vars` do in `melt`?
> They stay as columns and repeat on each new row. Every other selected column becomes rows.

> [!ai] Verified (2026-11-29, pandas 3.1.1, Python 3.14.10)
> All snippets ran on the cleaned example data; outputs are copied from the run, including the `ValueError` text and the band counts.

## Related

[[pandas GroupBy and Aggregation]] · [[pandas Time Series Basics]] · [[pandas Plotting]] · [[pandas Analytics Workflow]]

[^1]: [[src 2026-11-29 pandas docs]]: reshaping (`melt` and `wide_to_long`)
[^2]: [[src 2026-11-29 pandas docs]]: reshaping (`pivot_table`, Adding margins)
[^3]: [[src 2026-11-29 pandas docs]]: reshaping (`crosstab`)
[^4]: [[src 2026-11-29 pandas docs]]: reshaping (`cut`)

> [!lesson-nav] pandas · 10 of 13
> [[pandas Merge Join and Concat|← Previous]] · [[_pandas|Topic map]] · [[pandas Time Series Basics|Next → Time Series Basics]]
