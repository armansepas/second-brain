---
type: source
status: draft
sources: []
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [System design docs, System design sources]
tags: [system-design, architecture, reliability, distributed-systems]
---

# System design docs

## Origin

- **What:** a bundle of authoritative references on system design, fetched 2026-11-29. There is no single "system design" spec, so each concept comes from the people who run it in production or proved it.
- **Raw copy:** `raw/2026-11-29 system-design-docs/` (safe to delete; the quotes below hold the key claims)

| Short name (used in footnotes) | What | Author / publisher | Date / version |
|---|---|---|---|
| **SRE book** | *Site Reliability Engineering*, ch. 4 (SLOs), 6 (Monitoring), 19–20 (Load balancing), 21 (Handling overload), 22 (Cascading failures). https://sre.google/sre-book/ | Google (Beyer, Jones, Petoff, Murphy, eds.), O'Reilly | 2016, free online edition |
| **SRE workbook** | *The Site Reliability Workbook*, ch. 2 (Implementing SLOs), ch. 12 (Non-Abstract Large System Design). https://sre.google/workbook/ | Google, O'Reilly | 2018, free online edition |
| **AWS Builders' Library** | "Timeouts, retries, and backoff with jitter"; "Making retries safe with idempotent APIs" (Malcolm Featonby); "Using load shedding to avoid overload"; "Caching challenges and strategies". https://aws.amazon.com/builders-library/ | Amazon | pages as served 2026-11-29 |
| **AWS backoff blog** | "Exponential Backoff And Jitter" | Marc Brooker, AWS Architecture Blog | 2015-03-04 |
| **AWS Well-Architected** | Reliability pillar: overview and design principles; Performance Efficiency pillar overview | Amazon | pages as served 2026-11-29 |
| **SQS docs** | Standard queues, visibility timeout, dead-letter queues | Amazon SQS Developer Guide | as served 2026-11-29 |
| **DynamoDB docs** | "Choosing between relational (SQL) and NoSQL"; partition key design | Amazon DynamoDB Developer Guide | as served 2026-11-29 |
| **Dynamo paper** | "Dynamo: Amazon's Highly Available Key-value Store", SOSP 2007 | DeCandia et al. | 2007 |
| **Kleppmann CAP post** | "Please stop calling databases CP or AP" | Martin Kleppmann | 2015-05-11 |
| **Kleppmann critique** | "A Critique of the CAP Theorem", arXiv:1509.05393v2 | Martin Kleppmann | 2015-09-18 |
| **Abadi PACELC** | "Consistency Tradeoffs in Modern Distributed Database System Design", IEEE Computer | Daniel J. Abadi | February 2012 |
| **Jepsen** | Consistency models: linearizable, serializable, read your writes. https://jepsen.io/consistency | Jepsen (Kyle Kingsbury) | as served 2026-11-29 |
| **Fowler** | "CircuitBreaker" (2014-03-06), "What do you mean by Event-Driven?" (2017-02-07), "CQRS" (2011-07-14) | Martin Fowler | as dated |
| **Outbox pattern** | "Pattern: Transactional outbox". https://microservices.io | Chris Richardson | page © 2026 |
| **Stripe docs** | "Idempotent requests" (API reference) | Stripe | as served 2026-11-29 |
| **Stripe rate limiters** | "Scaling your API with rate limiters" | Paul Tarjan, Stripe blog | 2017-03-30 |
| **PostgreSQL docs** | 26.1 (HA solutions), 26.2 (log shipping, streaming and synchronous replication), 5.13 (partitioning), 11.1 (indexes), 12.1 / 12.9 (full-text search, GIN), SELECT (`SKIP LOCKED`), INSERT (`ON CONFLICT`) | PostgreSQL Global Development Group | **PostgreSQL 19.0** docs |
| **Elasticsearch docs** | "Index basics" (shards, replicas, refresh interval) | Elastic | as served 2026-11-29 |
| **nginx docs** | "Using nginx as HTTP load balancer"; `ngx_http_upstream_module` | nginx | site serves **nginx 1.31.10** (download page) |
| **MDN** | HTTP caching guide; glossary: CDN, Idempotent; 429 status | MDN contributors (`mdn/content`, main branch) | as of 2026-11-29 |
| **RFCs** | RFC 9110 (HTTP Semantics, §9.2.2 Idempotent Methods); RFC 6585 (§4, 429 Too Many Requests) | IETF | 2022; 2012 |
| **OpenTelemetry** | "Observability primer" (`open-telemetry/opentelemetry.io`, main branch) | OpenTelemetry authors | as of 2026-11-29 |
| **Norvig latency table** | "Teach Yourself Programming in Ten Years", table of approximate timings | Peter Norvig | page as served 2026-11-29 (numbers are old, see note) |

## Summary

System design is choosing building blocks (load balancers, caches, replicas, partitions, queues, search indexes) to meet stated requirements, then proving with arithmetic that they fit on real machines (SRE workbook, NALSD).
The hard parts are trade-offs: consistency vs availability under partition and consistency vs latency the rest of the time (CAP, PACELC), and retries that help on rare failures but amplify overload.
Production references agree on the reliability toolkit: timeouts on every remote call, bounded retries with jittered backoff, idempotency keys, rate limits and load shedding, and SLOs measured with percentiles.

## Key quotes

### Requirements, estimates, SLOs
- "we begin with the problem statement, gather requirements, and iterate through designs that become increasingly sophisticated until we reach a viable solution." (SRE workbook ch. 12)
- Basic design phase asks "Is it possible?" and "Can we do better?"; the scale phase asks "Is it feasible?", "Is it resilient?" and "Can we do better?" (SRE workbook ch. 12, paraphrasing the headings)
- "we can use scientific notation to limit errors caused by arithmetic on inconsistent units." (SRE workbook ch. 12)
- "An SLI is a service level *indicator*—a carefully defined quantitative measure of some aspect of the level of service that is provided." (SRE book ch. 4)
- "An SLO is a *service level objective*: a target value or range of values for a service level that is measured by an SLI." (SRE book ch. 4)
- "an easy way to tell the difference between an SLO and an SLA is to ask 'what happens if the SLOs aren't met?'" (SRE book ch. 4)
- "it is better to allow an error budget—a rate at which the SLOs can be missed" (SRE book ch. 4)
- "We generally prefer to work with percentiles rather than the mean (arithmetic average) of a set of values." (SRE book ch. 4)
- Norvig's table: fetch from main memory 100 ns; read 1 MB sequentially from memory 250,000 ns; disk seek 8,000,000 ns; read 1 MB sequentially from disk 20,000,000 ns; send packet US to Europe and back 150 ms.

### Scaling and load balancing
- "Scale horizontally to increase aggregate workload availability: Replace one large resource with multiple small resources to reduce the impact of a single failure on the overall workload." (AWS Well-Architected, reliability design principles)
- nginx methods: "round-robin — requests to the application servers are distributed in a round-robin fashion", "least-connected — next request is assigned to the server with the least number of active connections", "ip-hash — a hash-function is used to determine what server should be selected for the next request (based on the client's IP address)." (nginx load balancing)
- "When the load balancing method is not specifically configured, it defaults to round-robin." (nginx load balancing)
- "Reverse proxy implementation in nginx includes in-band (or passive) server health checks." … "By default, max_fails is set to 1." (nginx load balancing)
- `zone`: "the shared memory zone that keeps the group's configuration and run-time state that are shared between worker processes." (nginx upstream module)
- "The simplest solution is to return multiple `A` or `AAAA` records in the DNS reply" … "DNS records need a relatively low TTL. This effectively sets a lower bound on how quickly DNS changes can be propagated to users." (SRE book ch. 19)

### Caching and CDNs
- "Cached data necessarily grows inconsistent with the source over time, so caching can only be successful if both the service and its clients compensate accordingly." (AWS caching)
- "In-memory caches are also susceptible to 'cold start' issues." (AWS caching)
- "*Side caches* … the application code directly manipulates the cache before and after calls to the data source" (AWS caching)
- "use two TTLs: a soft TTL and a hard TTL." (AWS caching)
- "cache the error response (that is, we use a 'negative cache') using a different TTL than positive cache entries" (AWS caching)
- "To remedy this issue we use request coalescing, where the servers or external cache ensure that only one pending request is out for uncached resources." (AWS caching)
- "Run load tests with caches disabled to validate this." (AWS caching)
- "A private cache is a cache tied to a specific client — typically a browser cache." … "Managed caches are explicitly deployed by service developers to offload the origin server and to deliver content efficiently. Examples include reverse proxies, CDNs, and service workers" (MDN HTTP caching)
- "A CDN (Content Delivery Network) is a group of servers spread out over many locations. These servers store duplicate copies of data so that servers can fulfill data requests based on which servers are closest to the respective end-users." (MDN glossary)

### Databases, replication, partitioning, sharding
- RDBMS scaling: "It is easiest to scale up with faster hardware." DynamoDB: "designed to scale out using distributed clusters of hardware." (DynamoDB docs, SQL vs NoSQL)
- "if the system has been instructed to maintain an index on the `id` column, it can use a more efficient method" … "indexes that are seldom or never used in queries should be removed." (PostgreSQL 11.1)
- "PostgreSQL streaming replication is asynchronous by default. If the primary server crashes then some transactions that were committed may not have been replicated to the standby server, causing data loss." (PostgreSQL 26.2.8)
- "each commit of a write transaction will wait until confirmation is received that the commit has been written to the write-ahead log on disk of both the primary and standby server." (PostgreSQL 26.2.8)
- "Partitioning refers to splitting what is logically one large table into smaller physical pieces." … "a rule of thumb is that the size of the table should exceed the physical memory of the database server." (PostgreSQL 5.13)
- "Dropping an individual partition using `DROP TABLE`, or doing `ALTER TABLE DETACH PARTITION`, is far faster than a bulk operation." (PostgreSQL 5.13)
- "Data partitioning splits tables into data sets. Each set can be modified by only one server." (PostgreSQL 26.1)
- "A partition key design that doesn't distribute I/O requests effectively can create 'hot' partitions that result in throttling" (DynamoDB partition key design)
- "The principle advantage of consistent hashing is that departure or arrival of a node only affects its immediate neighbors and other nodes remain unaffected." … "Dynamo uses the concept of 'virtual nodes'." (Dynamo paper §4.2)

### Consistency, CAP, PACELC
- Linearizability, informally: "If operation B started after operation A successfully completed, then operation B must see the the system in the same state as it was on completion of operation A, or a newer state." (Kleppmann CAP post)
- "*Consistency* in CAP actually means linearizability … it has got nothing to do with the C in ACID" (Kleppmann CAP post)
- "*Partition Tolerance* (terribly mis-named) basically means that you're communicating over an asynchronous network that may delay or drop messages." (Kleppmann CAP post)
- "the CAP theorem says nothing about latency, which people tend to care about more than availability." (Kleppmann CAP post)
- "The CAP theorem is too simplistic and too widely misunderstood to be of much use for characterizing systems." (Kleppmann CAP post: this is his opinion)
- "if there is a partition (P), how does the system trade off availability and consistency (A and C); else (E), when the system is running normally in the absence of partitions, how does the system trade off latency (L) and consistency (C)?" (Abadi PACELC)
- "Read your writes … requires that if a process performs a write *w*, and that same process performs a subsequent read *r*, then *r* must observe *w*'s effects." … "Read your writes is sticky available" (Jepsen)
- "[Linearizability] cannot be totally or sticky available; in the event of a network partition, some or all nodes will be unable to make progress." (Jepsen)

### Queues and events
- "due to the at-least-once delivery model of Amazon SQS, there's no absolute guarantee that a message won't be delivered more than once during the visibility timeout period." (SQS visibility timeout)
- "The default visibility timeout for a queue is 30 seconds" … "the visibility timeout has a maximum limit of 12 hours" (SQS visibility timeout)
- "The `maxReceiveCount` is the number of times a consumer can receive a message from a source queue before it is moved to a dead-letter queue." (SQS DLQ)
- "With `SKIP LOCKED`, any selected rows that cannot be immediately locked are skipped. … can be used to avoid lock contention with multiple consumers accessing a queue-like table." (PostgreSQL SELECT)
- "Event notification is nice because it implies a low level of coupling" … "it can be hard to see such a flow as it's not explicit in any program text." (Fowler, event-driven)
- "The core idea of event sourcing is that whenever we make a change to the state of a system, we record that state change as an event" (Fowler, event-driven)
- "Messages are guaranteed to be sent if and only if the database transaction commits" … "The Message relay might publish a message more than once. … As a result, a message consumer must be idempotent" (Outbox pattern)

### Idempotency and rate limiting
- "A request method is considered 'idempotent' if the intended effect on the server of multiple identical requests with that method is the same as the effect for a single such request." (RFC 9110 §9.2.2)
- "our preferred approach is to incorporate a unique caller-provided client request identifier into our API contract." (AWS idempotent APIs)
- "the process that combines recording the idempotent token and all mutating operations related to servicing the request must meet the properties for an atomic, consistent, isolated, and durable (ACID) operation." (AWS idempotent APIs)
- "we return a validation error indicating a parameter mismatch between idempotent requests." (AWS idempotent APIs)
- "we suggest using V4 UUIDs" … "Avoid using sensitive data (for example, email addresses or personal identifiers) as idempotency keys." … "you can remove keys from the system automatically after they're at least 24 hours old." (Stripe docs, API v1)
- "The 429 status code indicates that the user has sent too many requests in a given amount of time ('rate limiting')." … "MAY include a Retry-After header" (RFC 6585 §4)
- "We use the token bucket algorithm to do rate limiting." … "every Stripe user has a bucket, and every time they make a request we remove a token from that bucket." (Stripe rate limiters)
- "A *load shedder* makes its decisions based on the whole state of the system rather than the user who is making the request." (Stripe rate limiters)
- "catching exceptions at all levels so that any coding or operational errors would fail open" (Stripe rate limiters)

### Reliability
- "A best practice in Amazon is to set a timeout on any remote call, and generally on any call across processes even on the same box." (AWS timeouts)
- "Retries are 'selfish.'" (AWS timeouts)
- "If each layer retries independently, the load on the database will increase 243x" … "our best practice is to retry at a single point in the stack." (AWS timeouts)
- "Jitter adds some amount of randomness to the backoff to spread the retries around in time." (AWS timeouts)
- "Of the jittered approaches, 'Equal Jitter' is the loser." (AWS backoff blog)
- "A cascading failure is a failure that grows over time as a result of positive feedback." (SRE book ch. 22)
- "Always use randomized exponential backoff when scheduling retries." · "Limit retries per request." · "Consider having a server-wide retry budget." (SRE book ch. 22)
- "With deadline propagation, a deadline is set high in the stack (e.g., in the frontend). The tree of RPCs emanating from an initial request will all have the same absolute deadline." (SRE book ch. 22)
- "A request will only be retried as long as this ratio is below 10%." (SRE book ch. 21, per-client retry budget)
- "one effective approach is to return an HTTP 503 (service unavailable) to any incoming request when there are more than a given number of client requests in flight." (SRE book ch. 22)
- "Remember that the code path you never use is the code path that (often) doesn't work." (SRE book ch. 22)
- "You wrap a protected function call in a circuit breaker object, which monitors for failures. Once the failures reach a certain threshold, the circuit breaker trips" … "half open - meaning the circuit is ready to make a real call as trial" (Fowler, CircuitBreaker)
- "circuit breakers introduce modal behavior into systems that can be difficult to test" (AWS timeouts)

### Observability
- "The four golden signals of monitoring are latency, traffic, errors, and saturation." (SRE book ch. 6)
- "a slow error is even worse than a fast error!" (SRE book ch. 6)
- "If you run a web service with an average latency of 100 ms at 1,000 requests per second, 1% of requests might easily take 5 seconds." (SRE book ch. 6)
- "Your monitoring system should address two questions: what's broken, and why?" (SRE book ch. 6)
- "Observability lets you understand a system from the outside by letting you ask questions about that system without knowing its inner workings." (OpenTelemetry primer)
- "Distributed tracing lets you observe requests as they propagate through complex, distributed systems." (OpenTelemetry primer)

### Search
- `LIKE`/`ILIKE` lack linguistic support, "provide no ordering (ranking) of search results" and "tend to be slow because there is no index support" (PostgreSQL 12.1)
- "GIN indexes are the preferred text search index type. As inverted indexes, they contain an index entry for each word (lexeme), with a compressed list of matching locations." (PostgreSQL 12.9)
- "Elasticsearch divides each index into shards and distributes them across the nodes in your cluster." · `index.refresh_interval`: "How often new data becomes searchable." (Elasticsearch index basics)

## Notes created

[[_System Design|System Design]] (entry) · [[System Design Overview]] · [[System Design Requirements and Estimates]] · [[System Design Scaling and Load Balancing]] · [[System Design Caching and CDNs]] · [[System Design Databases and Sharding]] · [[System Design Consistency and CAP]] · [[System Design Queues and Events]] · [[System Design Idempotency and Rate Limiting]] · [[System Design Reliability Patterns]] · [[System Design Observability]] · [[System Design Search]] · [[System Design Interview Playbook]]

## Not captured yet

Multi-region active-active · consensus (Raft, Paxos) · distributed transactions and sagas · object storage and blob design · geo-distribution and data residency · capacity planning and autoscaling policies · chaos engineering · cost modelling
