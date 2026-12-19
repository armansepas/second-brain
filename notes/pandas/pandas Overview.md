---
type: concept
status: draft
sources: ["[[src 2026-11-29 pandas docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior]
aliases: [pandas intro, what is pandas]
tags: [pandas, python, data-analysis]
---

# pandas Overview

> [!abstract] In one breath
> pandas is the Python library for tables: load a file into a **DataFrame**, clean it, group and join it, and write the answer out (v3.1.1, 2026-11).
> You reach for it whenever "open it in a spreadsheet" stops scaling or needs to run again tomorrow.

## The story

You own `scripts/scrape/` in the [[_Job Board|Job Board]] monorepo. The admin page needs **salary statistics per seniority, applications per job, and trending tags per month**.
The raw data is messy: a scraped `jobs.csv` with `"45,000"` as text, `"Senior "` with a trailing space, a duplicated posting and a typo salary of 990,000. The API exports applications as JSON lines and companies as nested JSON.
Doing this by hand in a spreadsheet works once. You need a script that re-runs every night and gives the same answer.

## The picture

```mermaid
flowchart TB
  subgraph in["Read"]
    A["jobs.csv<br/>(scraper)"]
    B["applications.jsonl<br/>(API export)"]
    C["companies.json<br/>(nested)"]
  end
  subgraph work["Work in DataFrames"]
    D["clean<br/>dtypes, missing, duplicates"] --> E["combine<br/>merge, groupby, pivot"]
  end
  subgraph out["Write"]
    F["Parquet files<br/>for the admin page"]
  end
  A --> D
  B --> D
  C --> D
  E --> F
```
*Readers return DataFrames, the work happens in memory, and writers are DataFrame methods (`read_csv` in, `to_parquet` out).*[^1]

## How it works

### 1. Two structures
- A **Series** is one labeled column: values plus an **index** (the row labels).[^2]
- A **DataFrame** is a table of Series sharing one index. The docs call it "like a spreadsheet or SQL table, or a dict of Series objects".[^2]

Details: [[pandas Series and DataFrame]].

### 2. Readers and writers
**Pattern:** a top-level `pd.read_<format>()` returns a DataFrame. A method `df.to_<format>()` writes one.[^1]
```python
import pandas as pd

jobs = pd.read_csv("data/raw/jobs.csv")              # file → DataFrame
jobs.to_parquet("data/processed/jobs.parquet")       # DataFrame → file (keeps dtypes)
```
Details: [[pandas Reading and Writing Data]].

### 3. Vectorized, label-aligned operations
You don't loop over rows. You write column-level expressions, and pandas lines values up **by label**, not by position.[^2]
```python
jobs["salaryMid"] = (jobs["salaryMin"] + jobs["salaryMax"]) / 2   # one line for every row
```

### 4. The analysis verbs
| You want to… | pandas verb | Note |
|---|---|---|
| pick rows and columns | `[]`, `.loc`, `.iloc`, masks | [[pandas Selecting Data]] |
| fix missing values, dtypes, duplicates, outliers | `isna`, `astype`, `drop_duplicates`, `quantile` | [[pandas Cleaning Data]] |
| fix text and dates | `.str`, `to_datetime`, `.dt` | [[pandas Text and Dates]] |
| summarize per group | `groupby().agg()` | [[pandas GroupBy and Aggregation]] |
| combine tables | `merge`, `join`, `concat` | [[pandas Merge Join and Concat]] |
| reshape | `pivot_table`, `melt` | [[pandas Pivot and Melt]] |
| bucket by time | `resample`, `rolling` | [[pandas Time Series Basics]] |
| a quick chart | `.plot` | [[pandas Plotting]] |

### 5. What pandas 3 changed
Copy-on-Write is the only mode, strings get their own `str` dtype, and dates parse to microseconds. Old tutorials break in small ways, so read [[pandas 3 Changes and Copy-on-Write]] early.[^3]

## Setup

The scratch project for this topic uses **uv** (*no topic yet*: a fast Python package and project manager).
```bash
cd scripts/scrape
uv add pandas pyarrow matplotlib     # pyarrow: Parquet + fast str dtype; matplotlib: .plot
uv run python analysis/report.py
```
pandas 3.0 needs Python 3.11+, and 3.1 needs NumPy 2.0.2+.[^3] PyArrow (*no topic yet*: the Apache Arrow library for Python) is optional, but the `str` dtype uses it for speed and falls back to `object` storage without it, and `to_parquet` needs it now that the `fastparquet` engine is deprecated (3.1).[^3]

## Use it when / skip it when

| Use it when | Skip it when |
|---|---|
| the data fits comfortably in one machine's memory | the data is too big for one machine |
| you need cleaning, joins and reports in a re-runnable script | one SQL query in [[_PostgreSQL\|PostgreSQL]] already answers it |
| other Python tools (plots, ML) take the result next | you need a live, multi-user app (that's the web app's job) |

> [!ai] Added context, not from a source
> For larger-than-memory data, people commonly reach for Polars or DuckDB (*no topic yet* for both). Neither was checked for this note.

## Check yourself

> [!question]- What's the difference between a Series and a DataFrame?
> A Series is one labeled column. A DataFrame is several columns that share one index (row labels).

> [!question]- How do you write a DataFrame to Parquet, and where does the function live?
> `df.to_parquet(path)`. Writers are DataFrame **methods**; readers like `pd.read_csv` are top-level **functions**.

> [!question]- Why does `jobs["salaryMin"] + jobs["salaryMax"]` not need a loop?
> Operations are vectorized over whole columns, and values are matched by index label.

> [!ai] Verified (2026-11-29, pandas 3.1.1, pyarrow 26.0.1, Python 3.14.10)
> The read → write snippet and the `salaryMid` line run as part of the scratch pipeline in [[pandas Analytics Workflow]].

## Related

[[_pandas|pandas]] · [[pandas Series and DataFrame]] · [[pandas Analytics Workflow]] · [[_Web Scraping|Web Scraping]] · [[_SQL|SQL]] · [[_Job Board|Job Board]]

[^1]: [[src 2026-11-29 pandas docs]]: io (reader/writer table)
[^2]: [[src 2026-11-29 pandas docs]]: dsintro (Series, DataFrame, alignment)
[^3]: [[src 2026-11-29 pandas docs]]: whatsnew v3.0.0 and v3.1.0 (string dtype, Copy-on-Write, minimum versions)

> [!lesson-nav] pandas · 1 of 13
> [[_pandas|← Previous]] · [[_pandas|Topic map]] · [[pandas Series and DataFrame|Next → Series and DataFrame]]
