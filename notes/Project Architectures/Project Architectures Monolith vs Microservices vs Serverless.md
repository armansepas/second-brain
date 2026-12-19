---
type: concept
status: draft
sources: ["[[src 2026-11-29 project-architectures docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [monolith, modular monolith, microservices, serverless, FaaS, BaaS, monolith first, microservice premium]
tags: [architecture, deployment, microservices, serverless]
---

# Project Architectures Monolith vs Microservices vs Serverless

> [!abstract] In one breath
> This is about **how many things you deploy**. A *monolith* is one deployable app; a *modular monolith* is one app with enforced internal boundaries; *microservices* are many independently deployed services, each owning its data; *serverless* hands the servers to a vendor (functions and managed backends). Fowler's advice: start with a monolith and pay the microservice premium only when complexity forces you.

## The story

The job board has two developers and no users yet. A blog post says "Netflix uses microservices", so the plan is six services: jobs, hiring, companies, users, search, analytics.
Before anyone applies to a job, you'll need six pipelines, service-to-service auth, distributed tracing and a way to keep "job closed" consistent across three databases.

## The picture: an evolution, not a menu

```mermaid
flowchart TB
  M["Monolith<br/>one app, no boundaries"] -->|"draw module boundaries"| MM["Modular monolith<br/>one app, enforced modules"]
  MM -->|"peel off a module that<br/>needs its own deploy or scale"| MS["Some services<br/>+ a monolith core"]
  MS -->|"only if the org needs it"| MX["Microservices"]
  MM -.->|"or offload pieces"| SL["Serverless functions<br/>+ managed services"]
```
*Shopify calls monolith, modular monolith and service-oriented architecture "an evolutionary scale"; Fowler describes "peel off microservices at the edges".*[^1][^2]

## How it works

### 1. Monolith
Fowler and Lewis: "a monolithic application built as a single unit". The pain: "Change cycles are tied together - a change made to a small part of the application, requires the entire monolith to be rebuilt and deployed."[^3]
The upside (Shopify): you "call into different components directly, rather than needing to communicate over web service API's", with no API versioning.[^1]

### 2. Modular monolith
"A modular monolith is a system where all of the code powers a single application and there are strictly enforced boundaries between different domains."[^1]
Shopify moved from Rails' "models, views, controllers" folders to "real-world concepts (like orders, shipping, inventory, and billing)". Each component got a public API and "exclusive ownership of its associated data".[^1]

**In the job board** (`apps/api/src/`)
```text
modules/
├─ jobs/        # catalog: Job, SalaryRange, job tables
├─ hiring/      # Application, apply-to-job, applications table
└─ companies/   # Company, employer membership
composition-root.ts   # the only file that imports every module's index.ts
main.ts               # one process, one deploy
```
The boundary rules from [[Project Architectures Dependency Direction and Boundaries]] are what make it *modular*.

### 3. Microservices
"an approach to developing a single application as a suite of small services, each running in its own process and communicating with lightweight mechanisms … built around business capabilities and independently deployable".[^3]
They also decentralize data: "Microservices prefer letting each service manage its own database".[^3]

| Benefit (Fowler) | Cost (Fowler) |
|---|---|
| strong module boundaries | distribution: "remote calls are slow and are always at risk of failure" |
| independent deployment | eventual consistency |
| technology diversity | operational complexity |

[^4]

### 4. The microservice premium and its prerequisites
"don't even consider microservices unless you have a system that's too complex to manage as a monolith."[^5] Complexity can come from "large teams, multi-tenancy … scaling. But the biggest factor is that of sheer size".[^5]
Before the first service you need: "**Rapid provisioning**", "**Basic Monitoring**" and "**Rapid application deployment**", plus a DevOps culture.[^6]

### 5. Monolith first
"Almost all the successful microservice stories have started with a monolith that got too big and was broken up".[^2]
The reason is boundaries: services "only work well if you come up with good, stable boundaries", and "Any refactoring of functionality between services is much harder than it is in a monolith".[^2]

> [!quote] Not unanimous
> Fowler: "While the bulk of my contacts lean toward the monolith-first approach, it is by no means unanimous." The counter-argument: it takes "a lot, perhaps too much, discipline to build a monolith in a sufficiently modular way".[^2]

### 6. Serverless
"application designs that incorporate third-party "Backend as a Service" (BaaS) services, and/or that include custom code run in managed, ephemeral containers on a "Functions as a Service" (FaaS) platform."[^7]
*BaaS* is a vendor service your app calls directly (auth, database); *FaaS* runs your function on demand. The trade: less ops "at a cost of increased reliance on vendor dependencies".[^7]

Inherent drawbacks named by Roberts: vendor control, multitenancy problems, vendor lock-in, security surface, and no in-server state ("You should not assume that state from one invocation of a function will be available to another").[^7]

> [!warning] Dated source (article updated 2018-05)
> Roberts' list of *implementation* drawbacks (cold starts, limits, tooling) describes 2018 platforms, and he expected them to shrink. Check the current docs of your platform. The *inherent* drawbacks above still apply by definition.

> [!ai] Added context, not from a source
> Serverless is a hosting model, not a code structure. A Hono app with hexagonal modules can run on a FaaS platform unchanged, because Hono targets several runtimes. Pick code architecture and deployment model separately.

## Choosing for the job board

> [!ai] My recommendation for the job board, built from the trade-offs above

| Situation | Pick | Why |
|---|---|---|
| 1–8 devs, product still changing | **modular monolith** (`apps/api` + `apps/web`) | cheap refactoring while boundaries are still being found |
| the scraper (Python, batch) | separate process (`scripts/scrape`) | different language and schedule; already its own unit in the spec |
| search traffic 100× the rest | peel off a search service | independent scaling is the concrete reason |
| several teams, each owning a context | microservices along bounded contexts | Conway's Law: teams and services line up |

## Gotchas

> [!ai] Gotcha: the distributed monolith (added context, not from a source)
> Services that share one database, or must deploy together, pay every microservice cost and get none of the benefits.

> [!warning] Splitting a tangled monolith
> "You cannot assume that you can take an arbitrary system and break it into microservices. Most systems acquire too many dependencies between their modules".[^2] Make it modular first.

> [!ai] Verified (2026-11-29, Hono 4.13.23, TypeScript 7.0.2, Node 24.22.3)
> The `modules/` tree is the real layout of the tested scratch API: one process, two modules wired in `composition-root.ts`, 9 passing tests and 0 dependency-cruiser violations. Quotes were checked against the fetched articles. No microservice or serverless deployment was built.

## Check yourself

> [!question]- What makes a monolith "modular", concretely?
> Modules with public APIs, exclusive ownership of their data, and enforced import rules (a tool fails the build on a violation).

> [!question]- Name Fowler's three microservice prerequisites.
> Rapid provisioning, basic monitoring, rapid application deployment (with a DevOps culture).

> [!question]- Why does "monolith first" help you get microservices right later?
> You discover the real bounded contexts while moving code is still cheap; refactoring across service boundaries is much harder.

## Related

[[Project Architectures Domain-Driven Design Basics]] · [[Project Architectures Dependency Direction and Boundaries]] · [[Project Architectures Monorepo vs Polyrepo]] · [[_System Design|System Design]] · [[_OpenTelemetry|OpenTelemetry]] · [[_Hono|Hono]]

[^1]: [[src 2026-11-29 project-architectures docs]]: Shopify, "Deconstructing the Monolith".
[^2]: [[src 2026-11-29 project-architectures docs]]: Fowler, "Monolith First" (including footnote 1).
[^3]: [[src 2026-11-29 project-architectures docs]]: Lewis & Fowler, "Microservices".
[^4]: [[src 2026-11-29 project-architectures docs]]: Fowler, "Microservice Trade-Offs".
[^5]: [[src 2026-11-29 project-architectures docs]]: Fowler, "Microservice Premium".
[^6]: [[src 2026-11-29 project-architectures docs]]: Fowler, "Microservice Prerequisites".
[^7]: [[src 2026-11-29 project-architectures docs]]: Roberts, "Serverless Architectures" (definition, Drawbacks, Conclusion).

> [!lesson-nav] Project Architectures · 9 of 12
> [[Project Architectures Feature-Sliced Design|← Previous]] · [[_Project Architectures|Topic map]] · [[Project Architectures Monorepo vs Polyrepo|Next → Monorepo vs Polyrepo]]
