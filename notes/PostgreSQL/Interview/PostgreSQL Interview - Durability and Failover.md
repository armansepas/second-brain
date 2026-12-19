---
type: interview
status: draft
sources: ["[[src 2026-12-15 postgresql server and operations]]", "[[src 2026-12-15 sql language and queries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [postgresql, enriched, interview]
topics: ["[[_PostgreSQL]]"]
lessons: ["[[PostgreSQL WAL and Point in Time Recovery]]", "[[PostgreSQL Physical Replication and Failover]]"]
questions: 12
---

# PostgreSQL Interview - Durability and Failover

> [!abstract] Durability and Failover
> Explain your prediction aloud, then name the assumption that would change your answer. Use the linked Job Board exercise to check it.

> [!ai] Verified on 2026-12-15
> The linked lesson SQL ran on PostgreSQL 19.0. The design questions ask you to reason about changes to those examples.

## Easy

### Q1 · easy · What makes logging write-ahead?

> [!success]- Answer
> WAL describing a change must be durable before the changed data page is persisted.
>
> **Learn it** · [[PostgreSQL WAL and Point in Time Recovery#Prove a recovery target is reachable]]

## Medium

### Q2 · medium · What does a physical standby receive? #level/mid

> [!success]- Answer
> WAL changes for the cluster. It follows the physical history of its primary.
>
> **Learn it** · [[PostgreSQL Physical Replication and Failover#Choose what commit must wait for]]

### Q3 · medium · Why does a healthy replica fail to undo a valid deletion? #level/mid

> [!success]- Answer
> Replication replays the deletion too. Recover an earlier state from a backup and archived WAL.
>
> **Learn it** · [[PostgreSQL WAL and Point in Time Recovery#Prove a recovery target is reachable]]

## Hard

### Q4 · hard · Which commit mode waits for query visibility on the required synchronous standbys? #level/senior

> [!success]- Answer
> remote_apply waits for replay. A remote flush alone establishes durability.
>
> **Learn it** · [[PostgreSQL Physical Replication and Failover#Choose what commit must wait for]]

### Q5 · hard · What can be lost with asynchronous commit on a primary crash? #level/senior

> [!success]- Answer
> Recently acknowledged transactions whose WAL was not flushed locally. The database can still recover to a consistent earlier state.
>
> **Learn it** · [[PostgreSQL WAL and Point in Time Recovery#Prove a recovery target is reachable]]

### Q6 · hard · Why can a synchronous design stall writes during maintenance? #level/senior

> [!success]- Answer
> Commits can wait for the configured number of acknowledgments when too few standbys remain.
>
> **Learn it** · [[PostgreSQL Physical Replication and Failover#Choose what commit must wait for]]

### Q7 · hard · Can a successful last archive prove yesterday is recoverable? #level/senior

> [!success]- Answer
> No. A single missing earlier segment can break the chain from the chosen base backup.
>
> **Learn it** · [[PostgreSQL WAL and Point in Time Recovery#Prove a recovery target is reachable]]

### Q8 · hard · What does a large flush-to-replay gap indicate? #level/senior

> [!success]- Answer
> The standby has durable WAL it has not applied. Reads may lag even though storage has acknowledged the records.
>
> **Learn it** · [[PostgreSQL Physical Replication and Failover#Choose what commit must wait for]]

## Expert

### Q9 · expert · Why restore into isolation before switching traffic? #level/senior

> [!success]- Answer
> Verify the target, timeline and business rows without introducing new writes or replacing the remaining good copy.
>
> **Learn it** · [[PostgreSQL WAL and Point in Time Recovery#Prove a recovery target is reachable]]

### Q10 · expert · Why fence a disconnected primary before redirecting writes? #level/senior

> [!success]- Answer
> It may still accept writes. Two independent writable histories create divergence that routing alone cannot repair.
>
> **Learn it** · [[PostgreSQL Physical Replication and Failover#Choose what commit must wait for]]

### Q11 · expert · Why might perfect WAL retention still leave a server unable to accept intended clients? #level/senior

> [!success]- Answer
> WAL does not restore manually edited authentication and configuration files. Recover and validate those separately.
>
> **Learn it** · [[PostgreSQL WAL and Point in Time Recovery#Prove a recovery target is reachable]]

### Q12 · expert · How can a disconnected consumer exhaust primary disk? #level/senior

> [!success]- Answer
> A replication slot can retain needed WAL while progress stops. Monitor retention separately from connected senders.
>
> **Learn it** · [[PostgreSQL Physical Replication and Failover#Choose what commit must wait for]]

## Related

[[_PostgreSQL Interview]]

> [!lesson-nav] PostgreSQL Interview · 9 of 11
> [[PostgreSQL Interview - Production Changes|← Previous]] · [[_PostgreSQL Interview|Interview map]] · [[PostgreSQL Interview - Replication Contracts|Next → Replication Contracts]]
