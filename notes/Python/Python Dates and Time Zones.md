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

# Python Dates and Time Zones

> [!abstract] A posting appears to close twice when clocks move back. Identify the instant before calculating elapsed time.[^1]

## The pattern

An aware datetime carries time-zone information. UTC gives a common timeline. ZoneInfo applies regional rules, including changing offsets. A fold distinguishes the repeated local hour.[^1]

## Run it

Save `dates_and_time_zones.py` beside `pyproject.toml`. Predict the output, then run `uv run python dates_and_time_zones.py`.

```python
from datetime import UTC, datetime
from zoneinfo import ZoneInfo
zone = ZoneInfo("America/New_York")
a = datetime(2025, 11, 2, 5, 30, tzinfo=UTC)
b = a.replace(hour=6)
for instant in (a, b):
    local = instant.astimezone(zone)
    print(local.isoformat(), local.fold)
print((b - a).total_seconds())
```

Both read 01:30. One offset is −04:00 and one is −05:00. The instants are 3600 seconds apart. If zone data is missing, add the first-party tzdata package.[^1]

## Change one thing #level/mid

Compare the local objects after conversion. With the same tzinfo object, datetime ignores fold for equality. Normalize to UTC when comparing instants around transitions.

## Where it breaks #level/senior

Replacing tzinfo relabels wall fields. astimezone converts an instant. For a recurring local deadline retain the region and wall time and specify what to do with missing or repeated times.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- Can a fixed offset represent future seasonal changes?
> No. Store a zone identifier for a recurring local schedule.

> [!question]- Why reject a timestamp without an offset?
> Its instant is ambiguous unless the source contract supplies the zone.

## Related

[[Python Standard Library Highlights]] · [[Python CSV and JSON Lines]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — datetime comparisons, UTC, zoneinfo and fold.

> [!lesson-nav] Python · 36 of 54
> [[Python CSV and JSON Lines|← Previous]] · [[_Python|Topic map]] · [[Python SQLite Transactions|Next → SQLite Transactions]]
