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
aliases: [merge, join, concat, pandas join tables, validate, indicator]
tags: [pandas, python, data-analysis]
---

# pandas Merge Join and Concat

> [!abstract] In one breath
> `merge` joins two tables on key columns like SQL `JOIN`, `join` does the same on the index, and `concat` stacks tables on top of (or next to) each other.
> Always pass `how=` and `validate=`: they turn silent row explosions into loud errors.

## The story

"Applications per job, with the company name" needs three tables: `jobs`, `apps` and `companies`.
Two things can quietly go wrong. If `companies` has a company twice, every job of that company is **doubled**, and so is every count after it.
And the API export has an application for `jobId` 99, which doesn't exist. Is that a bug upstream, or a job you deleted?

## The picture

```mermaid
erDiagram
  COMPANY ||--o{ JOB : "companyId = id"
  JOB ||--o{ APPLICATION : "id = jobId"
```
*Each job has one company (many-to-one); each job has many applications (one-to-many). These shapes are what `validate=` checks.*[^1]

## How it works

Snippets live in `scripts/scrape/analysis/metrics.py`. `jobs` is the cleaned frame; `apps` and `companies` are loaded as in [[pandas Reading and Writing Data]].

### 1. `merge`: join on columns
**Pattern**
```python
left.merge(right, on="key", how="left", validate="many_to_one")
left.merge(right, left_on="a", right_on="b", suffixes=("_l", "_r"))   # different key names
```

| `how` | SQL | Keeps keys from |
|---|---|---|
| `"inner"` (default) | `INNER JOIN` | both (intersection) |
| `"left"` | `LEFT OUTER JOIN` | the left frame |
| `"right"` | `RIGHT OUTER JOIN` | the right frame |
| `"outer"` | `FULL OUTER JOIN` | either (union) |
| `"cross"` | `CROSS JOIN` | every pair of rows |

The table is from the merging guide.[^2] The `inner` default (and the `_x`/`_y` suffixes in 4) come from the function signature, checked in a real run.

**In the job board:** each job gets its company name.
```python
names = companies[["id", "name"]].rename(columns={"id": "companyId", "name": "companyName"})
jobs_co = jobs.merge(names, on="companyId", how="left", validate="many_to_one")
len(jobs), len(jobs_co)    # (11, 11)  ← same row count: no job was duplicated or lost
```
Why `how="left"`? A job whose company is missing should still be counted. `inner` would drop it silently.

### 2. `validate`: catch duplicate keys
`validate` checks key uniqueness **before** merging: `"one_to_one"`, `"one_to_many"`, `"many_to_one"`, `"many_to_many"`.[^3]
```python
dup = pd.concat([companies, companies.iloc[[0]]])     # Acme Data listed twice
jobs.merge(dup.rename(columns={"id": "companyId"}), on="companyId", validate="many_to_one")
# MergeError: Merge keys are not unique in right dataset; not a many-to-one merge
```
Without `validate`, this merge would succeed and quietly turn Acme's 3 jobs into 6.

### 3. `indicator`: find orphans
`indicator=True` adds a `_merge` column saying where each row came from: `left_only`, `right_only` or `both`.[^4]
```python
check = apps.merge(jobs[["id"]], left_on="jobId", right_on="id", how="outer",
                   indicator=True, suffixes=("_app", "_job"))
check["_merge"].value_counts()   # both 13, right_only 3, left_only 1
check.loc[check["_merge"] == "left_only", ["id_app", "jobId"]]   # application 14 → jobId 99
```
`right_only` are the 3 jobs nobody applied to. `left_only` is the orphan application: report it to the API team.

### 4. `suffixes`: same column name on both sides
`apps` and `jobs` both have `id` and `status`. pandas adds suffixes to tell them apart, `_x`/`_y` unless you say otherwise.[^5] Name them yourself:
```python
apps.merge(jobs, left_on="jobId", right_on="id", how="left", suffixes=("_app", "_job"))
# columns include id_app, status_app, id_job, status_job
```

### 5. `join`: on the index
`DataFrame.join` combines frames by index.[^6] It's handy when one side is a groupby result, whose index is the key.
```python
apps_per_job = apps.groupby("jobId").size().rename("applications")   # index: jobId
jobs.set_index("id").join(apps_per_job, how="left")["applications"].fillna(0).astype(int)
# {1: 2, 2: 1, 3: 3, 5: 0, 6: 1, 7: 2, 8: 2, 9: 0, 10: 0, 11: 1, 12: 1}
```
Why `fillna(0)` here when [[pandas Cleaning Data]] said not to invent values? A job with no matching applications really has **zero** applications. That's a fact, not a guess.

### 6. `concat`: stack frames
`concat` glues a list of frames along an axis, rows by default.[^7]
```python
pd.concat([august_jobs, november_jobs], ignore_index=True)   # one frame, fresh 0..n-1 index
```
Use it for "the same table in several files" (one CSV per scrape day). To add one row, the docs suggest making it a one-row frame and concatenating.[^7]

## Gotchas

> [!warning] Many-to-many multiplies rows
> If a key repeats on both sides, you get every combination (the Cartesian product).[^2] Check `len()` before and after, or let `validate` do it.

> [!warning] An outer merge turns int keys into floats
> Rows with no partner get `NaN` keys, so `id_app` printed as `14.0` (real run). Cast back, or use nullable `Int64` keys.

## Check yourself

> [!question]- Which `validate` value fits "jobs → companies"?
> `"many_to_one"`: many jobs per company, and each company key must be unique on the right.

> [!question]- How do you list applications whose job doesn't exist?
> Outer (or left) merge with `indicator=True`, then keep `_merge == "left_only"`.

> [!question]- `merge` or `concat` for 30 daily scrape files with the same columns?
> `concat`: same columns, more rows. `merge` matches rows by key.

> [!ai] Verified (2026-11-29, pandas 3.1.1, Python 3.14.10)
> Every snippet ran on the example data, including the real `MergeError` message, the `_merge` counts and the per-job counts above.

## Related

[[pandas GroupBy and Aggregation]] · [[pandas Pivot and Melt]] · [[pandas Analytics Workflow]] · [[_SQL|SQL]] (`JOIN`) · [[_Job Board|Job Board]] (domain model)

[^1]: [[src 2026-11-29 pandas docs]]: merging (Merge types: one-to-one, many-to-one, many-to-many)
[^2]: [[src 2026-11-29 pandas docs]]: merging (`how` table, many-to-many Cartesian product)
[^3]: [[src 2026-11-29 pandas docs]]: merging (Merge key uniqueness)
[^4]: [[src 2026-11-29 pandas docs]]: merging (Merge result indicator)
[^5]: [[src 2026-11-29 pandas docs]]: merging (Overlapping value columns)
[^6]: [[src 2026-11-29 pandas docs]]: merging (`DataFrame.join`)
[^7]: [[src 2026-11-29 pandas docs]]: merging (`concat`, Appending rows to a DataFrame)

> [!lesson-nav] pandas · 9 of 13
> [[pandas GroupBy and Aggregation|← Previous]] · [[_pandas|Topic map]] · [[pandas Pivot and Melt|Next → Pivot and Melt]]
