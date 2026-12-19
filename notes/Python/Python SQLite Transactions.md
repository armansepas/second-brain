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

# Python SQLite Transactions

> [!abstract] A local importer inserts two copies of a job. Make the batch atomic and inspect the result after the failure.[^1]

## The pattern

A transaction groups writes. With autocommit disabled the connection context commits a successful block and rolls back on an escaping exception. Closing the connection is a separate obligation.[^1]

## Run it

Save `sqlite_transactions.py` beside `pyproject.toml`. Predict the output, then run `uv run python sqlite_transactions.py`.

```python
import sqlite3
from contextlib import closing
with closing(sqlite3.connect(":memory:", autocommit=False)) as db:
    with db:
        db.execute("CREATE TABLE job(id INTEGER PRIMARY KEY)")
    try:
        with db:
            db.executemany("INSERT INTO job VALUES (?)", [(7,), (7,)])
    except sqlite3.IntegrityError:
        print(db.execute("SELECT count(*) FROM job").fetchone())
```

The result is (0,). The first insert succeeded temporarily. The second violated uniqueness and rolled back both. The separate table creation transaction survived.[^1]

## Change one thing #level/mid

Move the handler inside the write block. If it consumes the error the context can commit the first row. Keep the handler outside when the batch must fail as a unit.

## Where it breaks #level/senior

Bind values with placeholders. Identifiers require an allowlist. SQLite is convenient for local work, but prove PostgreSQL locking and dialect behavior with a PostgreSQL integration test.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- Does with db close the connection?
> No. closing handles lifetime here.

> [!question]- Why the comma in (7,)?
> A single bound value must be supplied in a one-element sequence.

## Related

[[Python Exceptions and Context Managers]] · [[_SQL]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — sqlite3 transaction control, parameters and connection context manager.

> [!lesson-nav] Python · 37 of 54
> [[Python Dates and Time Zones|← Previous]] · [[_Python|Topic map]] · [[Python Subprocesses and Exit Codes|Next → Subprocesses and Exit Codes]]
