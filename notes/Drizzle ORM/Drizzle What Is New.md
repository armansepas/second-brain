---
type: concept
status: draft
sources: ["[[src 2026-12-20 drizzle releases and lab]]", "[[src 2026-12-20 drizzle relations]]", "[[src 2026-12-20 drizzle production data]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-01-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched]
---

# Drizzle What Is New

> [!abstract] First checkpoint · 2026-12-20
> The job board runs on drizzle-orm 0.45.4 and drizzle-kit 0.31.11. Some live documentation already uses 1.0.0-rc.6. Keep a separate preview project until the migration checks below pass.[^1]

## Stable baseline

| Package | Release | Change and action |
|---|---|---|
| [ORM 0.45.4](https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.4) | 2026-10-08 | Explicit named preparation with postgres-js could miss preparation. After updating, inspect session reuse on that adapter. Our pg example verifies result values only. See [[Drizzle Prepared Queries#Pool behavior]]. |
| [Kit 0.31.11](https://github.com/drizzle-team/drizzle-orm/releases/tag/drizzle-kit%400.31.11) | 2026-09-21 | Checks now warn about silent skips. Review warnings alongside catalog state and journal entries before accepting a clean exit. See [[Drizzle Studio and Schema Checks#False assurance]]. |

This is the first comparison. The course’s treatment of joins, keys and transaction boundaries documents existing behavior. Neither patch introduced those features.[^1]

## Preview migration rehearsal

#level/mid [RC.6](https://orm.drizzle.team/docs/latest-releases/drizzle-orm-v1rc6) shipped on 2026-11-20. The rows below compare 0.x with the preview line. They include changes introduced before RC.6.[^1]

| Area | Stable starting point | Preview action and regression check |
|---|---|---|
| Relations | Separate relations objects and callback filters | Register defineRelations and use the v2 object form. Omit absent keys. Test no children separately from closed-only children in [[Drizzle Relational API Migration#Existence]]. |
| Replicas | Select can go to a replica automatically | Default goes to primary. Choose $replica explicitly when stale reads are acceptable. Count routing choices in [[Drizzle Caching and Replicas#Double staleness]]. |
| Validation | drizzle-zod is a separate package | Use drizzle-orm/zod and rerun whitespace, missing and unknown-field cases from [[Drizzle Runtime Validation#Override policy]]. |
| Types | Custom conversion workarounds may expect wire strings | Compare raw and mapped values under the configured driver. Remove redundant parsing only after round trips in [[Drizzle Custom Types#Driver changes]]. |
| Indexes | Stable schema builders can declare concurrent creation | RC.6 removes .concurrently(). For earlier preview snapshots, up converts format 9 to 10. Preserve historical SQL and review the operational build procedure in [[Drizzle Constraints and Indexes#Index budget]]. |
| Kit runtime | Existing automation may load CommonJS builds | RC.6 Kit ships ESM only and specifies Node ^20.19.0 or >=22.12.0. Verify CI imports and CLI invocations before switching. |
| Kit scope | Stable lab operates on public | Explicitly constrain schemaFilter. Preview push and pull can consider all schemas. Diff against a clone in [[Drizzle Kit Configuration#Namespace changes]]. |
| Migration layout | SQL files and meta/_journal.json | Preview v3 groups SQL and snapshots by migration. Follow the documented upgrade path on a copy. Keep the database’s migration records distinct from local files. See [[Drizzle Team Migrations#Snapshot upgrade]]. |

## Driver choices

#level/senior A stable pg multirow INSERT is one statement. The preview native PostgreSQL driver also offers batch for a transaction, pipeline for independent results on one pooled connection and parallel for work across the pool. Pipeline and parallel do not supply a shared transaction. Choose atomicity first, then measure round trips and connection pressure.[^1]

## History

- 2026-12-20 · Initial checkpoint. Stable ORM 0.45.4 and Kit 0.31.11. Preview 1.0.0-rc.6. No earlier Drizzle topic existed.

## Next review

Compare [ORM releases](https://github.com/drizzle-team/drizzle-orm/releases), [release feed](https://orm.drizzle.team/docs/latest-releases) and [v1 changes](https://orm.drizzle.team/docs/v0-v1-changes) against the baseline above. Check registry tags separately for each package. Re-run the fixture, relation comparison and a populated upgrade before changing lesson imports.[^1]

> [!ai] Verified
> Stable lab and isolated RC.6 relation query ran on Node 24.11.1 with PostgreSQL 19.0. The migration table is a review checklist. A production upgrade was not performed.

## Related

[[_Drizzle ORM|Course map]] · [[Drizzle Relational API Migration]]

[^1]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle relations]] · [[src 2026-12-20 drizzle production data]].

> [!lesson-nav] Drizzle ORM · 37 of 37
> [[Drizzle Serverless Performance|← Previous]] · [[_Drizzle ORM|Topic map]] · [[_Drizzle ORM Interview|Next → Drizzle ORM Interview]]
