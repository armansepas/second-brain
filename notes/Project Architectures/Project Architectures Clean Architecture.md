---
type: concept
status: draft
sources: ["[[src 2026-11-29 project-architectures docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2028-11-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [clean architecture, the dependency rule, Uncle Bob architecture, onion architecture]
tags: [architecture, clean-architecture]
---

# Project Architectures Clean Architecture

> [!abstract] In one breath
> Robert C. Martin's 2012 synthesis of hexagonal, onion and similar styles into **concentric circles**: entities in the middle, then use cases, then interface adapters, then frameworks and drivers. One rule makes it work: **source code dependencies only point inward**.

## The story

The job board's hexagonal `hiring` module works, but a new teammate asks: "Where does the salary rule go, in `domain/` or `use-cases/`? Can a use case return a Postgres row?"
Hexagonal splits inside from outside; it doesn't say how to layer the inside. Clean architecture does.

## The picture

```mermaid
flowchart TB
  FD["Frameworks & Drivers<br/>Hono, pg, main.ts"] --> IA["Interface Adapters<br/>adapters/http.ts · adapters/postgres-*.ts"]
  IA --> UC["Use Cases<br/>use-cases/apply-to-job.ts"]
  UC --> EN["Entities<br/>domain/application.ts · domain/salary-range.ts"]
```
*Read each arrow as "knows about". The circles are drawn as a chain here; in Martin's diagram each one wraps the next.*[^1]

## How it works

### 1. The Dependency Rule
"_source code dependencies_ can only point _inwards_. Nothing in an inner circle can know anything at all about something in an outer circle."[^1]
That includes names *and* data formats: "data formats used in an outer circle should not be used by an inner circle".[^1]

### 2. The four circles, mapped to the job board

| Circle | Martin's definition | Job board file |
|---|---|---|
| **Entities** | "_Enterprise wide_ business rules" | `domain/application.ts` (`decideApplication`), `jobs/domain/salary-range.ts` |
| **Use Cases** | "_application specific_ business rules … all of the use cases of the system" | `use-cases/apply-to-job.ts` |
| **Interface Adapters** | "convert data from the format most convenient for the use cases and entities, to the format most convenient for some external agency" | `adapters/http.ts`, `adapters/postgres-*.ts` |
| **Frameworks & Drivers** | "The Web is a detail. The database is a detail." | Hono, `pg`, `main.ts` |

[^1]

"No, the circles are schematic. You may find that you need more than just these four."[^1] The rule matters, not the count.

### 3. Entities vs use cases: which rule goes where?
An entity rule holds for **any** app that uses jobs ("a job receives applications only when open"). A use-case rule is about **this** app's flow ("check the job, check duplicates, save, return").

**Pattern**
```ts
entity:   canReceiveApplications(job)          // true in every app
use case: applyToJob(cmd) → calls ports + entity rules in order
```

**In the job board**
```ts
// src/modules/jobs/domain/job.ts: entity rule, lives next to the job
export function canReceiveApplications(job: Job): boolean {
  return job.status === 'open'
}
```

### 4. Only simple data crosses a boundary
"We don't want to cheat and pass _Entities_ or Database rows."[^1] The adapter converts the row into the inner circle's shape:

```ts
// src/modules/jobs/adapters/postgres-job-catalog.ts
const r = rows[0]
if (!r) return null
// Map the DB row into the domain shape; rows never leak past this file.
return {
  id: r.id,
  companyId: r.company_id,
  title: r.title,
  status: r.status,
  salary: salaryRange(r.salary_min, r.salary_max, r.currency as Currency),
}
```
`salary_min` (snake case, a DB concern) stops here. Inside, it's a `SalaryRange` value object.

### 5. Crossing outward: the output port
When a use case must call outward (a presenter, a repository), "we have the use case call an interface … in the inner circle, and have the presenter in the outer circle implement it".[^1]
That's the same move as a hexagonal driven port; see [[Project Architectures Dependency Direction and Boundaries]].

## Comparison

| | Hexagonal (Cockburn) | Clean (Martin) |
|---|---|---|
| Core idea | inside vs outside, symmetric ports | concentric circles of policy vs detail |
| Layers inside the app | not specified | entities, use cases (at least) |
| Vocabulary | port, adapter, driving, driven | entity, use case, interface adapter, output port |
| Rule | inside never leaks outside | dependencies point inward |

Martin lists Cockburn's hexagonal architecture first among the ideas he integrates, and says they "all have the same objective, which is the separation of concerns".[^1]

## Use it when / skip it when

> [!ai] My synthesis from the sources in this note, not a quote
> Quoted cells carry their own footnote; the rest is judgement.

| Use it when | Skip it when |
|---|---|
| business rules are rich and long-lived | it's CRUD with almost no rules |
| several delivery mechanisms (web, API, jobs) share them | a small team needs speed over isolation |
| you want rule tests that need no framework at all | the "use case" would just forward to a repository |

## Gotchas

> [!warning] Ceremony with no rules behind it
> A `GetJobByIdUseCase` that only calls `repo.findById` adds a file and teaches nothing. Bogard's critique of layered, onion and clean styles: "you start to get many abstractions around concepts that really shouldn't be abstracted".[^2] For simple reads, see [[Project Architectures Feature Folders and Vertical Slices|vertical slices]].

> [!ai] Gotcha: Zod (or any framework) in the entities (my reading of the Dependency Rule)
> Using a Zod schema as the entity type makes the inner circle import a library. Here Zod lives in the HTTP adapter, and the entity is plain TypeScript.

> [!ai] Verified (2026-11-29, TypeScript 7.0.2, pg 8.23.1, PostgreSQL 19.0)
> The row-to-domain mapping above ran against Postgres inside the full app test. dependency-cruiser's `domain-is-pure` rule confirmed that `domain/` imports nothing outside `domain/`: 0 violations, and an error as soon as a domain file imported `hono`.

## Check yourself

> [!question]- Can a use case return the `pg` row it got from the repository?
> No. Rows are an outer-circle format; the adapter maps them into domain types before they cross inward.

> [!question]- "A job can be applied to only when open": entity or use case?
> Entity. It's true for any app that has jobs. The ordering of checks in "apply" is the use case.

## Related

[[Project Architectures Hexagonal Ports and Adapters]] · [[Project Architectures Dependency Direction and Boundaries]] · [[Project Architectures Domain-Driven Design Basics]] · [[Project Architectures Feature Folders and Vertical Slices]]

[^1]: [[src 2026-11-29 project-architectures docs]]: Martin, "The Clean Architecture" (all sections).
[^2]: [[src 2026-11-29 project-architectures docs]]: Bogard, "Vertical Slice Architecture".

> [!lesson-nav] Project Architectures · 5 of 12
> [[Project Architectures Hexagonal Ports and Adapters|← Previous]] · [[_Project Architectures|Topic map]] · [[Project Architectures Domain-Driven Design Basics|Next → Domain-Driven Design Basics]]
