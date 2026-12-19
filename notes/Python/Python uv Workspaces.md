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

# Python uv Workspaces

> [!abstract] The scraper and API need one normalization library. Give that library an explicit package boundary.[^1]

## Create a member

In the first-board root after the wheel exercise, create a reusable library. A workspace is a set of packages managed with one lockfile. Each member keeps its own dependency declarations.[^1]

```sh
uv init --lib packages/board-rules --vcs none --author-from none
uv add ./packages/board-rules
uv run --package board-rules python -c "import board_rules; print(board_rules.__name__)"
```

The last line prints board_rules. The distribution name contains a hyphen while the import uses an underscore.

## Trace resolution #level/mid

Read the root pyproject.toml. The workspace members list locates the directory. The project dependencies list declares the requirement. The source entry `board-rules = { workspace = true }` resolves it locally. Add runtime requirements to the member that imports them.

## Choose a boundary #level/senior

One lock coordinates upgrades but requires compatible constraints. A service that must support an incompatible dependency range may need a separate project and lock. Test the library wheel by itself to catch accidental imports from the larger development environment.


> [!ai] Verified on Linux
> Ran the main walkthrough in first-board using CPython 3.15.3, uv 0.13.16, Ruff 0.17.7, mypy 2.4.1 and pytest 9.2.0. No package was published.

## Check yourself

> [!question]- What does --package choose?
> The member whose project context runs the command.

> [!question]- Does workspace membership declare consumption?
> No. Declare a dependency where the library is used.

## Related

[[Python Wheels and Publishing]] · [[Python Projects with uv]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] · [[src 2026-12-16 python libraries]] — uv workspaces, sources and project dependencies.

> [!lesson-nav] Python · 45 of 54
> [[Python Wheels and Publishing|← Previous]] · [[_Python|Topic map]] · [[Python Requests and HTTP Status|Next → Requests and HTTP Status]]
