---
type: interview
status: draft
sources: ["[[src 2026-12-20 drizzle connections]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched, interview]
topics: ["[[_Drizzle ORM]]"]
lessons: ["[[Drizzle The ORM Mental Model]]", "[[Drizzle PostgreSQL Setup]]", "[[Drizzle Connection Lifecycle]]"]
questions: 12
---

# Drizzle ORM Interview - Connections

> [!abstract] Connections on the job board
> Start with [[Drizzle The ORM Mental Model]] · [[Drizzle PostgreSQL Setup]] · [[Drizzle Connection Lifecycle]]. Answer aloud, then open the explanation and retry the linked example.

> [!tip] Assume the initial fixture unless the question changes it
> Core owns Rust (open, two slots), QA (closed) and Web (open). Design has no jobs. Stable means ORM 0.45.4 and Kit 0.31.11 with node-postgres. Preview means 1.0.0-rc.6.

> [!ai] Verified
> Questions refer to the linked lessons and their checks on PostgreSQL 19.0 and TypeScript 7.1.2. Hosted services, deployment choices and workload estimates are discussion cases.

## Easy

### Q1 · easy · What does headless mean here?

> [!success]- Answer
> **Short answer** — Drizzle supplies a library you call from your own modules.
>
> **Why** — The driver transports requests, ORM builds and maps them, Kit manages schema changes. You can use the SQL builder with an independently managed database.
>
> **Learn it** — [[Drizzle The ORM Mental Model#Boundaries]]

### Q2 · easy · Which file controls application connections?

> [!success]- Answer
> **Short answer** — The application imports src/db.ts to create a pool and a Drizzle client.
>
> **Why** — Kit reads drizzle.config.ts in its own process. Both processes need the intended database URL. A successful migration on one database cannot populate a different one.
>
> **Learn it** — [[Drizzle PostgreSQL Setup#Four files]]

### Q3 · easy · What is the difference between release and end?

> [!success]- Answer
> **Short answer** — Release gives one checkout back. End drains the pool for shutdown.
>
> **Why** — Calling end in an HTTP request can break later requests that share that pool.
>
> **Learn it** — [[Drizzle Connection Lifecycle#Lease or shutdown]]

## Medium

### Q4 · medium · Does calling `toSQL()` insert or fetch anything? #level/mid

> [!success]- Answer
> **Short answer** — It compiles the builder into SQL text and bound values.
>
> **Why** — Awaiting the query executes it. Compare the placeholder positions with the parameters before blaming PostgreSQL for a wrong filter.
>
> **Learn it** — [[Drizzle The ORM Mental Model#Inspection]]

### Q5 · medium · Why check current_database before loading jobs? #level/mid

> [!success]- Answer
> **Short answer** — It reveals which database answered the request.
>
> **Why** — Check the host and role as well when environments reuse database names. A missing environment variable should fail at startup before any schema operation.
>
> **Learn it** — [[Drizzle PostgreSQL Setup#First probe]]

### Q6 · medium · Why can BEGIN and COMMIT on separate pool.query calls misbehave? #level/mid

> [!success]- Answer
> **Short answer** — Each call may borrow a different backend session.
>
> **Why** — Use db.transaction and its tx handle or one explicitly checked-out client for the complete unit of work.
>
> **Learn it** — [[Drizzle Connection Lifecycle#Session affinity]]

## Hard

### Q7 · hard · Should a team dashboard use a join or a relation? #level/senior

> [!success]- Answer
> **Short answer** — Choose the result shape first. A join returns flat combinations. Relational queries can return one team with a jobs array.
>
> **Why** — Use explicit joins for grouped reporting. For a nested response inspect the generated query and bound the child list before accepting its cost.
>
> **Learn it** — [[Drizzle The ORM Mental Model#Result shape]]

### Q8 · hard · Can you replace a network driver just by changing the URL? #level/senior

> [!success]- Answer
> **Short answer** — Only when the existing adapter and transport support the target.
>
> **Why** — Node TCP, an HTTP endpoint, a WebSocket session and local PGlite have different setup and transaction capabilities. Verify the actual operations and runtime before switching.
>
> **Learn it** — [[Drizzle PostgreSQL Setup#Adapter choice]]

### Q9 · hard · What distinguishes pool saturation from a slow select? #level/senior

> [!success]- Answer
> **Short answer** — Measure acquisition wait separately from execution time.
>
> **Why** — Compare waitingCount, idleCount and totalCount with backend activity. An increasing queue with idle database sessions can signal leaked checkouts.
>
> **Learn it** — [[Drizzle Connection Lifecycle#Queue diagnosis]]

## Expert

### Q10 · expert · How can a typed query fail after deployment? #level/senior

> [!success]- Answer
> **Short answer** — Its types came from the imported declaration. A database can still be missing the selected column.
>
> **Why** — Compare the migration journal and catalog on the targeted database. Roll out an additive change before code that needs it. A clean build only checked the application.
>
> **Learn it** — [[Drizzle The ORM Mental Model#Contract drift]]

### Q11 · expert · A service already owns the database schema. How do you adopt Drizzle? #level/senior

> [!success]- Answer
> **Short answer** — Pull a representation into a separate directory and compare it with the live objects.
>
> **Why** — Decide which system owns future migrations. Replaying a fresh CREATE baseline against an existing database can collide with every existing table.
>
> **Learn it** — [[Drizzle PostgreSQL Setup#Existing systems]]

### Q12 · expert · Would doubling max fix a surge across 40 workers? #level/senior

> [!success]- Answer
> **Short answer** — Four sessions per worker already allow 160 connections. Doubling permits 320.
>
> **Why** — Reserve room for other services, deployment overlap and administration. Bound concurrency and measure queueing before growing a fleet-wide budget.
>
> **Learn it** — [[Drizzle Connection Lifecycle#Fleet budget]]

> [!lesson-nav] Drizzle ORM Interview · 1 of 11
> [[_Drizzle ORM Interview|← Previous]] · [[_Drizzle ORM Interview|Interview map]] · [[Drizzle ORM Interview - Schema Types|Next → Schema Types]]
