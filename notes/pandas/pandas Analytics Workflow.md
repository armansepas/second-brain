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
aliases: [pandas pipeline, method chaining, DataFrame.pipe, pandas project structure]
tags: [pandas, python, data-analysis, workflow]
---

# pandas Analytics Workflow

> [!abstract] In one breath
> A re-runnable analysis is a small pipeline: **load → clean → check → compute → write**, each step a function that takes and returns a DataFrame, glued with method chains and `.pipe`.
> The checks fail loudly, so a bad scrape stops the nightly job instead of publishing wrong salaries.

## The story

Every note so far was a snippet you ran by hand. The admin page needs fresh numbers every night, from a cron job nobody watches.
So the pieces become one script, `scripts/scrape/analysis/report.py`, that writes three Parquet tables the web app reads: salary stats, applications per job, and the tag trend.
If tomorrow's scrape has a new seniority spelling like `"intern"`, the script should stop with a clear message, not silently drop those rows.

## The picture

```mermaid
flowchart LR
  L["load()<br/>read_csv, read_json, json_normalize"] --> C["clean_jobs()<br/>dedupe, normalize, parse, null typos"]
  C --> K{"check()<br/>asserts"}
  K -->|"fails"| X["stop: AssertionError<br/>nothing written"]
  K -->|"passes"| S["salary_stats()"]
  K --> A["apps_per_job()"]
  K --> T["tag_trend()"]
  S --> P["data/processed/*.parquet"]
  A --> P
  T --> P
  P --> W["apps/web admin page"]
```
*Each box is one function: DataFrame in, DataFrame out. The check gate sits before anything is written.*

## Where the files live

```text
job-board/scripts/scrape/
├─ data/
│  ├─ raw/              # jobs.csv (scraper), applications.jsonl, companies.json (API export)
│  └─ processed/        # salary_stats.parquet, apps_per_job.parquet, tag_trend.parquet
├─ analysis/
│  └─ report.py         # this pipeline
└─ pyproject.toml       # uv project: pandas, pyarrow, matplotlib
```

| Path | Why it lives there |
|---|---|
| `data/raw/` | inputs are never edited by hand, so a re-run starts from the same files |
| `data/processed/` | the only thing other apps read; Parquet keeps dtypes ([[pandas Reading and Writing Data]]) |
| `analysis/report.py` | Python tooling stays in `scripts/scrape`, outside the TypeScript build ([[_Job Board\|Job Board]] layout) |

## How it works

### 1. Steps as functions
**Pattern**
```python
def step(df: pd.DataFrame) -> pd.DataFrame:   # takes a frame, returns a new one, changes nothing outside
    return df.assign(...)
```
Why not one long script? Each function can be tested on a 3-row frame, and `main()` reads like the diagram.

### 2. Method chains inside a step
A **method chain** writes several steps as one expression, each method returning a new DataFrame. `assign` with callables or `pd.col` refers to the frame *at that point* in the chain.[^1]
```python
def clean_jobs(jobs: pd.DataFrame) -> pd.DataFrame:
    return (
        jobs
        .drop_duplicates(subset=["companyId", "title", "location", "postedAt"])   # reposts
        .assign(
            seniority=pd.col("seniority").str.strip().str.lower(),                  # "Senior " → "senior"
            remote=lambda df: df["remote"].map({"yes": True, "no": False}).astype("boolean"),
            postedAt=lambda df: pd.to_datetime(df["postedAt"], format="%Y-%m-%d", errors="coerce"),
            salaryMax=lambda df: df["salaryMax"].mask(df["salaryMax"] > 500_000),   # typo → <NA>
        )
        .assign(salaryMid=(pd.col("salaryMin") + pd.col("salaryMax")) / 2)          # uses the fixed salaryMax
    )
```
`mask(cond)` replaces values where `cond` is true with missing, the inverse of `where`.[^2] It's the chain-friendly version of `.loc[cond, col] = pd.NA`.

Why two `assign` calls? Readability: the first block **fixes** raw columns, the second **derives** new ones. One call would work too, because `assign` evaluates its arguments in order, so later ones see columns set earlier in the same call.[^1]

> [!ai] Added context, not from a source
> The docs state the in-order rule for columns *created* earlier. A real run confirmed it also holds for a column *overwritten* earlier: `df.assign(a=pd.col("a") * 10, b=pd.col("a") + 1)` gave `b = [11, 21]` from `a = [1, 2]`.

### 3. `.pipe` for your own functions
`pipe` puts a plain function into a chain: `df.pipe(f)` is `f(df)`.[^3]
```python
jobs = clean_jobs(jobs).pipe(check)    # reads left to right, same as check(clean_jobs(jobs))
```

### 4. Checks that stop the job
```python
def check(jobs: pd.DataFrame) -> pd.DataFrame:
    assert jobs["id"].is_unique, "duplicate job ids"
    assert jobs["seniority"].isin(["junior", "mid", "senior", "lead"]).all(), "unknown seniority"
    bad = jobs["salaryMin"] > jobs["salaryMax"]            # <NA> where either side is missing
    assert not bad.fillna(False).any(), "salaryMin above salaryMax"
    return jobs                                            # return the frame so .pipe can continue
```
With one seniority changed to `"intern"`, the run stops with `AssertionError: unknown seniority`.

> [!ai] Added context, not from a source
> `assert` is skipped when Python runs with `-O`. For a job others depend on, raise a `ValueError` instead, or validate with a schema library such as pandera (*no topic yet*), which wasn't checked here.

### 5. Compute the tables
Each table is one earlier note's idea:

| Function | Built from | Output |
|---|---|---|
| `salary_stats` | named aggregation ([[pandas GroupBy and Aggregation]]) | one row per seniority |
| `apps_per_job` | two `merge`s with `validate` ([[pandas Merge Join and Concat]]) | one row per job |
| `tag_trend` | `explode` + `pivot_table` with `pd.Grouper` ([[pandas Time Series Basics]]) | one row per month, one column per tag |

### 6. Write once, at the end
```python
OUT.mkdir(exist_ok=True)
salary_stats(jobs).to_parquet(OUT / "salary_stats.parquet", index=False)
tag_trend(jobs).to_parquet(OUT / "tag_trend.parquet")   # keep the index: it IS the month
```
Nothing is written until every check passed, so the web app never reads a half-updated set.

## Real implementation

> [!example]- `scripts/scrape/analysis/report.py`: the whole nightly pipeline
> ```python
> """Nightly job-board analytics: raw exports in, Parquet tables out."""
> from pathlib import Path
> import json
> import pandas as pd
>
> ROOT = Path(__file__).resolve().parent.parent      # scripts/scrape/
> RAW = ROOT / "data" / "raw"
> OUT = ROOT / "data" / "processed"
>
>
> def load() -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
>     # Int64: salaries with gaps stay integers; thousands: "45,000" → 45000
>     jobs = pd.read_csv(RAW / "jobs.csv", thousands=",", dtype={"salaryMin": "Int64", "salaryMax": "Int64"})
>     apps = pd.read_json(RAW / "applications.jsonl", lines=True)
>     companies = pd.json_normalize(json.loads((RAW / "companies.json").read_text()))   # links.website
>     return jobs, apps, companies
>
>
> def clean_jobs(jobs: pd.DataFrame) -> pd.DataFrame:
>     return (
>         jobs
>         .drop_duplicates(subset=["companyId", "title", "location", "postedAt"])
>         .assign(
>             seniority=pd.col("seniority").str.strip().str.lower(),
>             remote=lambda df: df["remote"].map({"yes": True, "no": False}).astype("boolean"),
>             postedAt=lambda df: pd.to_datetime(df["postedAt"], format="%Y-%m-%d", errors="coerce"),
>             salaryMax=lambda df: df["salaryMax"].mask(df["salaryMax"] > 500_000),
>         )
>         .assign(salaryMid=(pd.col("salaryMin") + pd.col("salaryMax")) / 2)
>     )
>
>
> def check(jobs: pd.DataFrame) -> pd.DataFrame:
>     assert jobs["id"].is_unique, "duplicate job ids"
>     assert jobs["seniority"].isin(["junior", "mid", "senior", "lead"]).all(), "unknown seniority"
>     bad = jobs["salaryMin"] > jobs["salaryMax"]
>     assert not bad.fillna(False).any(), "salaryMin above salaryMax"
>     return jobs
>
>
> def salary_stats(jobs: pd.DataFrame) -> pd.DataFrame:
>     return (
>         jobs.groupby("seniority", as_index=False)
>         .agg(jobs=("id", "count"), medianMid=("salaryMid", "median"), p90Max=("salaryMax", lambda s: s.quantile(0.9)))
>         .sort_values("medianMid")
>     )
>
>
> def apps_per_job(jobs: pd.DataFrame, apps: pd.DataFrame, companies: pd.DataFrame) -> pd.DataFrame:
>     counts = apps.groupby("jobId").size().rename("applications").reset_index()
>     return (
>         jobs[["id", "companyId", "title"]]
>         .merge(companies[["id", "name"]].rename(columns={"id": "companyId", "name": "company"}), on="companyId", how="left", validate="many_to_one")
>         .merge(counts, left_on="id", right_on="jobId", how="left", validate="one_to_one")
>         .assign(applications=lambda df: df["applications"].fillna(0).astype("int64"))   # no match = 0 applications
>         .drop(columns=["jobId"])
>         .sort_values("applications", ascending=False)
>     )
>
>
> def tag_trend(jobs: pd.DataFrame) -> pd.DataFrame:
>     return (
>         jobs.assign(tag=pd.col("tags").str.split("|"))
>         .explode("tag")
>         .dropna(subset=["postedAt"])                    # a job with no date can't sit in a month
>         .pivot_table(index=pd.Grouper(key="postedAt", freq="ME"), columns="tag", values="id", aggfunc="count", fill_value=0)
>     )
>
>
> def main() -> None:
>     jobs, apps, companies = load()
>     jobs = clean_jobs(jobs).pipe(check)
>     OUT.mkdir(exist_ok=True)
>     salary_stats(jobs).to_parquet(OUT / "salary_stats.parquet", index=False)
>     apps_per_job(jobs, apps, companies).to_parquet(OUT / "apps_per_job.parquet", index=False)
>     tag_trend(jobs).to_parquet(OUT / "tag_trend.parquet")
>
>
> if __name__ == "__main__":
>     main()
> ```

**Output** of `salary_stats` on the example data:
```text
  seniority  jobs  medianMid    p90Max
0    junior     2    42000.0   53300.0
2       mid     5    67000.0   76800.0
3    senior     3    82500.0   94000.0
1      lead     1   135000.0  150000.0
```
And the top of `apps_per_job`: Frontend Developer (Globex UI) 3, Data Analyst (Acme Data) 2, Data Scientist and ML Engineer (Umbrella AI) 2 each.

## Gotchas

> [!warning] Don't mutate the input inside a step
> `df["x"] = ...` inside a function changes the caller's frame. Return `df.assign(...)` instead, so each step is safe to re-run in a notebook.

> [!warning] Silent row loss between steps
> `dropna`, `inner` merges and `errors="coerce"` all drop or blank rows quietly. Log `len()` and missing counts after each step, or assert on them.

## Check yourself

> [!question]- Why does every step take and return a DataFrame?
> So steps chain with `.pipe`, test in isolation, and never depend on hidden state.

> [!question]- Why write the Parquet files only after `check()`?
> A failing check stops the run before anything is written, so the web app keeps yesterday's good tables.

> [!question]- `salaryMid` must use the masked `salaryMax`. Does it?
> Yes: `assign` runs its arguments in order, so anything after the mask sees the fixed column. The split into two calls is for readability (fix, then derive).

> [!ai] Verified (2026-11-29, pandas 3.1.1, PyArrow 26.0.1, Python 3.14.10, mypy 2.4.1 + pandas-stubs 3.1.0)
> `report.py` passes `mypy --strict`, runs end to end on the example data, and writes the three Parquet files; the output above is from that run. The `"intern"` test really raised `AssertionError: unknown seniority`.

## Related

[[_pandas|pandas]] · [[pandas Cleaning Data]] · [[pandas GroupBy and Aggregation]] · [[pandas Merge Join and Concat]] · [[pandas Time Series Basics]] · [[_Web Scraping|Web Scraping]] · [[_Job Board|Job Board]]

[^1]: [[src 2026-11-29 pandas docs]]: dsintro (Assigning new columns in method chains)
[^2]: [[src 2026-11-29 pandas docs]]: indexing (The `where` method and masking, Mask)
[^3]: [[src 2026-11-29 pandas docs]]: basics (Tablewise function application: `pipe`)

> [!lesson-nav] pandas · 13 of 13
> [[pandas Plotting|← Previous]] · [[_pandas|Topic map]] · [[_Pydantic|Next → Pydantic]]
