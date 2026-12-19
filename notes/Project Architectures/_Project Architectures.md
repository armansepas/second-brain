---
type: map
status: draft
sources: ["[[src 2026-11-29 project-architectures docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Project Architectures, Project Architectures map, software architecture]
tags: [architecture, map]
---

# Project Architectures

> [!abstract] What this topic is
> How to structure a project: layered, hexagonal and clean architecture, feature folders, vertical slices and Feature-Sliced Design, DDD's boundaries, and the deployment and repo shapes around them (monolith to microservices, monorepo to polyrepo), from the original authors' writing.
> By the end you can lay out the job board's web app and API on day one, say why each folder exists, and enforce the boundaries with a linter.

## The running example

**The [[_Job Board|Job Board]]**, mostly two use cases: *apply to a job* (rule: the job must be `open`, one application per user) and *browse and search jobs*.
Each note reshapes the same code in one style. The tested result is the `apps/web` and `apps/api` layout in [[Project Architectures Folder Structures for Next.js and Hono]].

## The journey

```mermaid
flowchart LR
  subgraph why["Why"]
    A["Project Architectures Overview"] --> B["Project Architectures Dependency Direction and Boundaries"]
  end
  subgraph inside["Inside one app"]
    C["Project Architectures Layered Architecture"] --> D["Project Architectures Hexagonal Ports and Adapters"] --> E["Project Architectures Clean Architecture"]
    E --> F["Project Architectures Domain-Driven Design Basics"]
    F --> G["Project Architectures Feature Folders and Vertical Slices"] --> H["Project Architectures Feature-Sliced Design"]
  end
  subgraph around["Around the app"]
    I["Project Architectures Monolith vs Microservices vs Serverless"] --> J["Project Architectures Monorepo vs Polyrepo"]
  end
  subgraph apply["Put it together"]
    K["Project Architectures Folder Structures for Next.js and Hono"] --> L["Project Architectures Choosing an Architecture"]
  end
  B --> C
  H --> I
  J --> K
  class A,B,C,D,E,F,G,H,I,J,K,L internal-link
```
*Click any box to open that note. Read left to right; the last note is the decision guide to keep open.*

## Reading order

| # | Note | You'll learn | Job board gets… |
|---|---|---|---|
| 1 | [[Project Architectures Overview]] | the four independent questions, the styles in one table | the two use cases |
| 2 | [[Project Architectures Dependency Direction and Boundaries]] | the dependency rule, public APIs, composition root, lint rules | `.dependency-cruiser.cjs` |
| 3 | [[Project Architectures Layered Architecture]] | presentation, domain, data; when layers stop scaling | `routes → services → data` |
| 4 | [[Project Architectures Hexagonal Ports and Adapters]] | ports, driving and driven adapters, in-memory adapters | the `hiring` module, contract tests |
| 5 | [[Project Architectures Clean Architecture]] | the four circles, what crosses a boundary | entities vs use cases, row mapping |
| 6 | [[Project Architectures Domain-Driven Design Basics]] | bounded contexts, entities, value objects, aggregates | `JobForHiring`, `SalaryRange` |
| 7 | [[Project Architectures Feature Folders and Vertical Slices]] | screaming architecture, slices, Hono `app.route()` | `search-jobs`, `close-job` |
| 8 | [[Project Architectures Feature-Sliced Design]] | layers, slices, segments, the import rule, Steiger | the web app's `src/` |
| 9 | [[Project Architectures Monolith vs Microservices vs Serverless]] | modular monolith, the microservice premium, serverless trade-offs | the deployables |
| 10 | [[Project Architectures Monorepo vs Polyrepo]] | workspaces, internal packages, `exports` | `packages/validators` |
| 11 | [[Project Architectures Folder Structures for Next.js and Hono]] | full, tested trees for both apps | day-one layout |
| 12 | [[Project Architectures Choosing an Architecture]] | pain → step, mixing styles | the decision record |

## Practice

*Coming next.* Scenarios and a capstone get added here.

| Kind | Note | Trains |
|---|---|---|

## Reference

- [[Project Architectures Choosing an Architecture]]: the decision path and the job board's decision record
- [[src 2026-11-29 project-architectures docs]]: every author, date and key quote

## Related topics

[[_System Design|System Design]] · [[_Next.js|Next.js]] · [[_Hono|Hono]] · [[_Turborepo|Turborepo]] · [[_React|React]] · [[_Node Backend|Node Backend]] · [[_Code Quality|Code Quality]] · [[_PostgreSQL|PostgreSQL]] · [[_Zod|Zod]] · [[_TypeScript|TypeScript]] · [[_Job Board|Job Board]]
Tools with no topic yet: *dependency-cruiser*, *Steiger* (the FSD linter), *node-postgres (`pg`)*.

## Not covered yet

- CQRS and event sourcing (only touched by vertical slices)
- Onion architecture (Palermo) and DCI/BCE, which Martin's article lists
- DDD strategic patterns: context maps, anti-corruption layer, shared kernel; tactical: domain events, repositories in depth
- Microservice communication (sync vs async, sagas) and data consistency
- Micro-frontends
- C4 model and architecture decision records (ADRs)
- Nx, and FSD's widgets and `@x` cross-imports in a real codebase

Source: [[src 2026-11-29 project-architectures docs]]

> [!lesson-nav] Project Architectures
> [[LangGraph Interview - Parallel Agent Workflows|← Previous]] · [[index|All topics]] · [[Project Architectures Overview|Next → Overview]]
