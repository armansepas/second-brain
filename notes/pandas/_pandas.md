---
type: map
status: draft
sources: ["[[src 2026-11-29 pandas docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [pandas, pandas map]
tags: [pandas, python, data-analysis]
---

# pandas

> [!abstract] What this topic is
> pandas is Python's table library: read files into DataFrames, clean them, group, join and reshape them, and write results out (v3.1.1, 2026-11).
> By the end you can turn the job board's messy exports into the admin page's salary stats, applications per job and tag trends, as a nightly script.

## The running example

You own `scripts/scrape/` in the [[_Job Board|Job Board]] monorepo. The scraper (see [[_Web Scraping|Web Scraping]]) drops a messy `jobs.csv`; the API exports `applications.jsonl` and a nested `companies.json`.
Each note fixes or computes one piece, until [[pandas Analytics Workflow]] runs it all as one tested script that writes Parquet tables for the admin page.

## The journey

```mermaid
flowchart LR
  subgraph why["Why"]
    A["pandas Overview"]
  end
  subgraph core["Core"]
    B["pandas Series and DataFrame"] --> C["pandas 3 Changes and Copy-on-Write"] --> D["pandas Reading and Writing Data"] --> E["pandas Selecting Data"]
  end
  subgraph clean["Clean"]
    F["pandas Cleaning Data"] --> G["pandas Text and Dates"]
  end
  subgraph analyse["Analyse"]
    H["pandas GroupBy and Aggregation"] --> I["pandas Merge Join and Concat"] --> J["pandas Pivot and Melt"] --> K["pandas Time Series Basics"]
  end
  subgraph ship["Ship"]
    L["pandas Plotting"] --> M["pandas Analytics Workflow"]
  end
  A --> B
  E --> F
  G --> H
  K --> L
  class A,B,C,D,E,F,G,H,I,J,K,L,M internal-link
```
*Click a box to open that note. Read left to right; the last note assembles everything.*

## Reading order

| # | Note | You'll learn | The job board analysis gets… |
|---|---|---|---|
| 1 | [[pandas Overview]] | what pandas is for, setup | the plan: read → clean → combine → write |
| 2 | [[pandas Series and DataFrame]] | index, alignment, dtypes, `assign`, `pd.col`, `select` | its first `jobs` frame and a salary midpoint |
| 3 | [[pandas 3 Changes and Copy-on-Write]] | CoW, chained assignment, `str` dtype, µs dates, 3.1 deprecations | code that doesn't silently do nothing |
| 4 | [[pandas Reading and Writing Data]] | CSV, JSON lines, nested JSON, Parquet | all three inputs loaded with the right dtypes |
| 5 | [[pandas Selecting Data]] | `[]`, `.loc`, `.iloc`, masks, `query`, setting values | "remote jobs in Berlin", drafts marked closed |
| 6 | [[pandas Cleaning Data]] | missing values, dtypes, duplicates, outliers | the repost dropped, the €990k typo removed |
| 7 | [[pandas Text and Dates]] | `.str`, `to_datetime`, `.dt`, time zones | one spelling per seniority, parsed dates, split tags |
| 8 | [[pandas GroupBy and Aggregation]] | split-apply-combine, named agg, `transform`, `explode` | median salary per seniority, top tags |
| 9 | [[pandas Merge Join and Concat]] | `merge`, `validate`, `indicator`, `join`, `concat` | applications per job with company names, orphan check |
| 10 | [[pandas Pivot and Melt]] | long vs wide, `pivot_table`, `melt`, `cut` | a seniority × remote grid, salary bands |
| 11 | [[pandas Time Series Basics]] | `resample`, aliases, `rolling`, `pd.Grouper` | jobs per month, applications per week, tag trend |
| 12 | [[pandas Plotting]] | `.plot` kinds, saving charts | quick sanity charts |
| 13 | [[pandas Analytics Workflow]] | functions, method chains, `.pipe`, checks | the nightly `report.py` writing Parquet |

## Practice

*Coming next.*

| Kind | Note | Trains |
|---|---|---|
| — | none yet | — |

## Reference

- [[pandas 3 Changes and Copy-on-Write]] doubles as the migration cheatsheet for old tutorials.
- Source: [[src 2026-11-29 pandas docs]] (pandas docs at tag v3.1.1)

## Related topics

- [[_Web Scraping|Web Scraping]]: produces the `jobs.csv` this topic cleans
- [[_SQL|SQL]]: `groupby` ≈ `GROUP BY`, `merge` ≈ `JOIN`, masks ≈ `WHERE`
- [[_PostgreSQL|PostgreSQL]]: where the job board's real data lives
- [[_Job Board|Job Board]]: the domain model and folder layout
- Tools with *no topic yet*: NumPy, PyArrow, matplotlib, uv, Jupyter, Polars

## Not covered yet

MultiIndex and advanced indexing · window functions beyond `rolling` (expanding, ewm) · categorical dtype · `read_sql` / `to_sql`, Excel, HDF5, Iceberg · Styler (formatted tables) · performance and scaling (chunks, `enhancingperf`, Arrow backend) · `apply` and user-defined functions in depth · testing with `pandas.testing` · the unreleased 3.2 changes

> [!lesson-nav] pandas
> [[Web Scraping Storing Results|← Previous]] · [[index|All topics]] · [[pandas Overview|Next → Overview]]
