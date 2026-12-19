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
tags: [enriched, pydantic]
---

# Pydantic What Is New

> [!abstract] Pydantic 2.14.4 is the first measured baseline on 2026-12-16. Recheck the release stream before upgrading.[^1]

## What changed

[2.14.4 release](https://github.com/pydantic/pydantic/releases/tag/v2.14.4) on November 19 updated jiter to 0.19.0 to address a memory issue. Refresh the resolved environment and repeat JSON ingestion checks. The lab checks small inputs, without measuring memory under load.[^1]

An older [V1 to V2 migration](https://docs.pydantic.dev/latest/migration/) matters more for PATCH behavior. A V1 Optional field could implicitly default to None. V2 requires `description: str | None = None` to allow omission and null together. Run contracts.py to compare both dumps. This behavior predates the patch.

## History

- 2026-12-16 · First comparison point 2.14.4. Revisit [[Pydantic Partial Updates and Serialization]] and rerun [[FastAPI Local Lab]] against the next lockfile.

## Check yourself

> [!question]- Is the nullable rule new in 2.14.4?
> No. It is a V2 migration rule.

> [!question]- Does a passing small payload test prove memory behavior?
> No. Profile representative input sizes separately.

## Related

[[Pydantic Partial Updates and Serialization]] · [[_Pydantic]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] — linked release history and migration notes.

> [!lesson-nav] Pydantic · 5 of 5
> [[Pydantic Settings and Environment|← Previous]] · [[_Pydantic|Topic map]] · [[_Pydantic Interview|Next → Pydantic Interview]]
