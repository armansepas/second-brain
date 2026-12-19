---
type: concept
status: draft
sources: ["[[src 2026-11-29 project-architectures docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2028-11-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [layered architecture, n-tier, three-layer architecture, presentation domain data]
tags: [architecture, layers]
---

# Project Architectures Layered Architecture

> [!abstract] In one breath
> Split the app into **presentation** (HTTP, UI), **domain** (rules, calculations) and **data access**, and let each layer depend only on the one below. It's the default most frameworks nudge you into, and it works well until one layer gets big.

## The story

The job board's "list open jobs" endpoint started as one Hono handler with SQL inside.
Now the web app and an admin export both need the same "salary midpoint" rule, and the SQL is copy-pasted twice.
Pulling the rule into one place and the SQL into another is the oldest fix there is: layers.

## The picture

```mermaid
flowchart TB
  P["Presentation<br/>routes/jobs.ts · HTTP in, JSON out"]
  D["Domain / service<br/>services/job-service.ts · rules"]
  A["Data access<br/>data/job-repository.ts · SQL"]
  DB[("PostgreSQL")]
  P --> D --> A --> DB
```
*Dependencies run top to bottom. The domain depends on the data layer, which is the one thing hexagonal architecture later flips.*[^1]

## How it works

### 1. Three layers, three kinds of thinking
Fowler: "separate it into three broad layers: presentation (UI), domain logic (aka business logic), and data access."[^1]
His main reason isn't swapping databases. It's that layering "allows me to **reduce the scope of my attention**".[^1]

**Pattern**
```text
routes/    → knows HTTP, calls services
services/  → knows rules, calls repositories
data/      → knows SQL, returns rows
```

**In the job board** (`src/layered/`)
```ts
// services/job-service.ts: domain layer, depends DOWN on data
export function jobService(repo: JobRepository) {
  return {
    async listOpenJobs() {
      const rows = await repo.findOpen()
      // A business rule: show the salary midpoint on every card.
      return rows.map((r) => ({ id: r.id, title: r.title, salaryMid: (r.salary_min + r.salary_max) / 2 }))
    },
  }
}
```
```ts
// routes/jobs.ts: presentation layer, depends DOWN on the service
export function jobRoutes(service: JobService) {
  return new Hono().get('/jobs', async (c) => c.json(await service.listOpenJobs()))
}
```

### 2. Layers are logical, not physical
"These layers are logical layers not physical tiers. I can run all three layers on my laptop".[^1] A *tier* is a separate machine or process; a *layer* is just a folder or module.

### 3. More layers don't break the pattern
"A common variation is to put a service layer between the domain and presentation". Fowler doesn't think "more layers breaks the essential pattern".[^1]

### 4. When the app grows, split by domain first
"once any of these layers gets too big you should split your top level into domain oriented modules which are internally layered."[^1]

```text
src/                          src/
├─ routes/   (40 files)       ├─ jobs/      routes · service · data
├─ services/ (40 files)  →    ├─ hiring/    routes · service · data
└─ data/     (40 files)       └─ companies/ routes · service · data
```
*Left: layers at the top level ("screams" framework). Right: domain modules, each layered inside.*

## Use it when / skip it when

> [!ai] My synthesis from the sources in this note, not a quote
> Quoted cells carry their own footnote; the rest is judgement.

| Use it when | Skip it when |
|---|---|
| a small or medium app with one main UI | rules must be tested with no DB at all (use [[Project Architectures Hexagonal Ports and Adapters\|hexagonal]]) |
| the team knows MVC-style frameworks | most requests are simple and different (use [[Project Architectures Feature Folders and Vertical Slices\|vertical slices]]) |
| inside each domain module of a bigger app | the top level has grown past ~10 files per layer |

## Gotchas

> [!warning] The domain still depends on the database
> `job-service.ts` receives rows shaped like the `jobs` table (`salary_min`). Rename a column and the domain changes. Cockburn's complaint: people "let the application logic leak across the layer boundaries".[^2] The fix is a mapper or port, which is [[Project Architectures Hexagonal Ports and Adapters|hexagonal]].

> [!warning] Don't split teams by layer
> Fowler calls separate UI, back-end and database teams an anti-pattern: "Developers don't have to be full-stack but teams should be."[^1]

> [!ai] Verified (2026-11-29, TypeScript 7.0.2, Hono 4.13.23, pg 8.23.1, PostgreSQL 19.0)
> `routes → service → repository` was wired against a real Postgres database. `GET /jobs` returned the two open jobs sorted by title, and the first card had `salaryMid: 80000` (70 000–90 000).

## Check yourself

> [!question]- What's Fowler's main reason for layering, if not swapping the database?
> Reducing the scope of attention: you can think about UI, rules and data one at a time. He rarely sees anyone actually swap the data layer.

> [!question]- Your `services/` folder has 60 files. What does Fowler suggest?
> Split the top level into domain modules (`jobs/`, `hiring/`), each layered inside.

## Related

[[Project Architectures Overview]] · [[Project Architectures Hexagonal Ports and Adapters]] · [[Project Architectures Feature Folders and Vertical Slices]] · [[_Hono|Hono]] · [[_Node Backend|Node Backend]]

[^1]: [[src 2026-11-29 project-architectures docs]]: Fowler, "Presentation Domain Data Layering".
[^2]: [[src 2026-11-29 project-architectures docs]]: Cockburn, "Nature of the Solution".

> [!lesson-nav] Project Architectures · 3 of 12
> [[Project Architectures Dependency Direction and Boundaries|← Previous]] · [[_Project Architectures|Topic map]] · [[Project Architectures Hexagonal Ports and Adapters|Next → Hexagonal Ports and Adapters]]
