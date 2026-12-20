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

# Drizzle Studio and Schema Checks

> [!abstract] Ask each tool one question
> A green migration check is reassuring until the live table still lacks slots. Separate checks on history, declarations, live objects and actual application behavior.[^1]

## Pattern

Check examines migration consistency. Export renders schema SQL. Studio provides an interactive database view. Only a live query against the intended target can show what that role currently sees.[^1]

## Command walkthrough

Use [[Drizzle PostgreSQL Setup]]. From the lab root, compare the exported DDL with the migration. Read the Studio flags without opening a service.[^1]

```sh
npx drizzle-kit check
npx drizzle-kit export
npx drizzle-kit studio --help
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. Check passed and export produced CREATE TABLE statements. Studio command help was inspected. No Studio session was opened.[^2]

## History check

**What is drizzle-kit check for?**

It examines generated migration history for consistency. Run it after merging migration changes. A passing result cannot prove that a backfill is correct.[^1]

## Schema export

#level/mid **How does export differ from generate?**

Export prints SQL representing the declared schema. Generate creates a transition using prior snapshots. Use export for a review of the intended shape. Do not run a full CREATE script as a substitute for an upgrade.[^1]

## Studio access

#level/mid **How should a developer inspect a shared database in Studio?**

Use an authorized development target, narrow privileges and a local binding. Studio can modify data if its database role permits it. Avoid sharing credentials, exposing the connection service or enabling unnecessary query logging.[^1]

## False assurance

#level/senior **History passes but a request reports a missing column. What is the first comparison?**

Check the actual database, role and namespace used by the process against the migration target. Then inspect the journal and catalog. A successful deployment to another schema cannot fix the caller’s search path.[^1]

## Rollback rehearsal

#level/senior **What does testing only a fresh database fail to exercise?**

Existing data, upgrade ordering, incompatible old writers and production lock behavior. Replay migrations from a populated prior version. Assert counts, required values and application reads with realistic roles before deciding that rollout is safe.[^1]

## Review evidence

#level/senior **Which evidence would justify approving a risky unique index?**

Inspect duplicate groups and null behavior, generated DDL and measured lock impact on a representative copy. Check whether the chosen migration runner can perform the index build in its required transaction context. Define remediation for a failed build before rollout.[^1]

## Find the missing check

#level/mid A check passes and export includes slots, but requests fail under the application role.

> [!example]- Compare your result
> Inspect the live namespace, journal, privileges and the actual column. A schema declaration and a clean local history are not a runtime probe.[^1]

## Check yourself

> [!question]- Can a successful export prove that production has the table?
> No. It renders the model without verifying the target.[^1]

> [!question]- What is drizzle-kit check for?
> It examines generated migration history for consistency.[^1]

## Related

[[SQL Migrations]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle release operations#Drizzle Studio and Schema Checks]] · [[SQL Migrations]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle release operations]].

> [!lesson-nav] Drizzle ORM · 32 of 37
> [[Drizzle Team Migrations|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Deterministic Seeding|Next → Drizzle Deterministic Seeding]]
