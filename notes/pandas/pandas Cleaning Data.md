---
type: howto
status: draft
sources: ["[[src 2026-11-29 pandas docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [missing values, isna, fillna, dropna, astype, to_numeric, drop_duplicates, outliers, IQR]
tags: [pandas, python, data-analysis, cleaning]
---

# pandas Cleaning Data

> [!abstract] In one breath
> Clean in a fixed order: **look**, fix **dtypes**, drop **duplicates**, decide what to do with **missing** values, then flag **outliers**.
> Each step is one or two pandas calls, but each needs a decision from you that pandas can't make.

## The story

The admin page shows "average max salary: €170,700". Nobody on the job board pays that.
The scraped `jobs.csv` has a job posted twice under two ids, a job with no salary, and an ML Engineer whose max salary is `990000` (someone typed an extra zero).
Every one of those skews the numbers. Text and date fixes come in the next note, [[pandas Text and Dates]].

## The picture

```mermaid
flowchart TB
  A["1. look<br/>info, isna, value_counts"] --> B["2. dtypes<br/>astype, to_numeric, map"]
  B --> C["3. duplicates<br/>duplicated, drop_duplicates"]
  C --> D["4. missing<br/>dropna / fillna / keep"]
  D --> E["5. outliers<br/>describe, quantile, IQR"]
  E --> F["clean jobs"]
```
*Duplicates go before missing values and outliers, so a doubled row doesn't count twice in medians and fences.*

## How it works

All snippets live in `scripts/scrape/analysis/clean.py` and start from:
```python
jobs = pd.read_csv(RAW / "jobs.csv", thousands=",")
```

### 1. Look before you touch
```python
jobs.info()                                  # one line per column: non-null count + dtype
jobs.isna().sum()[lambda s: s > 0]           # salaryMin 1, salaryMax 1
jobs["remote"].value_counts()                # yes 7, no 5  ← a text yes/no, not a bool
```
`info()` shows `salaryMin float64` with 11 non-null of 12. A gap in an integer column forces `float64`.[^1]

### 2. Fix dtypes
**Pattern:** `astype` when every value converts cleanly, `to_numeric(errors="coerce")` when some don't, `map` for codes.
```python
jobs = jobs.astype({"salaryMin": "Int64", "salaryMax": "Int64"})   # nullable ints, gaps → <NA>
jobs["remote"] = jobs["remote"].map({"yes": True, "no": False}).astype("boolean")

pd.to_numeric(pd.Series(["45000", "N/A", "60k"]), errors="coerce")  # [45000.0, nan, nan]
pd.to_numeric(pd.Series(["60k"]))     # ValueError: Unable to parse string '60k' at position 0
```
`errors="coerce"` turns anything unparsable into a missing value instead of raising.[^2] Count the new gaps afterwards, or you hide data loss.

### 3. Duplicates: decide what "the same" means
`duplicated()` marks repeats, and `drop_duplicates()` removes them. By default the **first** row of a duplicate set is kept (`keep="first"`, `"last"` or `False` for "drop all").[^3]
```python
jobs.duplicated().sum()                     # 0  ← every row has its own id!
key = ["companyId", "title", "location", "postedAt"]
jobs.duplicated(subset=key).sum()           # 1
jobs.loc[jobs.duplicated(subset=key, keep=False), ["id", "title"]]
#    id               title
# 2   3  Frontend Developer
# 3   4  Frontend Developer
jobs = jobs.drop_duplicates(subset=key, keep="first")   # 12 → 11 rows; id 4 goes
```
Why a `subset`? The scraper gave the repost a new id, so whole-row comparison finds nothing. "Same company, title, place and day" is the business definition of a repost.

### 4. Missing values: drop, fill, or keep
pandas marks missing values as `NaN`, `NaT` or `pd.NA` depending on dtype. Detect them with `isna()`/`notna()`, never with `== None` or `== np.nan`.[^1]

| Choice | Call | When |
|---|---|---|
| keep the gap | (nothing) | the stat should ignore it. Reductions skip missing values by default[^4] |
| drop the row | `dropna(subset=[...])` | the row is useless without that field |
| fill a value | `fillna(value)` or `fillna({"col": v})` | a sensible default exists |
| fill from neighbours | `ffill()` / `bfill()` | ordered data, like a time series |

Sources: the missing-data guide.[^4]

**In the job board:** job 5 (Backend Engineer) has no salary at all.
```python
len(jobs.dropna(subset=["salaryMin", "salaryMax"]))   # 10: drop it from salary stats
jobs["salaryMin"].fillna(jobs["salaryMin"].median())  # job 5 → 63500  ← an invented salary!
jobs["salaryMin"].mean()                               # 67500.0: the gap is skipped
jobs["salaryMin"].mean(skipna=False)                   # <NA>
```
We **keep** the gap. Filling a median would publish a salary the employer never offered, and the median stat already skips the gap.

### 5. Outliers: flag with a rule, then decide
**Pattern:** the **IQR fence** (interquartile range) flags values above `Q3 + 1.5 × (Q3 − Q1)`. `quantile` gives the quartiles.[^5]
```python
jobs["salaryMax"].describe()     # mean 170700, 50% 76000, max 990000  ← mean ≫ median: suspicious
q1, q3 = jobs["salaryMax"].quantile([0.25, 0.75])     # 70500, 92500
upper = q3 + 1.5 * (q3 - q1)                          # 125500.0
jobs.loc[jobs["salaryMax"] > upper, ["id", "title", "seniority", "salaryMax"]]
#    id           title seniority  salaryMax
# 5   6  Staff Engineer      lead     150000   ← real: a lead salary
# 6   7     ML Engineer    senior     990000   ← typo
```
The fence flagged two jobs, and only one is wrong. So the fix uses a **domain rule** ("no posting on this board pays over €500k"), not the fence:
```python
jobs.loc[jobs["salaryMax"] > 500_000, "salaryMax"] = pd.NA   # unknown beats wrong
jobs["salaryMax"].describe()     # mean 79667, 50% 74000, max 150000
```

| Option | Call | Trade-off |
|---|---|---|
| set to missing | `.loc[mask, col] = pd.NA` | honest, loses the row from that stat |
| cap (winsorize) | `.clip(upper=125_500)` | keeps the row, but the value is made up |
| drop the row | `df[~mask]` | loses every other field of that job too |

> [!ai] Added context, not from a source
> The 1.5 × IQR rule is a common statistics convention (Tukey's fences), not something the pandas docs define. `clip` was checked in a real run (max became 125500), not against a captured docs page.

## Gotchas

> [!warning] `duplicated()` without `subset` misses reposts
> A unique `id` makes every row unique. Decide which columns define "the same thing".

> [!warning] Mean hides outliers, median shrugs them off
> One typo moved the mean from about €80k to €171k, while the median barely moved. Report medians for salaries.

## Check yourself

> [!question]- Why drop duplicates before computing the outlier fence?
> A doubled row counts twice in the quartiles and in every later stat.

> [!question]- When is `fillna(median)` the wrong fix?
> When the value is a fact someone else owns, like a salary. Filling invents data. Keep the gap or drop the row.

> [!question]- The IQR fence flags a €150k lead salary. Remove it?
> No. A fence flags candidates; you check them against domain rules and only fix the ones that are wrong.

> [!ai] Verified (2026-11-29, pandas 3.1.1, Python 3.14.10)
> All snippets ran in this order on the example `jobs.csv`, and every number above is from that run (63500 median, the 125500 fence, describe before and after). The order-of-steps diagram is this note's recommendation, not a docs rule.

## Related

[[pandas Reading and Writing Data]] · [[pandas Text and Dates]] · [[pandas GroupBy and Aggregation]] · [[pandas Analytics Workflow]]

[^1]: [[src 2026-11-29 pandas docs]]: missing_data (Values considered "missing", equality warning)
[^2]: [[src 2026-11-29 pandas docs]]: basics (object conversion, `to_numeric` with `errors="coerce"`)
[^3]: [[src 2026-11-29 pandas docs]]: indexing (Duplicate data)
[^4]: [[src 2026-11-29 pandas docs]]: missing_data (Calculations with missing data, Dropping, Filling)
[^5]: [[src 2026-11-29 pandas docs]]: basics (descriptive statistics, `quantile`)

> [!lesson-nav] pandas · 6 of 13
> [[pandas Selecting Data|← Previous]] · [[_pandas|Topic map]] · [[pandas Text and Dates|Next → Text and Dates]]
