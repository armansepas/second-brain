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
aliases: [loc, iloc, boolean indexing, pandas filter rows, query, isin]
tags: [pandas, python, data-analysis]
---

# pandas Selecting Data

> [!abstract] In one breath
> `df["col"]` picks columns, `.loc[rows, cols]` picks by **label**, `.iloc[rows, cols]` picks by **position**, and a boolean mask picks rows that match a condition.
> To **change** values, always use one `.loc` call on the DataFrame itself.

## The story

The admin asks three things about the job board data: "Which remote jobs are in Berlin?", "Show job 3", and "Mark every draft as closed".
"Job 3" is ambiguous: the job with `id` 3, or the third row? After dropping a duplicate they're different rows. pandas makes you say which one you mean.

## The picture

```mermaid
flowchart TD
  Q{"What do you have?"} -->|"a column name"| C["df['title']<br/>df[['title', 'location']]"]
  Q -->|"row labels (ids)"| L[".loc[3, 'title']<br/>slice end included"]
  Q -->|"row positions"| I[".iloc[0:2, 0:2]<br/>slice end excluded"]
  Q -->|"a condition"| M["df[mask]<br/>.loc[mask, 'col']"]
  M -->|"to change values"| S[".loc[mask, 'col'] = value"]
```
*Pick the accessor from what you hold: a name, a label, a position or a condition.*[^1]

## How it works

All examples load jobs with the job id as the index (`scripts/scrape/analysis/explore.py`):
```python
jobs = pd.read_csv(RAW / "jobs.csv", thousands=",", index_col="id")   # id → row labels
```

### 1. `[]`: columns
```python
jobs["title"]                  # one column → Series
jobs[["title", "location"]]    # a list → DataFrame
```

### 2. `.loc`: by label
**Pattern:** `df.loc[row_labels, column_labels]`. Labels can be one label, a list, a slice, a boolean mask or a callable.[^1]
```python
jobs.loc[3, "title"]                    # 'Frontend Developer'  ← the job whose id is 3
jobs.loc[2:4, ["title", "salaryMin"]]   # ids 2, 3 AND 4: label slices include the end
```
`.loc` raises `KeyError` for a missing label (`jobs.loc[0]` → `KeyError: 0`, since ids start at 1).[^1]

### 3. `.iloc`: by position
**Pattern:** `df.iloc[row_positions, column_positions]`, 0-based, end excluded like Python.[^2]
```python
jobs.iloc[0:2, 0:2]          # first 2 rows, first 2 columns
jobs.iloc[-1]["title"]       # 'React Native Dev'  ← last row
```
`.iloc` raises `IndexError` when out of bounds ("single positional indexer is out-of-bounds"), except in slices.[^1]

| | `.loc` | `.iloc` |
|---|---|---|
| Looks at | index labels | integer positions |
| `2:4` includes | 2, 3, 4 | 2, 3 |
| Missing key | `KeyError` | `IndexError` |

### 4. Boolean masks
A **mask** is a Series of `True`/`False`, one per row. Combine masks with `&` (and), `|` (or), `~` (not), and **wrap each comparison in parentheses**.[^3]
```python
remote_berlin = jobs[(jobs["remote"] == "yes") & (jobs["location"] == "Berlin")]
# id 2 Senior Data Engineer, id 9 Analytics Engineer

jobs.loc[jobs["location"].isin(["Paris", "Lisbon"]), "title"]   # isin: "one of these values"
# ['ML Engineer', 'Data Scientist', 'Junior Developer', 'DevOps Engineer']
```

### 5. `query`, `filter` and `pd.col`: readable conditions
```python
jobs.query("salaryMin >= 70000 and status == 'open'")["title"]   # an expression as a string
# ['Senior Data Engineer', 'ML Engineer', 'DevOps Engineer']
jobs.filter(pd.col("location") == "Remote")          # 3.1+: filter rows by a mask or expression
jobs.loc[pd.col("status") != "open", "title"]        # 3.0+: pd.col works inside .loc
# ['Staff Engineer', 'Analytics Engineer']
```
`filter` with a mask is new in 3.1. Its older label-matching forms (`items=`, `like=`, `regex=`) will be deprecated later.[^4]

### 6. Changing values: one `.loc` call
```python
jobs.loc[jobs["status"] == "draft", "status"] = "closed"
jobs["status"].value_counts()   # open 10, closed 2
```
Never `jobs["status"][mask] = "closed"`: on pandas 3 that's chained assignment and does nothing. See [[pandas 3 Changes and Copy-on-Write]].[^5]

## Gotchas

> [!warning] Forgetting the parentheses
> `jobs["remote"] == "yes" & jobs["location"] == "Berlin"` evaluates `"yes" & jobs["location"]` first and raises `TypeError` (real run). Python's `&` binds tighter than `==`.[^3]

> [!warning] `and` / `or` don't work on masks
> Python's `and` asks "is this whole Series true?", which is ambiguous. Use `&` and `|`.

> [!ai] Added context, not from a source
> The `and`/`or` warning comes from how Python's truth testing works on Series, not from the docs pages captured. The real run raised `ValueError: The truth value of a Series is ambiguous. Use a.empty, a.item(), a.any() or a.all().`

## Check yourself

> [!question]- `jobs.loc[2:4]` vs `jobs.iloc[2:4]` with ids 1–12?
> `.loc` returns ids 2, 3, 4 (labels, end included). `.iloc` returns positions 2 and 3, which are ids 3 and 4.

> [!question]- How do you set `status` to `"closed"` for every draft?
> `jobs.loc[jobs["status"] == "draft", "status"] = "closed"`: one call, rows then column.

> [!question]- Which accessor do you use after `drop_duplicates` when you mean "the job with id 5"?
> `.loc[5]`. Positions shift when rows are dropped, labels don't.

> [!ai] Verified (2026-11-29, pandas 3.1.1, Python 3.14.10)
> Every snippet ran on the example `jobs.csv`; outputs are copied from the run, including the `KeyError`, `IndexError` and the precedence `TypeError`. `mypy` with pandas-stubs 3.1.0 also flags the precedence bug at type-check time, but it doesn't yet accept `filter(pd.col(...))` (a stub gap; it runs).

## Related

[[pandas Series and DataFrame]] · [[pandas Cleaning Data]] · [[pandas 3 Changes and Copy-on-Write]] · [[_SQL|SQL]] (`WHERE` ≈ a mask)

[^1]: [[src 2026-11-29 pandas docs]]: indexing (Different choices for indexing)
[^2]: [[src 2026-11-29 pandas docs]]: indexing (Selection by position)
[^3]: [[src 2026-11-29 pandas docs]]: indexing (Boolean indexing)
[^4]: [[src 2026-11-29 pandas docs]]: whatsnew v3.1.0 (Filtering with a boolean mask in `DataFrame.filter`)
[^5]: [[src 2026-11-29 pandas docs]]: migration (Chained Assignment)

> [!lesson-nav] pandas · 5 of 13
> [[pandas Reading and Writing Data|← Previous]] · [[_pandas|Topic map]] · [[pandas Cleaning Data|Next → Cleaning Data]]
