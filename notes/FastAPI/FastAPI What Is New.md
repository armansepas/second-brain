---
type: howto
status: draft
sources: ["[[src 2026-12-16 fastapi and pydantic]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-01-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior]
aliases: []
tags: [enriched, fastapi]
---

# FastAPI What Is New

> [!abstract] FastAPI 0.168.1 is the first measured baseline on 2026-12-16. Recheck the release stream before upgrading.[^1]

## What changed

[Releases](https://fastapi.tiangolo.com/release-notes/) added lifespan dependencies in 0.166.0 on December 9. A resource previously wired through a lifespan context and app.state can now be supplied via `Depends(pool, scope="lifespan")`. The older explicit lifespan style remains useful. One factory is created per worker.[^1]

0.167.0 added Annotated dependencies in dependencies lists. 0.168.0 added context-manager dependencies. The December 14 patch 0.168.1 documented upgrades. The lab uses a yielding dependency and exercises startup with TestClient. With the installed Starlette, using only httpx gave a deprecation warning. Installing httpx2 2.18.1 removed it.

## History

- 2026-12-16 · First comparison point 0.168.1. Revisit [[FastAPI Lifespan and Dependencies]] and rerun [[FastAPI Local Lab]] against the next lockfile.

## Check yourself

> [!question]- Can a pre-0.166 deployment use this lifetime declaration?
> Upgrade first or keep explicit lifespan wiring.

> [!question]- Which resource stays request-local?
> The session. The factory is shared.

## Related

[[FastAPI Lifespan and Dependencies]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] — linked release history and migration notes.

> [!lesson-nav] FastAPI · 25 of 25
> [[FastAPI Deployment and Rollouts|← Previous]] · [[_FastAPI|Topic map]] · [[_FastAPI Interview|Next → FastAPI Interview]]
