---
type: howto
status: draft
sources: ["[[src 2026-12-20 drizzle kit workflows]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched]
---

# Drizzle Kit Generate and Migrate

> [!abstract] Review the transition
> Adding slots to existing rows requires a decision about historical values. A desired final schema alone cannot tell the team which old jobs should receive one slot.[^1]

## Pattern

Stable generate compares exported declarations with the previous snapshot. Review the SQL and metadata together. Migrate connects to the database and uses the journal to apply pending work. Inspect existing rows, lock risk and recovery before approval.[^1]

```mermaid
flowchart TB
 A["Snapshot diff"] --> B["Review SQL"] --> C["Apply"] --> D["Journal"]
```
*Review the transition in the job board exercise.*[^1]

## Command walkthrough

Use [[Drizzle PostgreSQL Setup]]. These are the baseline steps from setup. On an initialized lab, inspect the existing SQL and rerun only check and migrate.[^1]

```sh
npx drizzle-kit generate --name=board
# Read the SQL before the next step.
npx drizzle-kit check
npx drizzle-kit migrate
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. The baseline created two tables, a foreign key and an index. A second migrate completed without re-creating the tables.[^2]

## Three records

**Why commit SQL and snapshots together?**

SQL describes the transition. Snapshots provide the next comparison base. The application declaration describes the desired end state. The database migration journal separately records what ran. Losing a local snapshot and deleting a database journal have different failure modes.[^1]

## Rename or replace

#level/mid **Kit asks whether a column was renamed. What evidence decides?**

Check the intended business meaning and whether old values must survive. A drop and add can lose data. A rename preserves values but can break old clients. Inspect generated SQL and test an upgrade on populated rows.[^1]

## Rolling deploy

#level/senior **How do you introduce a required column without breaking old instances?**

Expand with a compatible field or default, deploy compatible writers, backfill in bounded batches, verify, then enforce the constraint. Contract only after old code is gone. Keep one deployment owner for migration execution. A journal does not guarantee low lock time or reversible data changes.[^1]

## Failed deployment

#level/senior **A migration stopped after an error. Is it safe to run again immediately?**

Inspect transaction boundaries, actual catalog state and recorded history before deciding. Operations outside a transaction may already have changed state. Rehearse a forward repair on a copy and ensure the next run cannot duplicate a data change.[^1]

## Review historical rows

#level/mid Plan a transition from nullable slots to required slots on a populated table.

> [!example]- Compare your result
> Count nulls, choose a business default, batch the repair and verify zero nulls before enforcing. A default alone affects later inserts.[^1]

## Check yourself

> [!question]- Does generate discover a manual change in production?
> No. Its comparison uses the previous local snapshot.[^1]

> [!question]- Why commit SQL and snapshots together?
> SQL describes the transition. Snapshots provide the next comparison base. The application declaration describes the desired end state.[^1]

## Related

[[SQL Migrations]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle kit workflows#Drizzle Kit Generate and Migrate]] · [[SQL Migrations]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle kit workflows]].

> [!lesson-nav] Drizzle ORM · 29 of 37
> [[Drizzle Kit Configuration|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Kit Push and Pull|Next → Drizzle Kit Push and Pull]]
