---
type: howto
status: draft
sources: ["[[src 2026-12-16 python and uv]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, python]
---

# Python CSV and JSON Lines

> [!abstract] An employer name contains a comma. Splitting by commas shifts every column and corrupts the exported jobs.[^1]

## The pattern

Use a CSV reader for quoted fields. DictReader consumes a header and yields mappings. For a stream of JSON objects encode each record on one physical line and terminate it with a newline.[^1]

## Run it

Save `csv_and_json_lines.py` beside `pyproject.toml`. Predict the output, then run `uv run python csv_and_json_lines.py`.

```python
import csv, io, json
data = io.StringIO('id,company\n7,"A, B"\n', newline="")
for row in csv.DictReader(data):
    record = {"id": int(row["id"]), "company": row["company"]}
    line = json.dumps(record, ensure_ascii=False, allow_nan=False)
    print(line)  # adds one physical newline
    assert json.loads(line) == record
```

The name remains A, B and ID 7 becomes a number. For disk files use open with newline="" and an explicit encoding. A CSV field can span physical lines.[^1]

## Change one thing #level/mid

Put a newline inside the quoted name. The CSV reader still yields one record. JSON escapes the embedded newline. Verify by counting calls to print rather than counting source lines.

## Where it breaks #level/senior

Validate column names and row lengths. Missing fields can produce None and surplus fields can appear under an extra key. Repeated json.dump calls without a delimiter do not form a single JSON document.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- Why convert id explicitly?
> The default CSV reader returns field text.

> [!question]- How do you stream the result back?
> Read one line at a time and call json.loads per line, tracking failures by line number.

## Related

[[Python Paths and Atomic Files]] · [[Python Iterators and Generators]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — csv.DictReader, json and io.StringIO.

> [!lesson-nav] Python · 35 of 54
> [[Python Paths and Atomic Files|← Previous]] · [[_Python|Topic map]] · [[Python Dates and Time Zones|Next → Dates and Time Zones]]
