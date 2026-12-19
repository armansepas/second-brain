---
type: concept
status: draft
sources: ["[[src 2026-11-29 system-design docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2028-11-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [What is system design, Large system design]
tags: [system-design, architecture]
---

# System Design Overview

> [!abstract] In one breath
> System design is picking the boxes (servers, load balancers, caches, databases, queues) and the arrows between them so a product meets its requirements, **and proving with numbers that it fits on real machines**. Every box solves one problem and adds a new one, so the skill is choosing trade-offs on purpose.

## The story

The [[_Job Board|Job Board]] started as one Node server and one PostgreSQL database on a single VM. It worked for a year.
Now imagine a national newspaper links it. Searches crawl, the VM's CPU is pinned, and when the VM reboots for a kernel patch, the whole site goes down. (A teaching scenario, not real incident data.)

Nothing in the code was wrong. The **shape** was wrong: one machine is one point of failure and one ceiling.
This topic grows that shape, one box at a time, and each note answers "what hurts now, and what fixes it?"

## The picture

```mermaid
flowchart LR
  U["Candidates & employers"] --> CDN["CDN<br/>static files, job pages"]
  CDN --> LB["Load balancer"]
  LB --> A1["API server 1"]
  LB --> A2["API server 2"]
  A1 & A2 --> C["Cache"]
  A1 & A2 --> P[("Postgres primary")]
  P -. "replication" .-> R[("Read replica")]
  A1 & A2 --> Q["Queue"]
  Q --> W["Workers<br/>emails, search indexing"]
  W --> S["Search index"]
  A1 & A2 --> S
```
*Where the job board ends up. Every box past "API server + Postgres" exists because a requirement or a failure forced it.*[^1]

## How it works

### 1. Requirements come first
You can't judge a design without a target. **Functional requirements** say what it does ("candidates can search jobs"); **non-functional requirements** say how well ("search answers in under 300 ms for 99 % of requests").
See [[System Design Requirements and Estimates]].

### 2. Iterate: possible → better → feasible → resilient
Google's SRE teams call their method **Non-Abstract Large System Design (NALSD)**: start from the problem, gather requirements, and iterate through designs that get more sophisticated until one is viable.[^2]

| Phase | Question | For the job board |
|---|---|---|
| Basic design | Is it possible? | One server + one DB answers every request correctly |
| | Can we do better? | Index the search columns instead of scanning |
| Scale up | Is it feasible? | Do the numbers fit in RAM, disk, network, budget? |
| | Is it resilient? | What happens when one server, the DB, or a whole zone dies? |
| | Can we do better? | Cheaper, faster, simpler for the same SLOs |

*"Non-abstract" means every box gets concrete numbers: machines, RAM, QPS. Whiteboard boxes alone don't count.*[^2]

### 3. The building blocks, and the pain each one solves

| Pain | Building block | Note |
|---|---|---|
| One machine is too small, or a single point of failure | more servers behind a load balancer | [[System Design Scaling and Load Balancing]] |
| The same data is read thousands of times | caches and a CDN | [[System Design Caching and CDNs]] |
| One database can't hold or serve it all | indexes, replicas, partitions, shards | [[System Design Databases and Sharding]] |
| Copies disagree | consistency models, CAP, PACELC | [[System Design Consistency and CAP]] |
| Slow work blocks the user's request | queues, workers, events | [[System Design Queues and Events]] |
| Retries create duplicates; one client floods you | idempotency keys, rate limits | [[System Design Idempotency and Rate Limiting]] |
| One slow dependency takes everything down | timeouts, retries, circuit breakers, load shedding | [[System Design Reliability Patterns]] |
| You can't tell what is broken | golden signals, SLOs, traces | [[System Design Observability]] |
| `LIKE '%go%'` is slow and dumb | an inverted index | [[System Design Search]] |

### 4. Trade-offs, never free wins
Each block adds a cost: a cache can serve stale data, a replica can lag, a queue delivers messages more than once, a retry adds load.
The AWS caching article puts it bluntly: cached data "necessarily grows inconsistent with the source over time".[^3]

> [!ai] Added context, not from a source
> A useful habit: for every box you add, say out loud **what it fixes, what it costs, and what you'd measure** to know it's working. That one sentence is most of a good design review or interview answer.

## Use it when / skip it when

| Design up front when | Skip the big design when |
|---|---|
| traffic or data will outgrow one machine, or downtime costs money | it's a prototype, or one box handles 10× today's load |
| several teams or services must agree on contracts | you're guessing at numbers you could measure next week |

> [!ai] Added context, not from a source
> Most products never need sharding or multi-region. Start simple, measure, and add a box when a number says so. The estimates note shows that a 1-million-DAU job board fits a surprisingly small setup.

## Check yourself

> [!question]- Why isn't "use microservices and Kafka" a design?
> It names tools without requirements or numbers. A design starts from what must be true (requirements, SLOs), then shows with estimates why each box is needed.

> [!question]- What does "non-abstract" add to a whiteboard sketch?
> Concrete resource numbers (QPS, bytes, machines, RAM) and failure analysis, so you know the design actually runs.

> [!question]- Name the cost of adding a cache.
> Staleness (copies drift from the source) plus a new failure mode when the cache is cold or down.

> [!ai] Verified (2026-11-29)
> No code in this note. The diagram passes the vault's Mermaid check. The NALSD phase table matches the SRE workbook's headings word for word ("Is it possible?", "Can we do better?", "Is it feasible?", "Is it resilient?").

## Related

[[_System Design|System Design]] · [[System Design Requirements and Estimates]] · [[System Design Interview Playbook]] · [[_Job Board|Job Board]] · [[_Project Architectures|Project Architectures]]

[^1]: [[src 2026-11-29 system-design docs]]: synthesis of the building blocks covered in this topic; each box is cited in its own note
[^2]: [[src 2026-11-29 system-design docs]]: SRE workbook ch. 12 (What Is NALSD?, Design Process, Why "Non-Abstract"?)
[^3]: [[src 2026-11-29 system-design docs]]: AWS Builders' Library, "Caching challenges and strategies"

> [!lesson-nav] System Design · 1 of 13
> [[_System Design|← Previous]] · [[_System Design|Topic map]] · [[System Design Requirements and Estimates|Next → Requirements and Estimates]]
