---
type: howto
status: draft
sources: ["[[src 2026-12-20 drizzle release operations]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched]
---

# Drizzle Team Migrations

> [!abstract] Two branches add migrations
> Two branches start from the same snapshot and both create the next migration. The SQL files may have different names while still representing competing histories.[^1]

## Pattern

Treat shared applied migrations as immutable. For this exercise work in a separate copy of the project. Compare the base snapshots, coordinate the intended final model, and replay the resulting chain before merging. The workflow here is a lab recommendation based on stable Kit’s history commands.[^1]

```mermaid
flowchart TB
 A["Rebase branch"] --> B["Regenerate draft"] --> C["Replay and check"]
```
*Two branches add migrations in the job board exercise.*[^1]

## Command walkthrough

Use [[Drizzle PostgreSQL Setup]]. Run from a disposable copy of the initialized project. Inspect the blank SQL and the journal. Keep this experiment out of the shared history.[^1]

```sh
npx drizzle-kit generate --custom --name=backfill
npx drizzle-kit check
# Inspect snapshot compatibility in this copy.
npx drizzle-kit up
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. A custom generation created an empty 0001_backfill.sql. Check and up accepted the current snapshot in a separate copy. No backfill was executed.[^2]

## Custom change

**When do you need a custom migration?**

When a data change, special expression or operational transition cannot be inferred from the declaration diff. Generate an empty migration with --custom and a descriptive --name. Keep it ordered with the schema changes that make it possible.[^1]

## Snapshot upgrade

#level/mid **Does drizzle-kit up run pending application SQL?**

It upgrades Kit’s snapshot format for supported version changes. Check the required version transition, back up history and inspect the metadata diff. Use migrate for database application.[^1]

## Shared base

#level/mid **Two files have distinct names. Can they still conflict?**

Yes. Both may descend from one snapshot and independently change the same column. Review history and semantic dependencies in addition to filenames. Check the merged declaration against the intended final schema.[^1]

## Unpublished work

#level/senior **How would you repair an unapplied branch after another migration merges?**

Preserve any handwritten intent, update the base, then regenerate only unpublished work against the accepted history. Review rename decisions again and replay from both empty and populated states. Never discard a migration that another environment has already applied.[^1]

## Diverged environments

#level/senior **What changes if both branches have already shipped?**

Inventory what actually ran in each environment before planning a forward reconciliation. Avoid rewriting shared files or deleting journal entries to silence divergence. Test a recovery path for each observed starting state.[^1]

## Long backfill

#level/senior **Should a large rewrite run in one migration transaction?**

Measure locks, WAL growth and rollback cost first. A separate resumable job may fit better. Use a stable progress key, small idempotent batches and a final verification query. Keep old and new readers compatible until enforcement is safe.[^1]

## Design a recovery rehearsal

#level/mid One branch adds a required team key and another imports unassigned jobs. Decide which change can safely happen first.

> [!example]- Compare your result
> Introduce a compatible nullable key, make the importer provide it, backfill and verify, then enforce. Rehearse both empty and populated starts.[^1]

## Check yourself

> [!question]- Does a custom filename tell Kit how to fill rows?
> No. You must author, review and test the SQL.[^1]

> [!question]- When do you need a custom migration?
> When a data change, special expression or operational transition cannot be inferred from the declaration diff.[^1]

## Related

[[PostgreSQL Online Schema Changes]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle release operations#Drizzle Team Migrations]] · [[PostgreSQL Online Schema Changes]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle release operations]].

> [!lesson-nav] Drizzle ORM · 31 of 37
> [[Drizzle Kit Push and Pull|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Studio and Schema Checks|Next → Drizzle Studio and Schema Checks]]
