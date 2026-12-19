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

# Python Beautiful Soup Selectors

> [!abstract] A missing title link breaks an importer. Select within each card and count rejected cards so layout drift is visible.[^1]

## The pattern

Parse markup with an explicit parser. select yields matches for a CSS selector. select_one returns the first matching element or None. Keep each query scoped to its own card.[^1]

## Run it

First run `uv add beautifulsoup4` in the project. Save `beautiful_soup_selectors.py` beside `pyproject.toml`. Predict the output, then run `uv run python beautiful_soup_selectors.py`.

```python
from bs4 import BeautifulSoup
html = '<article><a href="/1"> API <b>Dev</b></a></article><article></article>'
page = BeautifulSoup(html, "html.parser")
for card in page.select("article"):
    link = card.select_one("a[href]")  # require a destination
    if link is None:
        print("missing")
        continue
    print(link.get_text(" ", strip=True), link["href"])
```

The output is API Dev /1 followed by missing. An explicit separator keeps adjacent fragments readable.[^1]

## Change one thing #level/mid

Remove href from the first anchor. Both cards should now be rejected. Save a minimal markup fixture so the test stays independent of site availability.

## Where it breaks #level/senior

Separate global lists of titles and links can pair different cards when a field is missing. Track accepted and rejected counts together. Stop a destructive refresh if the parser unexpectedly produces an empty snapshot.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3 with beautifulsoup4 4.15.0. The Job Board exercise is original.

## Check yourself

> [!question]- Why specify a parser?
> Different parsers can repair malformed markup differently.

> [!question]- What does the attribute selector prove?
> The attribute exists. Its destination still needs validation.

## Related

[[_Web Scraping]] · [[Python HTTPX Clients and Transports]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] · [[src 2026-12-16 python libraries]] — Beautiful Soup CSS selectors, get_text and parser choices.

> [!lesson-nav] Python · 48 of 54
> [[Python HTTPX Clients and Transports|← Previous]] · [[_Python|Topic map]] · [[Python Typer Commands|Next → Typer Commands]]
