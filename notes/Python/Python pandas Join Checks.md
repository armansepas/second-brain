---
type: howto
status: draft
sources: ["[[src 2026-12-16 python and uv]]", "[[src 2026-12-16 python libraries]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, python]
---

# Python pandas Join Checks

> [!abstract] An analytics join inflates the number of vacancies. Assert the expected relationship and surface unmatched keys.[^1]

## The pattern

A left merge preserves left keys. A many-to-one validation requires unique right keys. The indicator labels how each result row was matched.[^1]

## Run it

First run `uv add pandas` in the project. Save `pandas_join_checks.py` beside `pyproject.toml`. Predict the output, then run `uv run python pandas_join_checks.py`.

```python
import pandas as pd
jobs = pd.DataFrame({"org": [1, 1, 2], "job": [7, 8, 9]})
orgs = pd.DataFrame({"org": [1], "name": ["Acme"]})
report = jobs.merge(orgs, how="left", on="org",
                    validate="many_to_one", indicator=True)
print(report["_merge"].tolist())
assert len(report) == len(jobs)  # preserve the input grain
```

Two rows are both and one is left_only. The absent employer remains visible. An inner join would omit job 9.[^1]

## Change one thing #level/mid

Duplicate the employer with pd.concat([orgs, orgs]) before merging. Expect MergeError. Decide which source owns uniqueness before dropping duplicates.

## Where it breaks #level/senior

pandas can match null join keys to other null keys. Quarantine missing IDs before a relational comparison. Track row count and unmatched rate separately because one can stay constant while the other deteriorates.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3 with pandas 3.1.2. The Job Board exercise is original.

## Check yourself

> [!question]- Does many_to_one require every job to match?
> No. Use the indicator to detect missing matches.

> [!question]- Why could one employer inflate a total?
> Each matching right row produces another pair for every matching job.

## Related

[[_pandas]] · [[Python NumPy Arrays and Broadcasting]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] · [[src 2026-12-16 python libraries]] — pandas merging guide, validation and indicator.

> [!lesson-nav] Python · 52 of 54
> [[Python NumPy Arrays and Broadcasting|← Previous]] · [[_Python|Topic map]] · [[Python Redis Cache Expiry|Next → Redis Cache Expiry]]
