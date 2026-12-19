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
aliases: [groupby, agg, named aggregation, transform, split-apply-combine, value_counts, explode]
tags: [pandas, python, data-analysis]
---

# pandas GroupBy and Aggregation

> [!abstract] In one breath
> `groupby` **splits** rows into groups, **applies** a function to each, and **combines** the answers: one row per group for `agg`, one value per original row for `transform`.
> It's pandas' `GROUP BY`, and it answers "median salary per seniority" in one line.

## The story

The admin page's first widget: **median salary per seniority**, with how many jobs back each number.
A second one: **the top tags**, but each job stores its tags as one `"python|spark|sql"` string.
A third: for each job, **how far is it from the median of its own seniority?** That's a per-row answer computed from a per-group stat.

## The picture

```mermaid
flowchart LR
  A["jobs<br/>11 rows"] -->|"split by seniority"| B["junior: 2<br/>mid: 5<br/>senior: 3<br/>lead: 1"]
  B -->|"apply median"| C["42000<br/>67000<br/>82500<br/>135000"]
  C -->|"combine: agg"| D["4 rows<br/>one per group"]
  C -->|"combine: transform"| E["11 rows<br/>group value on each row"]
```
*Aggregation reduces each group to one row; transformation keeps the original shape.*[^1]

## How it works

Snippets live in `scripts/scrape/analysis/metrics.py`. `jobs` is the cleaned frame from [[pandas Cleaning Data]], plus a midpoint:
```python
jobs = jobs.assign(salaryMid=(pd.col("salaryMin") + pd.col("salaryMax")) / 2)
```

### 1. One key, one statistic
**Pattern:** `df.groupby(key)[column].stat()`
```python
jobs.groupby("seniority")["salaryMid"].median()
# junior     42000.0
# lead      135000.0
# mid        67000.0
# senior     82500.0
```
Group keys become the index and are sorted. `as_index=False` keeps them as a column instead.[^2]

### 2. Named aggregation: several stats, your column names
**Pattern:** `agg(output_name=("column", "function"))`[^3]
```python
stats = jobs.groupby("seniority").agg(
    jobs=("id", "count"),              # how many jobs back the number
    medianMid=("salaryMid", "median"),
    maxSalary=("salaryMax", "max"),
)
#            jobs  medianMid  maxSalary
# junior        2    42000.0      55000
# lead          1   135000.0     150000
# mid           5    67000.0      78000
# senior        3    82500.0      95000
```
Why not `agg({"salaryMid": "median"})`? A dict keeps the input names, so two stats on one column collide. Named aggregation names every output.

### 3. `count` vs `size`
```python
jobs.groupby("seniority")["salaryMax"].count()   # mid 4, senior 2: non-missing values only
jobs.groupby("seniority").size()                 # mid 5, senior 3: all rows
```
Use `size` for "how many jobs", `count` for "how many jobs have a salary".

### 4. Several keys
```python
jobs.groupby(["seniority", "remote"])["salaryMid"].mean().round(0)
# mid     False    71500.0
#         True     66000.0
# senior  True     82500.0   …
```
The result has a two-level index (a MultiIndex). To lay it out as a grid, see [[pandas Pivot and Melt]].

### 5. `transform`: a group stat on every row
A transformation returns a result "indexed the same as the one being grouped", so you can add it as a column.[^4]
```python
jobs["vsSeniorityMedian"] = jobs["salaryMid"] - jobs.groupby("seniority")["salaryMid"].transform("median")
#                 title seniority  salaryMid  vsSeniorityMedian
#          Data Analyst    junior    50000.0             8000.0
#    Frontend Developer       mid    66000.0            -1000.0
#      Junior Developer    junior    34000.0            -8000.0
```

### 6. `filter`: drop whole groups
```python
jobs.groupby("seniority").filter(lambda g: len(g) >= 2)   # drops "lead": one job isn't a statistic
```
A filtration returns the original rows of the groups that pass.[^5]

### 7. Counting tags: `explode` + `value_counts`
`explode` turns each list element into its own row, repeating the other columns.[^6]
```python
tags = jobs.assign(tag=jobs["tags"].str.split("|")).explode("tag")   # 11 jobs → 23 job-tag rows
tags["tag"].value_counts().head(5)
# python 5 · sql 4 · pandas 2 · react 2 · spark 1
```

## Use it when / skip it when

| Use | For |
|---|---|
| `agg` | one row per group (a report table) |
| `transform` | a group stat next to each row (ranks, share of group, fill per group) |
| `filter` | removing small or irrelevant groups |
| `apply` | last resort: built-in steps are "more efficient than using the `apply` method with a user-defined Python function"[^7] |

## Gotchas

> [!warning] Rows with a missing key disappear
> `groupby` drops `NaN` keys by default. Pass `dropna=False` to keep them as their own group (real run: `{'a': 4}` vs `{'a': 4, nan: 2}`).[^8]

> [!warning] A one-job group gives a "median" too
> `lead` shows €135,000 from a single posting. Always show the count next to the stat.

## Check yourself

> [!question]- `agg` or `transform` for "each job's salary as a % of its seniority's median"?
> `transform("median")`: it returns a value per original row, so you can divide row by row.

> [!question]- Why did `count()` say mid = 4 when there are 5 mid jobs?
> `count` skips missing values: one mid job has no salary. `size` counts rows.

> [!question]- How do you count tags stored as `"a|b|c"` strings?
> `.str.split("|")`, then `explode` the lists into rows, then `value_counts()`.

> [!ai] Verified (2026-11-29, pandas 3.1.1, Python 3.14.10)
> Every snippet ran on the cleaned example data; outputs are copied from the run (trimmed to the rows shown).

## Related

[[pandas Cleaning Data]] · [[pandas Merge Join and Concat]] · [[pandas Pivot and Melt]] · [[pandas Time Series Basics]] · [[_SQL|SQL]] (`GROUP BY`)

[^1]: [[src 2026-11-29 pandas docs]]: groupby (intro: split-apply-combine)
[^2]: [[src 2026-11-29 pandas docs]]: groupby (Aggregation, `as_index=False`; GroupBy sorting)
[^3]: [[src 2026-11-29 pandas docs]]: groupby (Named aggregation)
[^4]: [[src 2026-11-29 pandas docs]]: groupby (Transformation)
[^5]: [[src 2026-11-29 pandas docs]]: groupby (Filtration)
[^6]: [[src 2026-11-29 pandas docs]]: reshaping (`explode`)
[^7]: [[src 2026-11-29 pandas docs]]: groupby (intro note; Flexible apply)
[^8]: [[src 2026-11-29 pandas docs]]: groupby (GroupBy dropna)

> [!lesson-nav] pandas · 8 of 13
> [[pandas Text and Dates|← Previous]] · [[_pandas|Topic map]] · [[pandas Merge Join and Concat|Next → Merge Join and Concat]]
