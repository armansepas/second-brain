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
aliases: [read_csv, read_json, read_parquet, to_parquet, json_normalize, pandas IO]
tags: [pandas, python, data-analysis, io]
---

# pandas Reading and Writing Data

> [!abstract] In one breath
> `pd.read_csv`, `pd.read_json` and `pd.read_parquet` turn files into DataFrames, and `df.to_csv` / `df.to_parquet` write them back.
> Tell the reader what you know (separators, missing markers, dtypes) at read time, and store your results as **Parquet**, which keeps dtypes. CSV doesn't.

## The story

The job board's analysis gets three inputs in `scripts/scrape/data/raw/`:
- `jobs.csv` from the scraper, with salaries written as `"45,000"` and a blank or `N/A` where a salary is missing.
- `applications.jsonl` from the API: one JSON object per line.
- `companies.json`, where each company has a nested `links: {website}` object.

Read them naively and salaries come back as text, and the website is a dict stuck in one cell.

> [!example]- `data/raw/jobs.csv` (the first 5 of 12 rows)
> ```text
> id,companyId,title,location,remote,seniority,salaryMin,salaryMax,currency,tags,postedAt,status
> 1,10,Data Analyst,Berlin,no,junior,"45,000","55,000",EUR,sql|pandas,2026-08-03,open
> 2,10,Senior Data Engineer,Berlin,yes,Senior ,"80,000","95,000",EUR,python|spark|sql,2026-08-10,open
> 3,11,Frontend Developer,Remote,yes,mid,60000,72000,EUR,react|typescript,2026-08-15,open
> 4,11,Frontend Developer,Remote,yes,mid,60000,72000,EUR,react|typescript,2026-08-15,open
> 5,12,Backend Engineer,Amsterdam,no,mid,N/A,,EUR,python|postgres,2026-09-01,open
> ```
> Example data invented for this topic. The full file also has a 990000 typo salary and a `not a date` posting date.

## The picture

```mermaid
flowchart LR
  CSV["jobs.csv"] -->|"read_csv(thousands, na_values, dtype)"| DF1["jobs"]
  JL["applications.jsonl"] -->|"read_json(lines=True)"| DF2["apps"]
  NJ["companies.json"] -->|"json.loads + json_normalize"| DF3["companies"]
  DF1 --> P["to_parquet(index=False)"]
  P --> PQ["data/processed/*.parquet"]
  PQ -->|"read_parquet(columns=…)"| ADMIN["admin page job"]
```
*Readers are top-level functions; writers are DataFrame methods.*[^1]

## How it works

### 1. CSV: say what you know
**Pattern**
```python
pd.read_csv(path, sep=",", thousands=",", na_values=[...], dtype={...}, usecols=[...], parse_dates=[...])
```

**In the job board** (`scripts/scrape/analysis/load.py`)
```python
jobs = pd.read_csv(
    RAW / "jobs.csv",
    thousands=",",                                    # "45,000" → 45000
    na_values=["N/A"],                                # extra missing markers (N/A is already a default)
    dtype={"salaryMin": "Int64", "salaryMax": "Int64"},  # nullable ints: a gap stays <NA>, not float
)
jobs.dtypes       # id int64 · title str · salaryMin Int64 · salaryMax Int64 · postedAt str …
```
Default missing markers already include `""`, `"N/A"`, `"NA"`, `"NULL"`, `"null"`, `"NaN"` and `"None"`. Pass `keep_default_na=False` to replace that list.[^2]

`usecols=["id", "title"]` reads only those columns, which matters on wide files.

### 2. Dates in CSV: parse after reading when the data is dirty
`parse_dates=["postedAt"]` gives up silently on a bad value: "the entire column … will be returned unaltered as an object data type".[^3]
```python
pd.read_csv(RAW / "jobs.csv", parse_dates=["postedAt"])["postedAt"].dtype   # str  ← "not a date" broke it
```
The docs' advice for non-standard data: read it as text, then call `pd.to_datetime` with `format=` and `errors="coerce"`. See [[pandas Text and Dates]].[^3]

### 3. JSON lines and nested JSON
```python
apps = pd.read_json(RAW / "applications.jsonl", lines=True)   # one object per line
apps.dtypes    # id int64 · jobId int64 · userId int64 · status str · createdAt str

raw = json.loads((RAW / "companies.json").read_text())
companies = pd.json_normalize(raw)                              # flattens nested dicts
companies.columns.tolist()    # ['id', 'name', 'slug', 'links.website']
```
`json_normalize` turns nested keys into dotted column names.[^4] Why not `read_json` here? It would leave `links` as a column of dicts.

### 4. Parquet: the format for results
**Parquet** is a binary, columnar file format that "faithfully" round-trips every pandas dtype.[^5]
```python
jobs.to_parquet(PROCESSED / "jobs.parquet", index=False)          # needs pyarrow
back = pd.read_parquet(PROCESSED / "jobs.parquet")
back.dtypes.equals(jobs.dtypes)                                    # True: Int64 and str survive
pd.read_parquet(PROCESSED / "jobs.parquet", columns=["id", "title"])   # read only 2 columns
```
Compare a CSV round trip: `salaryMin` comes back as `float64`, because CSV has no types and the gap forces floats.

| Format | Keeps dtypes | Human-readable | Read some columns only | Use for |
|---|---|---|---|---|
| CSV | ❌ | ✅ | parses everything, then drops (`usecols`) | inputs from others, quick exports |
| JSON / JSON lines | ❌ | ✅ | ❌ | API exports, nested records |
| Parquet | ✅ | ❌ | ✅ (`columns=`) | your own intermediate and final data |

### 5. `index=False`, and why
A non-default index is written into the Parquet file as an extra column, named `__index_level_0__` with PyArrow. Some databases (the docs name Amazon Redshift) reject that column.[^6]
```python
pd.DataFrame({"a": [1, 2], "b": [3, 4]}, index=[1, 2]).to_parquet("t.parquet")
# schema: ['a', 'b', '__index_level_0__']
df.to_parquet("t.parquet", index=False)    # schema: ['a', 'b']
```
`to_csv` also writes the index, as an unnamed first column (real run: `',a\n0,1\n'`), so pass `index=False` there too.

### 6. Backends: NumPy or Arrow dtypes
`dtype_backend="pyarrow"` makes every column Arrow-backed (`int64[pyarrow]`, `string[pyarrow]`). The docs still call dtype backends **experimental**.[^7] This topic keeps the default NumPy backend.

## Gotchas

> [!warning] `read_json` doesn't parse `createdAt`
> It only auto-parses "date-like" column names: ending in `_at` or `_time`, starting with `timestamp`, or exactly `modified` or `date`. camelCase `createdAt` isn't one (real run: `str`, while `created_at` became `datetime64[us]`). `convert_dates=` is deprecated in 3.1, so call `pd.to_datetime(apps["createdAt"])` after reading.[^8]

> [!warning] `read_csv` threads by itself on big files (3.1)
> Local, uncompressed files of 5 MB+ are read in parallel, by default on up to 6 threads. Inside an app that already runs things in parallel, wrap the call in `pd.option_context("mode.max_threads", 1)`.[^9]

## Check yourself

> [!question]- Your CSV has `"45,000"`. Which argument fixes it at read time?
> `thousands=","`.

> [!question]- Why store results as Parquet, not CSV?
> Parquet keeps dtypes (nullable ints, `str`, datetimes) and can read only the columns you ask for. CSV loses every type.

> [!question]- What does `parse_dates` do with one bad date in the column?
> It returns the whole column unparsed (text). Parse it afterwards with `pd.to_datetime(..., errors="coerce")`.

> [!ai] Verified (2026-11-29, pandas 3.1.1, PyArrow 26.0.1, Python 3.14.10)
> All snippets ran against the example files. Real results: the dtypes listed above, `back.dtypes.equals(jobs.dtypes)` → `True`, the CSV round trip giving `float64`, the Parquet schema with `__index_level_0__`, and `parse_dates` leaving `postedAt` as `str`.

## Related

[[pandas Cleaning Data]] · [[pandas Text and Dates]] · [[pandas Analytics Workflow]] · [[_Web Scraping|Web Scraping]] (produces `jobs.csv`)

[^1]: [[src 2026-11-29 pandas docs]]: io (intro and reader/writer table)
[^2]: [[src 2026-11-29 pandas docs]]: io (NA values)
[^3]: [[src 2026-11-29 pandas docs]]: io (Specifying date columns, Date parsing functions)
[^4]: [[src 2026-11-29 pandas docs]]: io (Normalization)
[^5]: [[src 2026-11-29 pandas docs]]: io (Parquet)
[^6]: [[src 2026-11-29 pandas docs]]: io (Parquet → Handling indexes)
[^7]: [[src 2026-11-29 pandas docs]]: io (`dtype_backend`, "The dtype_backends are still experimental")
[^8]: [[src 2026-11-29 pandas docs]]: io (Reading JSON); whatsnew v3.1.0 (deprecated `convert_dates`)
[^9]: [[src 2026-11-29 pandas docs]]: io (Reading large files in parallel); whatsnew v3.1.0

> [!lesson-nav] pandas · 4 of 13
> [[pandas 3 Changes and Copy-on-Write|← Previous]] · [[_pandas|Topic map]] · [[pandas Selecting Data|Next → Selecting Data]]
