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

# Drizzle Kit Configuration

> [!abstract] Make the target explicit
> A developer generated a migration from a test schema and applied it to the wrong project. Separate the choice of model, history folder and connection.[^1]

## Pattern

Start with defineConfig in drizzle.config.ts. Dialect selects PostgreSQL, schema selects exported files and out holds migration artifacts. dbCredentials supplies the connection for live operations. Keep the URL in the environment and verify the resolved target independently.[^1]

```mermaid
flowchart TB
 A["Config"] --> B["Schema exports"] --> C["Migration directory"]
```
*Make the target explicit in the job board exercise.*[^1]

## Command walkthrough

Use [[Drizzle PostgreSQL Setup]]. Inspect configuration without applying DDL. Run from the lab root.[^1]

```sh
npx drizzle-kit export
```

> [!example]- drizzle.config.ts
> ```ts
> import { defineConfig } from 'drizzle-kit'
> export default defineConfig({
>   dialect: 'postgresql',
>   schema: './src/schema.ts',
>   out: './drizzle',
>   dbCredentials: { url: process.env.DATABASE_URL! },
>   strict: true, // Confirm push changes in this lab.
> })
> ```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. Kit loaded this configuration and exported DDL for teams and jobs. The compiler accepted it with stable Kit 0.31.11.[^2]

## Two inputs

**Can you generate SQL with no production URL?**

Generation needs the model, dialect and previous snapshots. It does not need to contact production. Configuration code can itself demand a URL. Keep pure generation independent of runtime connection initialization. Check scripts before running them in CI.[^1]

## Scope filters

#level/mid **How do you avoid managing unrelated tables?**

Specify schemaFilter and tablesFilter where supported. Inspect extension-owned objects and use extensionsFilters for supported exclusions. The declaration path, database namespaces and live object filters serve different purposes. Verify defaults again when upgrading to the preview, especially expanded schema scope.[^1]

## Environments

#level/senior **What should vary between staging and production?**

Usually credentials and deployment controls. Promote the same reviewed SQL history to both. Use --config for separate files. Review migrations.table and migrations.schema before changing the journal. Casing, breakpoints, introspection options, role management and driver overrides can alter generated output or deployment behavior.[^1]

## Namespace changes

#level/senior **Why review schemaFilter before upgrading Kit?**

The RC can manage more schemas by default than the stable workflow expected. Explicitly scope the intended namespaces and compare the diff against a disposable clone. A larger discovery set can introduce changes outside the job board.[^1]

## Read configuration aloud

#level/mid Identify the files, target database, migration history and excluded objects before running a command.

> [!example]- Compare your result
> For the lab these are src/schema.ts, the URL in this shell, ./drizzle and the selected PostgreSQL scope. Never infer the environment from a filename alone.[^1]

## Check yourself

> [!question]- Which setting points at the TypeScript model?
> schema. The database namespace filter is called schemaFilter.[^1]

> [!question]- Can you generate SQL with no production URL?
> Generation needs the model, dialect and previous snapshots. It does not need to contact production.[^1]

## Related

[[SQL Migrations]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle kit workflows#Drizzle Kit Configuration]] · [[SQL Migrations]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle kit workflows]].

> [!lesson-nav] Drizzle ORM · 28 of 37
> [[Drizzle Pagination|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Kit Generate and Migrate|Next → Drizzle Kit Generate and Migrate]]
