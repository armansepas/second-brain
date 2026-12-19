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
aliases: [software architecture styles, project architecture]
tags: [architecture, overview]
---

# Project Architectures Overview

> [!abstract] In one breath
> A project architecture is a set of rules about **where code lives and which code may depend on which**. The styles in this topic each draw those lines differently: by technical layer, by inside versus outside, by business feature, or by deployable unit.

## The story

You're building **the job board** ([[_Job Board|Job Board]]): candidates browse jobs and apply, employers post jobs.
Week one, everything fits in `routes.ts`. By month three, the "apply" handler checks the job status, writes SQL, sends an email and formats JSON, all in one function.
A test for "you can't apply to a closed job" now needs a running database and an HTTP server. Changing the email provider means touching the apply handler. That pain is what architecture is for.

## The picture: four questions, four families

```mermaid
flowchart TB
  Q1{"How do I split<br/>code inside one app?"}
  Q1 --> L["By technical layer<br/>Layered"]
  Q1 --> H["By inside vs outside<br/>Hexagonal · Clean"]
  Q1 --> F["By business feature<br/>Feature folders · Vertical slices · FSD"]
  Q2{"What are the<br/>business boundaries?"} --> D["Domain-Driven Design<br/>bounded contexts, entities, values"]
  Q3{"How many things<br/>do I deploy?"} --> M["Monolith · Modular monolith<br/>Microservices · Serverless"]
  Q4{"How many<br/>repositories?"} --> R["Monorepo · Polyrepo"]
```
*The four questions are independent: a modular monolith in a monorepo can use hexagonal modules inside and FSD in its frontend.*[^1]

## How it works

### 1. Every style is a rule about dependencies
Cockburn, Martin and Fowler all start from the same pain: business logic leaks into UI and database code, so nothing can be tested or changed alone.[^2]
The styles differ in **which arrows are allowed**. See [[Project Architectures Dependency Direction and Boundaries]].

### 2. The styles in one table

| Style | Splits code by | The rule | Named by |
|---|---|---|---|
| [[Project Architectures Layered Architecture\|Layered]] | technical role (UI, domain, data) | depend downward only | common practice; Fowler describes it |
| [[Project Architectures Hexagonal Ports and Adapters\|Hexagonal]] | inside (app) vs outside (UI, DB, tests) | inside never mentions outside | Alistair Cockburn, 2005 |
| [[Project Architectures Clean Architecture\|Clean]] | concentric circles of policy vs detail | source dependencies point inward | Robert C. Martin, 2012 |
| [[Project Architectures Feature Folders and Vertical Slices\|Vertical slices]] | one request or feature, top to bottom | low coupling between slices | Jimmy Bogard, 2018 |
| [[Project Architectures Feature-Sliced Design\|Feature-Sliced Design]] | frontend layers × business slices | import only from layers below | FSD core team (v2.1) |
| [[Project Architectures Domain-Driven Design Basics\|DDD]] | bounded contexts, one model each | one language per context | Eric Evans, 2003 |

[^3]

### 3. Deployment and repo shape are separate choices
"One app or many services?" and "one repo or many?" don't decide how code inside an app is split.
They get their own notes: [[Project Architectures Monolith vs Microservices vs Serverless]] and [[Project Architectures Monorepo vs Polyrepo]].

### 4. The running example
Every note reshapes the same two job-board use cases:

| Use case | Who | Rule that must hold |
|---|---|---|
| **Apply to a job** | candidate | the job must be `open`; one application per user per job |
| **Browse and search jobs** | candidate | only `open` jobs, filterable by `remote` |

The names (`Job`, `Application`, `status`, `salaryMin`…) come from the [[_Job Board|Job Board]] spec.

> [!ai] Added context, not from a source
> "Architecture" here means *code organization* inside and across apps. Infrastructure topics (load balancers, queues, scaling) belong to [[_System Design|System Design]].

## Use it when / skip it when

> [!ai] My synthesis from the sources in this note, not a quote
> Quoted cells carry their own footnote; the rest is judgement.

| Reach for an explicit architecture when | Skip it when |
|---|---|
| more than one person or one month of work | a script or a one-off prototype |
| business rules you need to test alone | the app is a thin CRUD wrapper over the DB |
| you expect the UI, DB or a vendor to change | you'll throw it away (Fowler's *sacrificial architecture*) |

> [!quote] Shopify, after a decade on one Rails codebase
> "In conclusion, no architecture is often the best architecture in the early days of a system."[^4]

> [!ai] Verified (2026-11-29)
> No code in this note. Every quote and author date was checked against the fetched articles in the source note. The running-example names match the [[_Job Board|Job Board]] spec.

## Check yourself

> [!question]- Name the four independent architecture questions.
> How to split code inside an app; where the business boundaries are; how many deployable units; how many repositories.

> [!question]- What do layered, hexagonal and clean architecture have in common?
> They separate business rules from UI and data access, and each one is a rule about which direction source dependencies may point.

## Related

[[_Project Architectures|Project Architectures]] · [[Project Architectures Dependency Direction and Boundaries]] · [[Project Architectures Choosing an Architecture]] · [[_Job Board|Job Board]] · [[_System Design|System Design]]

[^1]: [[src 2026-11-29 project-architectures docs]]: synthesis of sources 1–23; the grouping into four questions is mine.
[^2]: [[src 2026-11-29 project-architectures docs]]: Cockburn "Motivation"; Martin "The Clean Architecture"; Fowler "Presentation Domain Data Layering".
[^3]: [[src 2026-11-29 project-architectures docs]]: authors and dates from sources 1, 2, 4, 11, 17, 19.
[^4]: [[src 2026-11-29 project-architectures docs]]: Shopify, "Deconstructing the Monolith", conclusion.

> [!lesson-nav] Project Architectures · 1 of 12
> [[_Project Architectures|← Previous]] · [[_Project Architectures|Topic map]] · [[Project Architectures Dependency Direction and Boundaries|Next → Dependency Direction and Boundaries]]
