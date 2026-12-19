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

# Python Regular Expressions

> [!abstract] A feed promises salary bands like EUR 50-70. Reject stray words and extract named pieces in one pass.[^1]

## The pattern

A regular expression describes text shapes. Use a raw string so backslashes reach the pattern parser. Brackets select characters, + repeats one or more and a named group captures part of a successful match.[^1]

## Run it

Save `regular_expressions.py` beside `pyproject.toml`. Predict the output, then run `uv run python regular_expressions.py`.

```python
import re
band = re.compile(r"(?P<unit>[A-Z]{3}) (?P<lo>[0-9]+)-(?P<hi>[0-9]+)")
for value in ["EUR 50-70", "EUR 70-50", "EUR 5-8 approx"]:
    match = band.fullmatch(value)  # consume the whole field
    if match is None:
        print("shape")
    elif int(match["lo"]) > int(match["hi"]):
        print("order")
    else:
        print(match.groupdict())
```

The first result contains three strings. The reversed band passes the grammar and fails the numeric rule. The trailing word fails fullmatch. A search could find a valid substring inside the bad field.[^1]

## Change one thing #level/mid

Accept optional whitespace around the dash using `\s*`. Test a tab and a newline too. If only spaces are allowed, use `[ ]*` instead.

## Where it breaks #level/senior

A format test cannot establish that a currency exists. Keep business checks separate. Bound input length before applying complex expressions and use a parser when quoted fields can contain delimiters.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- Why convert both bounds?
> Text order puts 100 before 20. Integer order puts 20 first.

> [!question]- Which operation finds a code inside a paragraph?
> search scans for a matching substring. fullmatch validates the entire value.

## Related

[[Python Unicode and Encodings]] · [[Python Decimal Money]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — re, regular expression syntax and search versus match.

> [!lesson-nav] Python · 15 of 54
> [[Python Unicode and Encodings|← Previous]] · [[_Python|Topic map]] · [[Python Decimal Money|Next → Decimal Money]]
