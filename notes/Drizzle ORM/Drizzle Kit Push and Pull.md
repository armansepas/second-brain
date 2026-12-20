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

# Drizzle Kit Push and Pull

> [!abstract] Choose which side owns the truth
> A fresh prototype can accept direct changes. An existing production database usually needs an audit of what is already there. Push and pull move in opposite directions.[^1]

## Pattern

Push reads the catalog, computes a difference against declarations and can apply SQL directly. Pull reads the database and writes a model and related artifacts. Use a separate output directory for inspection. For reviewed deployments keep generate and migrate as the durable path.[^1]

```mermaid
flowchart TB
 A["Live database"] --> B["Pull to staging"] --> C["Review schema"]
```
*Choose which side owns the truth in the job board exercise.*[^1]

## Command walkthrough

Use [[Drizzle PostgreSQL Setup]]. Pull into a new folder from the lab root. Set EMPTY_LAB_URL separately to an empty disposable database for push. Do not use this experiment on shared data.[^1]

```sh
npx drizzle-kit pull --dialect postgresql --url "$DATABASE_URL" --out ./inspection
# Only target an empty lab.
npx drizzle-kit push --dialect postgresql --url "${EMPTY_LAB_URL:?set empty lab URL}" --schema ./src/schema.ts
```

## Compare the unique key

Run this in the lab SQL console and compare the result with inspection/schema.ts. The catalog in this run showed team_id before title.[^2]

```sql
-- Inspect the real column order before approving a diff.
select conname, pg_get_constraintdef(oid)
from pg_constraint where conrelid = 'jobs'::regclass;
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. Push worked on an empty database. Pull of the populated lab emitted the two unique columns in reverse order from the catalog. A subsequent populated push asked about truncation and stopped. No rows were truncated.[^2]

## Direction

**What does push leave out of a normal generated workflow?**

It can change the live schema without producing a reviewed, replayable migration chain. Use a disposable branch database for iteration. Reconcile the final model with versioned history before promoting anything.[^1]

## Catalog review

#level/mid **What would you compare after pulling a legacy schema?**

Compare columns, defaults, constraint ordering, foreign keys, indexes, views and policies with the original catalog. Check identifier casing and unsupported expressions manually. Review reconstructed relations and avoid assuming they encode application authorization.[^1]

## Suspicious diff

#level/senior **A push wants to truncate a table for a constraint you believe exists. What now?**

Stop before confirmation. Inspect pg_get_constraintdef and index definitions against both the pulled and original declarations. Reproduce on a copy. Check the actual data for violations. A different column order can change index utility even when uniqueness covers the same pairs. Never assume a destructive prompt is harmless.[^1]

## Adoption

#level/senior **How should the first pull be treated when onboarding an existing service?**

Keep generated baseline artifacts for review and decide how the existing deployment will be recognized. Test initialization on an empty database and adoption on a populated copy separately. Avoid blindly marking pending migrations applied.[^1]

## Diff three representations

#level/mid Compare catalog columns, the declared unique pair and the output of pull in a separate folder.

> [!example]- Compare your result
> Record both order and membership. Check whether another index depends on that order. Decline any truncation until the difference has a verified explanation.[^1]

## Check yourself

> [!question]- Does pulling a schema copy the job rows?
> No. It describes database objects.[^1]

> [!question]- What does push leave out of a normal generated workflow?
> It can change the live schema without producing a reviewed, replayable migration chain.[^1]

## Related

[[SQL Migrations]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle kit workflows#Drizzle Kit Push and Pull]] · [[SQL Migrations]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle kit workflows]].

> [!lesson-nav] Drizzle ORM · 30 of 37
> [[Drizzle Kit Generate and Migrate|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Team Migrations|Next → Drizzle Team Migrations]]
