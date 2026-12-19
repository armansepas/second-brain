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

# Python Wheels and Publishing

> [!abstract] A command works inside the checkout. Test what an installer receives before publishing.[^1]

## Build a distribution

Use the original first-board project before adding local workspace dependencies. The build backend reads pyproject.toml, packages the source and generates distribution metadata. A source distribution is an archive for building. A wheel is installable.[^1]

```sh
uv build
uv run --isolated --no-project --with dist/first_board-0.1.0-py3-none-any.whl first-board
```

The second command printed Hello from first-board! The flags keep the checkout’s project dependencies out of the test. Inspect `dist/` and use the actual wheel filename if the version changes.

## Catch a missing file #level/mid

A wheel may import correctly while missing a template. Add a test that opens the resource from the installed package, run it outside the source tree and compare with the archive contents using `uv run python -m zipfile -l` followed by the wheel path.

## Release gate #level/senior

Review the distribution name, version, author metadata, public files and index destination. Build once from a clean checkout and test those exact artifacts. `uv publish` uploads distribution files to the configured registry. Reserve it for an authorized release with a verified destination. Local workspace sources can hide undeclared public requirements. Test `uv build --no-sources` before releasing.


> [!ai] Verified on Linux
> Ran the main walkthrough in first-board using CPython 3.15.3, uv 0.13.16, Ruff 0.17.7, mypy 2.4.1 and pytest 9.2.0. No package was published.

## Check yourself

> [!question]- Which artifact did the command install?
> The wheel named by --with.

> [!question]- Why inspect the archive even when the greeting works?
> That code path may never read data files required by a different command.

## Related

[[Python Projects with uv]] · [[Python Modules Packages and Imports]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] · [[src 2026-12-16 python libraries]] — uv packaging guide and building distributions.

> [!lesson-nav] Python · 44 of 54
> [[Python pytest Isolation|← Previous]] · [[_Python|Topic map]] · [[Python uv Workspaces|Next → uv Workspaces]]
