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
aliases: [which architecture to use, architecture decision guide, architecture cheatsheet]
tags: [architecture, decisions, cheatsheet]
---

# Project Architectures Choosing an Architecture

> [!abstract] In one breath
> Choose the **cheapest structure that fixes a pain you actually have**, and make it easy to move up a step later. Start with a modular monolith with feature folders; add hexagonal isolation where rules are rich; reach for FSD when the frontend grows; split into services only when teams or scaling force it.

## The story

Every note so far ended with "use it when". You're now starting the job board for real, and each style's fans say theirs is the answer.
The authors themselves mostly say "it depends". Fowler quotes Kent Beck, "any decent answer to an interesting question begins, "it depends..."", and then names what it depends **on**.[^1]

## The picture: a decision path

```mermaid
flowchart TB
  START(["New project or new pain"]) --> Q1{"Throwaway or<br/>a few hundred lines?"}
  Q1 -->|yes| NONE["No formal architecture<br/>one folder, keep it tidy"]
  Q1 -->|no| Q2{"Several teams, or one part<br/>needs its own deploy or scale?"}
  Q2 -->|no| MM["Modular monolith<br/>modules = bounded contexts"]
  Q2 -->|yes| SVC["Services along bounded contexts<br/>after the prerequisites exist"]
  MM --> Q3{"Inside a module:<br/>rich business rules?"}
  Q3 -->|yes| HEX["Hexagonal / clean module"]
  Q3 -->|"no, mostly CRUD and queries"| VS["Vertical slices or simple layers"]
  MM --> Q4{"Frontend with many pages<br/>sharing entities and features?"}
  Q4 -->|yes| FSD["Feature-Sliced Design"]
  Q4 -->|no| COLO["Route-colocated Next.js"]
```
*Each branch is one of the notes in this topic. The questions come from the sources; the exact thresholds are judgement.*[^2]

> [!ai] Added context, not from a source
> This decision path is my synthesis of the sources' "use when" advice. Treat the branches as a starting point for a conversation, not a rule.

## How it works

### 1. Start small on purpose
- Shopify: "no architecture is often the best architecture in the early days of a system."[^3]
- Fowler: "The majority of software systems should be built as a single monolithic application. Do pay attention to good modularity within that monolith".[^4]
- FSD: "If the current architecture works, maybe it's not worth changing."[^5]

### 2. Let the pain pick the next step

| Pain you feel | Step that fixes it | Note |
|---|---|---|
| can't test a rule without a DB or server | ports and adapters around that rule | [[Project Architectures Hexagonal Ports and Adapters]] |
| one feature change touches five folders | feature folders / vertical slices | [[Project Architectures Feature Folders and Vertical Slices]] |
| modules call each other's internals | public APIs + lint rules | [[Project Architectures Dependency Direction and Boundaries]] |
| the same word means different things to teams | bounded contexts | [[Project Architectures Domain-Driven Design Basics]] |
| frontend `components/` is a junk drawer | FSD layers and slices | [[Project Architectures Feature-Sliced Design]] |
| one deploy blocks every team | split a service along a context | [[Project Architectures Monolith vs Microservices vs Serverless]] |
| shared code drifts between repos | monorepo with internal packages | [[Project Architectures Monorepo vs Polyrepo]] |

> [!ai] Added context, not from a source
> The pain → step pairing is mine; each step's description and limits are cited in its own note.

### 3. Mix styles at different levels
These aren't rivals. Fowler: split a big app "into domain oriented modules which are internally layered".[^6] Bogard lets each slice "decide for itself how to best fulfill the request".[^7]
The job board does exactly that: modular monolith → hexagonal `hiring`, sliced `search-jobs` → FSD web app → one monorepo.

### 4. Keep the next step cheap
- Boundaries you **enforce** (dependency-cruiser, Steiger, package `exports`) are the ones that survive.
- Fowler on splitting later: a gradual route to microservices worked only where there was "a relatively good modular design to start with".[^8]

## The job board's decisions

| Decision | Choice | Alternative and why it lost |
|---|---|---|
| deployables | `apps/web` + `apps/api` + `scripts/scrape` | microservices per entity: premium with 1–2 devs, boundaries unproven |
| API structure | modular monolith (`modules/jobs`, `modules/hiring`) | top-level `routes/ services/ data/`: doesn't scream "job board", tangles at size |
| hiring internals | hexagonal (ports, in-memory + Postgres adapters) | plain service: apply rules need fast tests and a swappable DB |
| search | vertical slice, SQL in the slice | repository + use case: ceremony for a single query |
| web | FSD v2.1, pages first | route-colocated: fine for now, but candidate and employer pages share `job` |
| repo | pnpm + Turborepo monorepo | polyrepo: the shared Zod schemas would need publishing |

> [!ai] Added context, not from a source
> These are recommendations for the [[_Job Board|Job Board]] capstones, made by me from the cited trade-offs. Revisit them when a capstone proves one wrong.

## Gotchas

> [!warning] Choosing by résumé
> Fowler warns of teams "too eager to embrace microservices, not realizing that microservices introduce complexity on their own account."[^1] The same applies to adopting clean architecture for a CRUD app.

> [!warning] Copying a big company's structure
> Conway's Law: structure follows communication. A two-person team building six services is fighting its own org chart.[^9]

> [!ai] Verified (2026-11-29)
> Each choice in the decision record is implemented in the tested scratch projects behind [[Project Architectures Folder Structures for Next.js and Hono]], except the deployables split, which was not deployed. Quotes were checked against the fetched articles.

## Check yourself

> [!question]- Your API has rich apply rules and a dozen trivial list endpoints. One style for all?
> No. Hexagonal for hiring, vertical slices (or simple layers) for the lists. Styles can differ per module.

> [!question]- When is the right time to split out a service?
> When a concrete force demands it (team ownership, independent deploy, very different scaling) and the prerequisites exist: rapid provisioning, monitoring, rapid deployment.

## Related

[[_Project Architectures|Project Architectures]] · [[Project Architectures Overview]] · [[_System Design|System Design]] · [[_Job Board|Job Board]]

[^1]: [[src 2026-11-29 project-architectures docs]]: Fowler, "Microservice Premium".
[^2]: [[src 2026-11-29 project-architectures docs]]: built from the "use when" advice in sources 4–7, 17–19.
[^3]: [[src 2026-11-29 project-architectures docs]]: Shopify, "Deconstructing the Monolith", conclusion.
[^4]: [[src 2026-11-29 project-architectures docs]]: Fowler, "Microservice Premium".
[^5]: [[src 2026-11-29 project-architectures docs]]: FSD, "Overview → Is it right for me?".
[^6]: [[src 2026-11-29 project-architectures docs]]: Fowler, "Presentation Domain Data Layering".
[^7]: [[src 2026-11-29 project-architectures docs]]: Bogard, "Vertical Slice Architecture".
[^8]: [[src 2026-11-29 project-architectures docs]]: Fowler, "Monolith First", footnote 1.
[^9]: [[src 2026-11-29 project-architectures docs]]: Fowler, "Conway's Law".

> [!lesson-nav] Project Architectures · 12 of 12
> [[Project Architectures Folder Structures for Next.js and Hono|← Previous]] · [[_Project Architectures|Topic map]] · [[_System Design|Next → System Design]]
