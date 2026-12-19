---
type: howto
status: draft
sources: ["[[src 2026-12-16 python and uv]]", "[[src 2026-11-30 python docs]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-01-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, python]
---

# Python What Is New

> [!abstract] On 16 December 2026 the course moved from CPython 3.15.2 to 3.15.3 and uv 0.13.10 to 0.13.16. Start at [[Python Setup with uv#Make a project]] for a clean install.[^1]

## Upgrade a checkout

[uv 0.13.15](https://github.com/astral-sh/uv/releases/tag/0.13.15) added the 3.15.3 managed build on December 12. Older catalogs may miss it. Upgrade uv through its installation channel. In a clean checkout whose Python requirement admits this patch, run the following.[^1]

```sh
uv python install 3.15.3
uv python pin 3.15.3  # review the .python-version change
uv sync --locked     # fail if project and lock disagree
uv run python -VV
uv run pytest
```

[0.13.16](https://github.com/astral-sh/uv/releases/tag/0.13.16) adds a `python-version` field to newly written `pyvenv.cfg`. Inspect the selected interpreter directly for older environments. See [[Python Projects with uv]] for the separate role of the lock.

## A patch you can observe #level/mid

[CPython 3.15.3](https://docs.python.org/3.15/whatsnew/changelog.html#python-3-15-3-final) shipped December 8. In gh-162525 the accelerated JSON encoder previously used an overridden string conversion for separators. That could corrupt the document. It now takes the actual characters.[^1]

```python
import json
class Separator(str):
    def __str__(self) -> str:
        return "unexpected"
# The actual string contents are the delimiter.
print(json.dumps([1, 2], separators=(Separator(","), ":")))
```

> [!ai] Verified
> CPython 3.15.3 printed `[1,2]`. The old behavior comes from the release record. Use ordinary strings in application code.

## Deployment check #level/senior

The patch also fixes a free-threaded asyncio race (gh-159449). Exercise the build you deploy with [[Python Async with asyncio]]. A successful run on the default build says little about a race specific to the other one.

## History

- 2026-11-30 · [[Python 3.14 and 3.15 Changes]] covers language features at 3.15.2. The original uv examples used 0.13.10. Keep their dated results separate from this checkpoint.
- 2026-12-16 · Compare the linked changelogs from 3.15.3 and 0.13.16 next time. Preview interpreters are outside the stable path.

## Check yourself

> [!question]- Why can an installed uv miss 3.15.3?
> Its managed build list may predate the release.

> [!question]- Does pinning Python lock dependencies?
> No. The interpreter request and the dependency resolution are separate.

## Related

[[Python Overview]] · [[Python Projects with uv]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] · [[src 2026-11-30 python docs]] — release notes and project sync.

> [!lesson-nav] Python · 54 of 54
> [[Python Redis Cache Expiry|← Previous]] · [[_Python|Topic map]] · [[_Python Interview|Next → Python Interview]]
