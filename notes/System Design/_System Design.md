---
type: map
status: draft
sources: ["[[src 2026-11-29 system-design docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [System Design, System design map]
tags: [system-design, architecture, distributed-systems]
---

# System Design

> [!abstract] What this topic is
> System design is choosing the building blocks of a backend (load balancers, caches, replicas, partitions, queues, search indexes) and the reliability rules around them, then proving with numbers that they meet the requirements.
> By the end you can take a vague prompt, turn it into SLOs and estimates, grow a design from one box to a resilient system, and explain every trade-off.

## The running example

**The [[_Job Board|Job Board]] grows from one VM to national scale.** Candidates search and apply, employers post jobs.
Our assumed numbers: 1M daily active candidates, ~1,000 peak read QPS, under 1 write per second, ~1 GB of open jobs and ~180 GB of applications a year.
Each note adds one box or one rule to that system and says what it costs.

## The journey

```mermaid
flowchart LR
  subgraph frame["Frame the problem"]
    A["System Design Overview"] --> B["System Design Requirements and Estimates"]
  end
  subgraph blocks["Building blocks"]
    C["System Design Scaling and Load Balancing"] --> D["System Design Caching and CDNs"] --> E["System Design Databases and Sharding"] --> F["System Design Consistency and CAP"]
  end
  subgraph async["Async and safety"]
    G["System Design Queues and Events"] --> H["System Design Idempotency and Rate Limiting"]
  end
  subgraph prod["Production"]
    I["System Design Reliability Patterns"] --> J["System Design Observability"] --> K["System Design Search"]
  end
  L["System Design Interview Playbook"]
  B --> C
  F --> G
  H --> I
  K --> L
  class A,B,C,D,E,F,G,H,I,J,K,L internal-link
```
*Click a box to open that note. Read left to right; the playbook at the end puts it all together.*

## Reading order

| # | Note | You'll learn | The job board gets… |
|---|---|---|---|
| 1 | [[System Design Overview]] | what system design is, the NALSD loop, the building blocks | the target architecture |
| 2 | [[System Design Requirements and Estimates]] | functional vs non-functional, SLI/SLO/SLA, envelope math | SLOs and its numbers |
| 3 | [[System Design Scaling and Load Balancing]] | vertical vs horizontal, stateless servers, LB methods, health checks | nginx in front of several API servers |
| 4 | [[System Design Caching and CDNs]] | cache layers, CDN, cache-aside, TTLs, thundering herd | cached job pages and a CDN |
| 5 | [[System Design Databases and Sharding]] | SQL vs NoSQL, indexes, replication, partitioning, sharding, consistent hashing | indexes, replicas, monthly partitions |
| 6 | [[System Design Consistency and CAP]] | consistency models, CAP precisely, PACELC | read-your-writes for employers |
| 7 | [[System Design Queues and Events]] | queues, at-least-once, DLQ, SKIP LOCKED, outbox, event patterns | async emails via an outbox |
| 8 | [[System Design Idempotency and Rate Limiting]] | idempotency keys, token bucket, 429, load shedders | no duplicate applications, no scraper floods |
| 9 | [[System Design Reliability Patterns]] | timeouts, retries, jitter, circuit breakers, load shedding | survives a slow CV parser |
| 10 | [[System Design Observability]] | golden signals, percentiles, SLO alerts, traces | dashboards and alerts that tell the truth |
| 11 | [[System Design Search]] | inverted indexes, Postgres FTS, when to use a search engine | real keyword search |
| 12 | [[System Design Interview Playbook]] | running a design interview end to end | the whole design, told in 45 minutes |

## Practice

| Kind | Note | Trains |
|---|---|---|
| Scenario | [[System Design Scenario - Daily Job Alert Emails]] | designing a daily job-alert digest for ~250k saved searches: envelope math, exactly-once sending with idempotency keys, rate-limited batching under the email provider quota |

## Related topics

- [[_Caching|Caching]]: HTTP caching headers and Redis in depth
- [[_PostgreSQL|PostgreSQL]] · [[_SQL|SQL]] · [[_Drizzle ORM|Drizzle ORM]]: the database the job board runs on
- [[_Node Backend|Node Backend]] · [[_Hono|Hono]]: where the API, middleware and workers live
- [[_OpenTelemetry|OpenTelemetry]] · [[_Sentry|Sentry]]: tracing and error monitoring
- [[_Networking|Networking]] · [[_Web Platform|Web Platform]]: DNS, TCP, HTTP underneath
- [[_Auth Concepts|Auth Concepts]]: sessions without server state
- [[_Project Architectures|Project Architectures]]: how code is organized inside each box
- Tools without a topic yet: nginx, Redis outside caching, SQS/Kafka/RabbitMQ, Prometheus/Grafana (*no topic yet*)
- [[_Elasticsearch|Elasticsearch]] now has its own topic, built on [[System Design Search]]

## Not covered yet

Consensus (Raft, Paxos) and leader election · distributed transactions and sagas · multi-region active-active and geo-routing · object storage and file uploads at scale · autoscaling policies and capacity planning · chaos engineering · cost modelling · real-time push (WebSockets, SSE) · batch and stream processing (MapReduce, Kafka Streams)

Source: [[src 2026-11-29 system-design docs]]

> [!lesson-nav] System Design
> [[Project Architectures Choosing an Architecture|← Previous]] · [[index|All topics]] · [[System Design Overview|Next → Overview]]
