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

# Python Logging and Diagnostics

> [!abstract] An import reports a bad ID. Capture which row failed without printing the entire applicant record.[^1]

## The pattern

Create a named logger per module. Configure destinations and severity at the application entry point. Pass a format and arguments separately. Inside an exception handler exception adds traceback information.[^1]

## Run it

Save `logging_and_diagnostics.py` beside `pyproject.toml`. Predict the output, then run `uv run python logging_and_diagnostics.py`.

```python
import logging
logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
log = logging.getLogger("board.import")
for row, value in enumerate(["5", "bad"], 1):
    try:
        job_id = int(value)
    except ValueError:
        log.warning("row=%d invalid_id", row)  # omit raw input
    else:
        log.info("row=%d accepted=%d", row, job_id)
```

INFO records row 1 and WARNING records row 2. The default stream is stderr, leaving stdout free for exported data.[^1]

## Change one thing #level/mid

Set the level to WARNING and run a fresh process. Only row 2 remains. In pytest use caplog to inspect the record name, severity and message.

## Where it breaks #level/senior

Handlers on a child and its ancestor can duplicate events via propagation. Attach a handler once at the chosen boundary. Exception text can contain input values. Redact before shipping diagnostics.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- Why can a valid info call be invisible?
> The logger or handler threshold may exclude it.

> [!question]- Why keep logs away from stdout?
> A downstream JSON consumer may parse each output line as data.

## Related

[[Python Testing with pytest]] · [[Python CSV and JSON Lines]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — logging HOWTO, handlers and propagation.

> [!lesson-nav] Python · 41 of 54
> [[Python Async Queues and Backpressure|← Previous]] · [[_Python|Topic map]] · [[Python Ruff and Type Checks|Next → Ruff and Type Checks]]
