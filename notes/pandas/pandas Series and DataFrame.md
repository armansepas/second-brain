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
aliases: [Series, DataFrame, pandas index, dtypes, pd.col, DataFrame.assign, DataFrame.select]
tags: [pandas, python, data-analysis]
---

# pandas Series and DataFrame

> [!abstract] In one breath
> A **Series** is a column of values with row labels (the **index**). A **DataFrame** is several Series glued to one index.
> Every operation lines values up **by label**, which is pandas' superpower and its most common surprise.

## The story

Three jobs from the job board, each with a `salaryMin` and `salaryMax`. You want the midpoint.
In plain Python you'd zip two lists and hope they're in the same order. If one list got sorted, every midpoint is silently wrong.
pandas stores the job `id` next to each value, so the math matches job 2 with job 2 no matter the order.

## The picture

```mermaid
flowchart LR
  subgraph df["DataFrame jobs"]
    IDX["index: id<br/>1, 2, 3"]
    T["Series title<br/>(str)"]
    MIN["Series salaryMin<br/>(int64)"]
    MAX["Series salaryMax<br/>(int64)"]
  end
  IDX --- T
  IDX --- MIN
  IDX --- MAX
```
*One index shared by every column. Each column is a Series with one dtype.*[^1]

## How it works

### 1. A Series: values + index
**Pattern**
```python
pd.Series(data, index=labels, name="column name")   # data: list, dict, NumPy array or scalar
```

**In the job board** (`scripts/scrape/analysis/explore.py`)
```python
salary_min = pd.Series([45_000, 80_000, 60_000], index=[1, 2, 3], name="salaryMin")
# 1    45000
# 2    80000
# 3    60000
# Name: salaryMin, dtype: int64
```
The **dtype** (data type) is one per Series: `int64`, `float64`, `bool`, `str`, `datetime64[us]`…

### 2. Alignment: labels, not positions
```python
salary_max = pd.Series([72_000, 55_000, 95_000], index=[3, 1, 2])   # different order!
(salary_min + salary_max) / 2
# 1    50000.0    ← job 1: (45000 + 55000) / 2, matched by label
# 2    87500.0
# 3    66000.0
```
When labels don't match, you get the **union** of labels, and missing pairs become `NaN` (not a number, pandas' default missing marker for floats).[^1]
```python
salary_min + pd.Series([1_000, 2_000], index=[2, 99])
# 1         NaN   ← no bonus for job 1
# 2     81000.0
# 3         NaN
# 99        NaN   ← label only in the bonus Series
```

### 3. A DataFrame: a dict of Series
**Pattern**
```python
pd.DataFrame({"col": [...], "col2": [...]}, index=pd.Index([...], name="id"))
```

**In the job board**
```python
jobs = pd.DataFrame(
    {
        "title": ["Data Analyst", "Senior Data Engineer", "Frontend Developer"],
        "seniority": ["junior", "senior", "mid"],
        "salaryMin": [45_000, 80_000, 60_000],
        "salaryMax": [55_000, 95_000, 72_000],
        "remote": [False, True, True],
    },
    index=pd.Index([1, 2, 3], name="id"),   # the job id becomes the row label
)
jobs.dtypes     # title str · seniority str · salaryMin int64 · salaryMax int64 · remote bool
jobs.shape      # (3, 5): rows, columns
```
Column names stay camelCase (`salaryMin`) because the [[_Job Board|Job Board]] spec fixes field names across every slice.

### 4. New columns: `assign` and `pd.col`
`assign` returns a **new** DataFrame with extra columns and leaves the original untouched.[^2] Since 3.0, `pd.col("name")` builds an expression that replaces the usual `lambda df: df["name"]`.[^3]
```python
jobs.assign(salaryMid=(pd.col("salaryMin") + pd.col("salaryMax")) / 2)   # 3.0+
jobs.assign(salaryMid=lambda df: (df["salaryMin"] + df["salaryMax"]) / 2)  # same result, any version
# salaryMid → 50000.0, 87500.0, 66000.0
```
Why a callable at all? Inside a chain, there's no variable holding the *filtered* frame yet. The callable receives it.[^2]

### 5. Picking columns in a chain: `select` (3.1+)
`select` keeps only the columns you name, and keyword arguments add computed ones.[^4]
```python
jobs.select("title", spread=pd.col("salaryMax") - pd.col("salaryMin"))
#                    title  spread
# id
# 1           Data Analyst   10000
# 2   Senior Data Engineer   15000
# 3     Frontend Developer   12000
```

### 6. Dtypes you'll meet
| dtype | Holds | Missing marker |
|---|---|---|
| `int64`, `float64`, `bool` | NumPy numbers | `NaN` (an int column with a gap turns into `float64`) |
| `Int64`, `Float64`, `boolean` | nullable numbers | `pd.NA` (keeps integers as integers) |
| `str` | text (default since 3.0) | `NaN` |
| `datetime64[us]` | timestamps | `NaT` |

Source for the markers: the missing-data guide.[^5]
```python
pd.Series([1, None]).dtype                  # float64: the gap forced a float
pd.Series([1, None], dtype="Int64")         # 1, <NA>   dtype: Int64
```

## Gotchas

> [!warning] A Series assigned to a column aligns by index
> `df["new"] = some_series` matches by label. Rows whose label is missing in `some_series` get `NaN`, and the order of `some_series` is ignored.[^6]

> [!warning] An int column with one gap becomes float
> `45000` turns into `45000.0`. Use the nullable `Int64` dtype when integers must stay integers.[^5]

## Check yourself

> [!question]- `a` has index `[1, 2]`, `b` has index `[2, 3]`. What index does `a + b` have?
> The union `[1, 2, 3]`. Only label 2 has a value; 1 and 3 are `NaN`.

> [!question]- Why use `assign` with `pd.col(...)` or a lambda instead of a precomputed Series?
> Inside a method chain, the expression runs on the frame at that step (for example, after a filter), which you don't have a variable for.

> [!question]- What's the difference between `int64` and `Int64`?
> `int64` is NumPy and can't hold a missing value. `Int64` is pandas' nullable integer and uses `pd.NA`.

> [!ai] Verified (2026-11-29, pandas 3.1.1, NumPy 2.5.5, Python 3.14.10)
> Every snippet ran in a uv scratch project, and the `#` outputs are copied from the real run (trimmed). `mypy` 2.4.1 with pandas-stubs 3.1.0 rejects the `assign(...)["salaryMid"]` lambda line, a stub gap; the code runs fine.

## Related

[[pandas Overview]] · [[pandas Selecting Data]] · [[pandas Cleaning Data]] · [[pandas 3 Changes and Copy-on-Write]]

[^1]: [[src 2026-11-29 pandas docs]]: dsintro (Series, Vectorized operations and label alignment)
[^2]: [[src 2026-11-29 pandas docs]]: dsintro (Assigning new columns in method chains)
[^3]: [[src 2026-11-29 pandas docs]]: whatsnew v3.0.0 (`pd.col()` syntax)
[^4]: [[src 2026-11-29 pandas docs]]: whatsnew v3.1.0 (New method `DataFrame.select`); dsintro (Selecting columns in method chains)
[^5]: [[src 2026-11-29 pandas docs]]: missing_data (Values considered "missing")
[^6]: [[src 2026-11-29 pandas docs]]: indexing (Series Assignment and Index Alignment)

> [!lesson-nav] pandas · 2 of 13
> [[pandas Overview|← Previous]] · [[_pandas|Topic map]] · [[pandas 3 Changes and Copy-on-Write|Next → 3 Changes and Copy-on-Write]]
