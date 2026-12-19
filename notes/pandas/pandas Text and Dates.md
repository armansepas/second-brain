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
aliases: [str accessor, to_datetime, dt accessor, pandas string methods, pandas parse dates]
tags: [pandas, python, data-analysis, cleaning]
---

# pandas Text and Dates

> [!abstract] In one breath
> `.str` runs string methods on a whole column (`strip`, `lower`, `contains`, `split`, `extract`), skipping missing values. `pd.to_datetime` turns text into timestamps, and `.dt` reads their parts.
> Use `format=` plus `errors="coerce"` so one bad date becomes `NaT` instead of crashing the nightly job.

## The story

The scraped seniority column contains `"junior"`, `"Senior "`, `"MID"` and `"senior"`: four spellings for what should be two values. A `groupby("seniority")` would report four groups.
Tags arrive as one string, `"python|spark|sql"`. And one posting date is the literal text `"not a date"`, which makes `pd.to_datetime` raise.

## The picture

```mermaid
flowchart LR
  R["raw text<br/>'Senior ', 'MID'"] -->|".str.strip().str.lower()"| N["'senior', 'mid'"]
  T["'python|spark|sql'"] -->|".str.split('|')"| L["['python', 'spark', 'sql']"]
  D["'2026-08-03', 'not a date'"] -->|"to_datetime(format, errors='coerce')"| TS["2026-08-03, NaT"]
  TS -->|".dt.month_name(), .dt.to_period('M')"| P["'August', '2026-08'"]
```
*`.str` and `.dt` are accessors: namespaces of element-wise methods on a Series.*[^1][^2]

## How it works

Snippets live in `scripts/scrape/analysis/clean.py`.

### 1. Normalize text with `.str`
The `.str` methods mirror Python's string methods and "exclude missing/NA values automatically".[^1]
```python
jobs["seniority"].unique()     # ['junior', 'Senior ', 'mid', 'lead', 'senior', 'MID']
jobs["seniority"] = jobs["seniority"].str.strip().str.lower()
jobs["seniority"].unique()     # ['junior', 'senior', 'mid', 'lead']
```
The same trick cleans column names, since `df.columns` is an Index with `.str` too:[^1]
```python
df.columns = df.columns.str.strip().str.lower().str.replace(" ", "_")   # " Salary Min " → "salary_min"
```

### 2. Search and extract
| Method | True when the pattern… |
|---|---|
| `.str.contains(p)` | matches anywhere |
| `.str.match(p)` | matches at the start |
| `.str.fullmatch(p)` | matches the whole string |

The table follows the docs' note on strictness.[^3]
```python
jobs.loc[jobs["title"].str.contains("data", case=False), "title"]
# ['Data Analyst', 'Senior Data Engineer', 'Data Scientist']

jobs["title"].str.extract(r"^(Senior|Junior|Staff)\b", expand=False)   # one regex group → Series
# [nan, 'Senior', nan, nan, nan, 'Staff', …, 'Junior', nan, nan]
```
`extract` needs at least one capture group, and rows that don't match get `NaN`.[^4]

### 3. Split list-like text
```python
jobs["tags"].str.split("|")              # Series of lists: ['sql', 'pandas'], ['python', 'spark', 'sql'], …
jobs["tags"].str.split("|").str.len()    # 2, 3, 2, … tags per job
```
To count tags across jobs, `explode` the lists into rows. That's in [[pandas GroupBy and Aggregation]].

### 4. Parse dates with `to_datetime`
**Pattern**
```python
pd.to_datetime(series, format="%Y-%m-%d", errors="coerce")   # format: faster and unambiguous; coerce: bad → NaT
```
- `errors="raise"` (default) stops on the first bad value. `errors="coerce"` turns it into `NaT` ("not a time").[^5]
- `format=` uses Python's `strftime` codes and "could also potentially speed up the conversion considerably".[^5]

**In the job board**
```python
pd.to_datetime(jobs["postedAt"])
# ValueError: time data "not a date" doesn't match format "%Y-%m-%d"…
jobs["postedAt"] = pd.to_datetime(jobs["postedAt"], format="%Y-%m-%d", errors="coerce")
jobs["postedAt"].dtype           # datetime64[us]   ← microseconds since pandas 3
jobs["postedAt"].isna().sum()    # 1: job 10, "Junior Developer". Report it, don't hide it.
```

### 5. Read parts with `.dt`
```python
jobs["postedAt"].dt.month_name()          # 'August', …
jobs["postedAt"].dt.to_period("M")        # 2026-08: a whole month, for grouping
(pd.Timestamp("2026-11-29") - jobs["postedAt"]).dt.days   # 118.0, 111.0, …: days the job has been up
```
Other parts: `.dt.year`, `.month`, `.day`, `.hour`, `.date`, `.day_of_week`.[^2] The `days` result is float because the `NaT` row has no answer.

### 6. Time zones
Application timestamps end in `Z` (UTC). `to_datetime` keeps that zone, and `tz_convert` shows them in local time.
```python
created = pd.to_datetime(apps["createdAt"])         # dtype datetime64[us, UTC]
created.dt.tz_convert("Europe/Berlin").iloc[0]     # 2026-08-05 12:12:00+02:00
```
pandas 3 uses the standard library's `zoneinfo` for time zones.[^6]

## Gotchas

> [!warning] `dayfirst=True` isn't strict
> If a date can't be read day-first, pandas silently reads it month-first and only warns. For European dates, pass an explicit `format="%d/%m/%Y"`.[^5]

> [!warning] Text columns refuse non-strings
> A `str` column raises `TypeError` if you put a number in it. Clean to strings, or `astype("object")` first if you truly need mixed values.[^7]

## Check yourself

> [!question]- Why chain `.str.strip().str.lower()` before grouping by seniority?
> `"Senior "` and `"senior"` are different strings, so they'd be different groups.

> [!question]- What does `errors="coerce"` do in `to_datetime`, and what must you do after?
> It turns unparsable values into `NaT`. Afterwards count the `NaT`s, so silently lost data gets reported.

> [!question]- `contains`, `match` or `fullmatch` for "the title starts with Senior"?
> `match` (start of the string), or `contains(r"^Senior")`.

> [!ai] Verified (2026-11-29, pandas 3.1.1, PyArrow 26.0.1, Python 3.14.10)
> Every snippet ran on the example data and the outputs are from that run, including the `ValueError` text and the Berlin time. `mypy` with pandas-stubs 3.1.0 rejects `.str.split("|").str.len()`, a stub gap; it runs.

## Related

[[pandas Cleaning Data]] · [[pandas Time Series Basics]] · [[pandas GroupBy and Aggregation]] · [[pandas 3 Changes and Copy-on-Write]]

[^1]: [[src 2026-11-29 pandas docs]]: text (String methods)
[^2]: [[src 2026-11-29 pandas docs]]: timeseries (Time/date components)
[^3]: [[src 2026-11-29 pandas docs]]: text (Testing for strings that match or contain a pattern)
[^4]: [[src 2026-11-29 pandas docs]]: text (Extract first match in each subject)
[^5]: [[src 2026-11-29 pandas docs]]: timeseries (Converting to timestamps, Providing a format argument, Invalid data)
[^6]: [[src 2026-11-29 pandas docs]]: whatsnew v3.0.0 (zoneinfo instead of pytz)
[^7]: [[src 2026-11-29 pandas docs]]: migration (setitem operations raise for non-string data)

> [!lesson-nav] pandas · 7 of 13
> [[pandas Cleaning Data|← Previous]] · [[_pandas|Topic map]] · [[pandas GroupBy and Aggregation|Next → GroupBy and Aggregation]]
