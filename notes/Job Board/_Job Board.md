---
type: map
status: draft
sources: [me]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after:
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Job Board]
tags: [project, integration]
---

# Job Board

> [!abstract] What this is
> One realistic app, **a job board**, that every topic's capstone builds a slice of. Each capstone stays runnable on its own, and together they show how the whole stack fits.

## The product

- **Candidates** browse and search jobs, save jobs, compare them, apply (multi-step form) and chat with an AI job-match assistant.
- **Employers** post and manage jobs, and see applications.
- **Admins** see analytics such as salary statistics and trending tags.

## Domain model

```mermaid
erDiagram
  USER ||--o{ APPLICATION : submits
  USER ||--o{ SAVED_JOB : saves
  COMPANY ||--o{ JOB : posts
  USER }o--|| COMPANY : "employer of (optional)"
  JOB ||--o{ APPLICATION : receives
  JOB ||--o{ SAVED_JOB : "saved as"
  JOB }o--o{ TAG : "tagged with"
```
*The shared vocabulary. Every capstone uses these names.*

| Entity | Key fields |
|---|---|
| `User` | id, email, name, role (`candidate` · `employer` · `admin`), companyId? |
| `Company` | id, name, slug, website |
| `Job` | id, companyId, title, description, location, remote (bool), seniority (`junior` · `mid` · `senior` · `lead`), salaryMin, salaryMax, currency, tags[], postedAt, status (`draft` · `open` · `closed`), embedding (vector, for "similar jobs") |
| `Application` | id, jobId, userId, personal {name, email, portfolioUrl?}, experience [{company, role, start, end}], status (`submitted` · `reviewing` · `rejected` · `offer`), createdAt |
| `SavedJob` | userId, jobId, savedAt |
| `Tag` | id, name |

## The monorepo

Capstones that need a full stack place files here, so they line up with each other:

```text
job-board/
├─ apps/
│  ├─ web/            # Next.js app: pages, server actions, UI
│  └─ api/            # Hono API on Node
├─ packages/
│  ├─ db/             # Drizzle schema, migrations, queries (PostgreSQL)
│  ├─ validators/     # shared Zod schemas (Job, Application…)
│  ├─ ui/             # shadcn/ui components + Tailwind preset
│  └─ config/         # shared TS, Biome/Oxlint config
├─ scripts/
│  └─ scrape/         # Python: scraping + pandas analysis
└─ turbo.json
```

| Folder | Its job | Why it lives there |
|---|---|---|
| `apps/web` | everything the user sees | one deployable frontend |
| `apps/api` | the HTTP API | can scale and deploy separately from web |
| `packages/db` | schema and queries | the single source of truth for data, shared by web and api |
| `packages/validators` | Zod schemas | the same rules validate the form, the API and the DB input |
| `packages/ui` | design system | consistent UI across apps |
| `scripts/scrape` | data collection and analysis | Python tooling, kept outside the TS build |

## Slices: one capstone per topic

| Topic | Its slice of the job board |
|---|---|
| [[_TanStack Form\|TanStack Form]] | [[TanStack Form Capstone - Multi-Step Job Application]] (the apply flow) |
| [[_TypeScript\|TypeScript]] | [[TypeScript Capstone - Job Board Domain and API Client]] |
| [[_Auth Concepts\|Auth Concepts]] | [[Auth Concepts Capstone - Job Board Token API]] |
| [[_Caching\|Caching]] | [[Caching Capstone - Jobs API Cache Layer]] |
| [[_Zod\|Zod]] | [[Zod Capstone - Job Board Shared Validators]] |

*(The other topics' capstones get added here as they're written.)*

## Rules for capstones

- **Use the names above.** Don't rename entities or fields; add only what your slice needs, and say so.
- **Stay runnable alone.** Mock or stub the parts owned by other slices (e.g. a hardcoded jobs array instead of the DB) and say which slice owns the real version.
- **Data:** scraping practice uses the scraping sandbox <https://realpython.github.io/fake-jobs/>, which is built for this. Never scrape real job sites in examples.

> [!lesson-nav] Job Board
> [[Front-end Interview - One-off Azki|← Previous]] · [[index|All topics]] · [[_Node Backend|Next → Node Backend]]
