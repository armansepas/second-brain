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
aliases: [Copy-on-Write, CoW, chained assignment, ChainedAssignmentError, pandas 3 migration, str dtype, pandas 3.1 changes]
tags: [pandas, python, data-analysis, migration]
---

# pandas 3 Changes and Copy-on-Write

> [!abstract] In one breath
> In pandas 3, **every subset or derived object behaves as a copy** (Copy-on-Write), so `df["a"][mask] = x` never works and you write `df.loc[mask, "a"] = x`.
> Strings get a real `str` dtype, dates parse to microseconds, and 3.1 deprecates `inplace=True` on methods that never worked in place.

## The story

You copy a cleaning snippet from a 2022 blog post into the job board analysis: `jobs["salaryMax"][jobs["salaryMax"] > 500_000] = 99_000`.
It used to fix the 990,000 typo. On pandas 3 it prints a warning and **changes nothing**, so the typo flows into the admin dashboard's salary stats.
This note is the list of such traps, each with its fix.

## The picture

```mermaid
flowchart TD
  A["jobs"] -->|"jobs['salaryMax']"| B["col<br/>(behaves as a copy)"]
  B -->|"col.iloc[1] = 99000"| C["col changes<br/>jobs does not"]
  A -->|"jobs.loc[mask, 'salaryMax'] = 99000"| D["jobs changes<br/>(one call on the object itself)"]
```
*The only way to change an object is to call the setter on that object directly.*[^1]

## How it works

### 1. Copy-on-Write (CoW): derived objects never write back
**The rule:** any indexing result or method result "always *behaves as if* it were a copy". Under the hood pandas shares memory and copies only when you write, which is where the name comes from.[^1]
```python
jobs = pd.DataFrame({"title": ["Data Analyst", "ML Engineer"], "salaryMax": [55_000, 990_000]})
col = jobs["salaryMax"]
col.iloc[1] = 99_000
jobs["salaryMax"].tolist()   # [55000, 990000]  ← untouched
col.tolist()                 # [55000, 99000]
```

### 2. Chained assignment never works
**Chained assignment** means setting a value through two indexing steps in a row. Under CoW the first step is a copy, so the second step writes into that throw-away copy.[^2]
```python
jobs["salaryMax"][jobs["salaryMax"] > 500_000] = 99_000   # ⚠ ChainedAssignmentError warning, no change
jobs.loc[jobs["salaryMax"] > 500_000, "salaryMax"] = 99_000  # ✅ one .loc call: rows, column
```
`SettingWithCopyWarning` is gone, and the old defensive `.copy()` calls are no longer needed.[^1]

| Old pattern | pandas 3 fix |
|---|---|
| `df["a"][mask] = v` | `df.loc[mask, "a"] = v` |
| `df["a"].iloc[0] = v` | `df.iloc[0, df.columns.get_loc("a")] = v` |
| `df["a"].replace(1, 5, inplace=True)` | `df["a"] = df["a"].replace(1, 5)` |
| `df.reset_index(inplace=True)` | `df = df.reset_index()` (see 5) |

Rows 2 and 3 come straight from the migration guide.[^2]

### 3. The `str` dtype is the default
Text columns are now `str` instead of `object`. With PyArrow installed, they're Arrow-backed and faster.[^3]
```python
s = pd.Series(["react", "sql", None])
s.dtype                                   # str
s.dtype == "object"                       # False  ← old checks break
pd.api.types.is_string_dtype(s.dtype)     # True   ← works on pandas 2 and 3
repr(s[2])                                # 'nan'  ← None became NaN
s[0] = 2.5                                # TypeError: Invalid value '2.5' for dtype 'str'…
```
Check missing values with `pd.isna(x)`, never `x is None`.[^4]

### 4. Dates parse to microseconds
Strings now become `datetime64[us]`, not `[ns]`. Most code doesn't notice. Converting to integers does: you get numbers 1000× smaller.[^5]
```python
d = pd.to_datetime(pd.Series(["2026-08-03"]))
d.dtype                                    # datetime64[us]
d.astype("int64").tolist()                 # [1785715200000000]      ← microseconds
d.dt.as_unit("ns").astype("int64").tolist()  # [1785715200000000000] ← pin the unit first
```
In 3.1, numeric input (`to_datetime([1], unit="s")`) also defaults to microseconds.[^6] Time zones are now standard-library `zoneinfo` objects, and `pytz` isn't installed with pandas anymore.[^5]

### 5. `inplace` is deprecated where it never helped (3.1)
For `drop`, `rename`, `reset_index`, `set_index`, `dropna`, `drop_duplicates`, `sort_values`, `sort_index`, `query`, `eval` and `rename_axis`, `inplace=True` just reassigned the result anyway. 3.1 deprecates it.[^7]
```python
jobs.reset_index(inplace=True)   # Pandas4Warning: The inplace keyword in DataFrame.reset_index is deprecated…
jobs = jobs.reset_index()        # ✅ same cost, and it chains
```
`fillna` and `replace` keep `inplace`, because they can really update values in place.[^7]

### 6. Other breaking changes you'll hit
| Change | Since | Fix |
|---|---|---|
| Offset aliases `M`, `Q`, `Y`, `BM` removed | 3.0 | `ME`, `QE`, `YE`, `BME` (`freq="M"` raises `ValueError`) |
| `.to_numpy()` on a single-dtype frame is **read-only** | 3.0 | `.to_numpy().copy()` before writing |
| `copy=` keyword on `astype`, `rename`, `merge`… does nothing | 3.0 (deprecated) | delete it |
| Python 3.11+ required | 3.0 | upgrade |
| NumPy 2.0.2+ required | 3.1 | upgrade |
| `read_json(convert_dates=…)` deprecated | 3.1 | `pd.to_datetime` after reading |
| `engine="fastparquet"` deprecated | 3.1 | default `pyarrow` |

Sources: the release notes and migration guide.[^5][^6][^2]

### 7. New things worth using
- `pd.col("name")` expressions in `assign`, `loc`, `[]` (3.0).[^8]
- `DataFrame.select(...)` for picking and computing columns in a chain (3.1).[^6]
- `df.filter(mask)` / `df.filter(pd.col("a") > 1)` filters rows (3.1).[^6]
- `read_csv` is 2–3× faster single-threaded, and reads local uncompressed files of 5 MB+ in parallel (3.1).[^6]

## Migration

The docs' own path: **first upgrade to pandas 2.3 and fix every warning, then upgrade to 3.0**.[^9] On 2.3 you can preview the string dtype with `pd.options.future.infer_string = True`.[^4]

## Gotchas

> [!warning] `ChainedAssignmentError` is a warning, not an exception
> The script keeps running with the old values. Turn it into an error in tests with `warnings.filterwarnings("error", category=pd.errors.ChainedAssignmentError)`.[^6]

> [!warning] `select_dtypes(include="object")` for text columns is on its way out
> It still matches `str` columns for backward compatibility, but emits a `Pandas4Warning` (real run). Use `include="str"` on pandas 3, or `["object", "string"]` to work on 2.x and 3.x.[^4][^6]

## Check yourself

> [!question]- Why does `df["a"][df["b"] > 5] = 100` do nothing on pandas 3?
> `df["a"]` behaves as a copy, so the assignment writes into that copy, which is thrown away. Use `df.loc[df["b"] > 5, "a"] = 100`.

> [!question]- How do you test "is this a text column" on both pandas 2 and 3?
> `pd.api.types.is_string_dtype(ser.dtype)`.

> [!question]- Your epoch export suddenly shows numbers 1000× smaller. Why?
> Dates now default to microsecond resolution. Call `.dt.as_unit("ns")` before `astype("int64")`, or avoid integer casts.

> [!ai] Verified (2026-11-29, pandas 3.1.1, PyArrow 26.0.1, Python 3.14.10)
> Every snippet ran. Real outputs: `ChainedAssignmentError` was recorded and the value stayed 990000; `Pandas4Warning` for `reset_index(inplace=True)`; the `TypeError` text for `s[0] = 2.5`; `freq="M"` raised "'M' is no longer supported for offsets. Please use 'ME' instead."; `to_numpy().flags.writeable` was `False`. The `filterwarnings("error", …)` line really turns chained assignment into a raised `ChainedAssignmentError`, and the `get_loc` and reassign fixes from the table produced the expected values.

## Related

[[pandas Series and DataFrame]] · [[pandas Selecting Data]] · [[pandas Cleaning Data]] · [[pandas Time Series Basics]]

[^1]: [[src 2026-11-29 pandas docs]]: whatsnew v3.0.0 (Consistent copy/view behaviour with Copy-on-Write)
[^2]: [[src 2026-11-29 pandas docs]]: migration (Migrating to Copy-on-Write, Chained Assignment, Read-only NumPy arrays)
[^3]: [[src 2026-11-29 pandas docs]]: whatsnew v3.0.0 (Dedicated string data type by default)
[^4]: [[src 2026-11-29 pandas docs]]: migration (The new string data type)
[^5]: [[src 2026-11-29 pandas docs]]: whatsnew v3.0.0 (Datetime/timedelta resolution inference, zoneinfo, offset aliases, minimum versions, copy keyword)
[^6]: [[src 2026-11-29 pandas docs]]: whatsnew v3.1.0 (select, filter, read_csv, numeric resolution, deprecations)
[^7]: [[src 2026-11-29 pandas docs]]: whatsnew v3.1.0 (Deprecated `inplace` keyword for various methods)
[^8]: [[src 2026-11-29 pandas docs]]: whatsnew v3.0.0 (Initial support for `pd.col()`)
[^9]: [[src 2026-11-29 pandas docs]]: whatsnew v3.0.0 (intro note)

> [!lesson-nav] pandas · 3 of 13
> [[pandas Series and DataFrame|← Previous]] · [[_pandas|Topic map]] · [[pandas Reading and Writing Data|Next → Reading and Writing Data]]
