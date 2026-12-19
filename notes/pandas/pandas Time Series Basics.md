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
aliases: [resample, DatetimeIndex, rolling, date_range, pd.Grouper, offset aliases, pandas time series]
tags: [pandas, python, data-analysis, time-series]
---

# pandas Time Series Basics

> [!abstract] In one breath
> Put timestamps in a **DatetimeIndex**, then `resample("ME")` buckets rows by calendar period ("a time-based groupby"), `rolling(n)` smooths over a sliding window, and string slices like `.loc["2026-09"]` pick whole months.
> Frequencies are short aliases: `D` day, `W-MON` week ending Monday, `ME` month end, `MS` month start.

## The story

The admin dashboard needs two trend lines: **jobs posted per month** and **applications per week**, plus a smoothed 4-week line so one busy week doesn't look like a boom.
And for the "trending tags" widget: **how often each tag appears per month**.
Grouping by `postedAt.dt.month` would work until the data spans two years and January 2026 merges with January 2027.

## The picture

```mermaid
flowchart LR
  A["apps<br/>createdAt (UTC)"] -->|"set_index + sort_index"| B["DatetimeIndex"]
  B -->|"resample('W-MON').count()"| C["applications per week"]
  C -->|"rolling(4, min_periods=1).sum()"| D["4-week rolling total"]
  B -->|"resample('ME').count()"| E["per month"]
  E -->|"pct_change()"| F["month over month %"]
```
*`resample` buckets by real calendar periods; `rolling` slides a fixed-size window over the result.*[^1][^2]

## How it works

Snippets live in `scripts/scrape/analysis/trends.py`. `jobs` and `apps` are cleaned as in [[pandas Text and Dates]] (`postedAt` and `createdAt` parsed).

### 1. A DatetimeIndex
```python
posted = jobs.dropna(subset=["postedAt"]).set_index("postedAt").sort_index()   # NaT rows can't be placed in time
```
Sort it: on an unsorted index, a date slice whose endpoints aren't exact keys raises `KeyError: 'Value based partial slicing on non-monotonic DatetimeIndexes with non-existing keys is not allowed.'` (real run).

### 2. Select by date strings
"Partial string indexing": a year or month string selects the whole period, and slice endpoints are included.[^3]
```python
posted.loc["2026-09", "title"]               # ['Backend Engineer', 'Staff Engineer', 'ML Engineer']
posted.loc["2026-09":"2026-10", "title"]     # September AND October
```
Use `.loc` for this. `frame["2026-09"]` on rows "is no longer supported".[^3]

### 3. `resample`: count per period
`resample` is "a time-based groupby, followed by a reduction method on each of its groups".[^1]
```python
posted.resample("ME").size()
# 2026-08-31    3
# 2026-09-30    3
# 2026-10-31    2
# 2026-11-30    2
posted.resample("MS").size().index[:2]   # 2026-08-01, 2026-09-01: same buckets, labelled by month start
```

| Alias | Means |
|---|---|
| `D` | calendar day |
| `W` / `W-MON` | week ending Sunday / ending Monday |
| `ME` / `MS` | month end / month start |
| `QE`, `YE` | quarter end, year end |
| `h`, `min`, `s` | hour, minute, second |

The aliases come from the offset alias table. `M`, `Q`, `Y` were removed in 3.0.[^4]

### 4. Weekly applications and a rolling line
```python
a = apps.set_index("createdAt").sort_index()     # tz-aware: datetime64[us, UTC]
weekly = a.resample("W-MON")["id"].count()
# 2026-08-10 00:00:00+00:00    2    ← the week ENDING Monday 10 Aug
# 2026-08-17 00:00:00+00:00    1
# 2026-08-24 00:00:00+00:00    2
# 2026-08-31 00:00:00+00:00    0    ← empty weeks show up as 0, not missing
weekly.rolling(4, min_periods=1).sum()          # 4-week rolling total
```
A **rolling window** "looks back the length of the window from the current observation".[^2] `min_periods=1` gives a value for the first 3 weeks too, instead of `NaN`.

### 5. Change over time: `pct_change` and `shift`
```python
monthly = a.resample("ME")["id"].count()      # Aug 5 · Sep 4 · Oct 2 · Nov 3
monthly.pct_change().round(2).tolist()        # [nan, -0.2, -0.5, 0.5]
```
`shift(1)` lags values by one period, the building block behind "vs last month".[^5]

### 6. Group by period without moving the index: `pd.Grouper`
`pd.Grouper(key=..., freq=...)` does a resample inside `groupby` or `pivot_table`, so the timestamp can stay a column.[^6]
```python
tags = jobs.assign(tag=jobs["tags"].str.split("|")).explode("tag")
trend = tags.pivot_table(index=pd.Grouper(key="postedAt", freq="ME"), columns="tag",
                         values="id", aggfunc="count", fill_value=0)
trend[["python", "sql", "react"]]
#             python  sql  react
# 2026-08-31       1    2      1
# 2026-09-30       3    0      0
# 2026-10-31       1    2      0
# 2026-11-30       0    0      1
```

### 7. Ranges of dates
```python
pd.date_range("2026-08-01", "2026-11-30", freq="ME")   # 2026-08-31, 09-30, 10-31, 11-30
```
Useful as a full calendar to `reindex` against, so missing months appear as 0.

## Gotchas

> [!warning] `W`, `ME`, `QE`, `YE` label bins by their right edge
> For those frequencies, `label` and `closed` default to `"right"`; for most others they default to `"left"`.[^7] A weekly bar dated "10 Aug" holds 4–10 Aug, not 10–16 Aug.

> [!warning] Mixing UTC and naive timestamps
> `createdAt` is UTC-aware and `postedAt` is naive. Comparing them raises `TypeError: Invalid comparison between dtype=datetime64[us, UTC] and DatetimeArray` (real run). Pick one: `.dt.tz_localize("UTC")` on the naive side, or `.dt.tz_convert(None)` on the aware side.

> [!ai] Added context, not from a source
> The aware-vs-naive and unsorted-slice traps were found by running them, not from a captured docs quote.

## Check yourself

> [!question]- Why `resample("ME")` instead of `groupby(df["postedAt"].dt.month)`?
> `dt.month` merges the same month of different years. `resample` buckets real calendar periods and fills empty ones.

> [!question]- What does the weekly label `2026-08-10` mean with `W-MON`?
> The week ending Monday 10 August, since `W` frequencies label by the right edge.

> [!question]- What does `min_periods=1` change in `rolling(4)`?
> The first three windows have fewer than 4 values; with `min_periods=1` they still produce a sum instead of `NaN`.

> [!ai] Verified (2026-11-29, pandas 3.1.1, Python 3.14.10)
> Every snippet ran on the example data, and the outputs are copied from the run, including the weekly labels, the `pct_change` list and the tag trend grid.

## Related

[[pandas Text and Dates]] · [[pandas GroupBy and Aggregation]] · [[pandas Pivot and Melt]] · [[pandas Plotting]]

[^1]: [[src 2026-11-29 pandas docs]]: timeseries (Resampling)
[^2]: [[src 2026-11-29 pandas docs]]: window (Windowing operations, `min_periods`)
[^3]: [[src 2026-11-29 pandas docs]]: timeseries (Partial string indexing)
[^4]: [[src 2026-11-29 pandas docs]]: timeseries (Offset aliases); whatsnew v3.0.0 (enforced `ME`, `QE`, `YE`)
[^5]: [[src 2026-11-29 pandas docs]]: timeseries (Shifting / lagging)
[^6]: [[src 2026-11-29 pandas docs]]: reshaping (`pivot_table` with `Grouper`); groupby (Grouping with a grouper specification)
[^7]: [[src 2026-11-29 pandas docs]]: timeseries (Resampling, default `label` and `closed` warning)

> [!lesson-nav] pandas · 11 of 13
> [[pandas Pivot and Melt|← Previous]] · [[_pandas|Topic map]] · [[pandas Plotting|Next → Plotting]]
