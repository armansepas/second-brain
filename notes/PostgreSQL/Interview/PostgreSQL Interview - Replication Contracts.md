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
lessons: ["[[PostgreSQL Standby Reads and WAIT]]", "[[PostgreSQL Logical Replication and Cutovers]]"]
questions: 12
---

# PostgreSQL Interview - Replication Contracts

> [!abstract] Replication Contracts
> Explain your prediction aloud, then name the assumption that would change your answer. Use the linked Job Board exercise to check it.

> [!ai] Verified on 2026-12-15
> The linked lesson SQL ran on PostgreSQL 19.0. The design questions ask you to reason about changes to those examples.

## Easy

### Q1 · easy · What does a replay position establish?

> [!success]- Answer
> WAL through that position has been applied. A fresh snapshot on that history can observe the committed change.
>
> **Learn it** · [[PostgreSQL Standby Reads and WAIT#Carry a commit position across requests]]

## Medium

### Q2 · medium · What selects the tables sent by logical replication? #level/mid

> [!success]- Answer
> The publisher defines a publication. The subscriber subscribes to the selected stream.
>
> **Learn it** · [[PostgreSQL Logical Replication and Cutovers#Move selected data without losing identity]]

### Q3 · medium · Why capture the token after COMMIT? #level/mid

> [!success]- Answer
> A token taken before commit can exclude the commit record required for visibility.
>
> **Learn it** · [[PostgreSQL Standby Reads and WAIT#Carry a commit position across requests]]

## Hard

### Q4 · hard · Why can inserts work while updates fail? #level/senior

> [!success]- Answer
> An insert supplies a new row. Updates and deletes need an identity for the existing subscriber row.
>
> **Learn it** · [[PostgreSQL Logical Replication and Cutovers#Move selected data without losing identity]]

### Q5 · hard · Can standby_flush guarantee a fresh read? #level/senior

> [!success]- Answer
> No. Durable WAL can await replay. Use standby_replay before taking the read snapshot.
>
> **Learn it** · [[PostgreSQL Standby Reads and WAIT#Carry a commit position across requests]]

### Q6 · hard · How should an additive column change be staged? #level/senior

> [!success]- Answer
> Make the subscriber compatible before sending changes that require the new column. DDL does not stream automatically.
>
> **Learn it** · [[PostgreSQL Logical Replication and Cutovers#Move selected data without losing identity]]

### Q7 · hard · How should an endpoint handle an expired read budget? #level/senior

> [!success]- Answer
> Use a finite timeout, inspect the status and route to a suitable primary or report the delay. Zero waits indefinitely.
>
> **Learn it** · [[PostgreSQL Standby Reads and WAIT#Carry a commit position across requests]]

### Q8 · hard · What cost comes with REPLICA IDENTITY FULL? #level/senior

> [!success]- Answer
> Old row values identify the target. Wider records and subscriber lookup work can make this expensive.
>
> **Learn it** · [[PostgreSQL Logical Replication and Cutovers#Move selected data without losing identity]]

## Expert

### Q9 · expert · Why can a successful WAIT fail to protect a pooled read? #level/senior

> [!success]- Answer
> The pool may route the following SELECT to another standby. Pin both operations to the same server.
>
> **Learn it** · [[PostgreSQL Standby Reads and WAIT#Carry a commit position across requests]]

### Q10 · expert · Why can a copied identity column still collide after cutover? #level/senior

> [!success]- Answer
> Replicated row values do not continuously advance the subscriber’s sequence. Synchronize and verify it after stopping old writes.
>
> **Learn it** · [[PostgreSQL Logical Replication and Cutovers#Move selected data without losing identity]]

### Q11 · expert · Why is a numerically larger LSN after failover insufficient? #level/senior

> [!success]- Answer
> WAIT compares numeric positions. A divergent timeline may reach that number without containing the original transaction.
>
> **Learn it** · [[PostgreSQL Standby Reads and WAIT#Carry a commit position across requests]]

### Q12 · expert · Which refresh handles advances on an already known sequence? #level/senior

> [!success]- Answer
> REFRESH SEQUENCES synchronizes known sequences. REFRESH PUBLICATION handles newly added ones.
>
> **Learn it** · [[PostgreSQL Logical Replication and Cutovers#Move selected data without losing identity]]

## Related

[[_PostgreSQL Interview]]

> [!lesson-nav] PostgreSQL Interview · 10 of 11
> [[PostgreSQL Interview - Durability and Failover|← Previous]] · [[_PostgreSQL Interview|Interview map]] · [[PostgreSQL Interview - Release and Upgrade Decisions|Next → Release and Upgrade Decisions]]
