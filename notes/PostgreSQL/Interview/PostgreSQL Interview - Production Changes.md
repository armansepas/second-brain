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
lessons: ["[[PostgreSQL Monitoring and Incident Triage]]", "[[PostgreSQL Online Schema Changes]]"]
questions: 12
---

# PostgreSQL Interview - Production Changes

> [!abstract] Production Changes
> Explain your prediction aloud, then name the assumption that would change your answer. Use the linked Job Board exercise to check it.

> [!ai] Verified on 2026-12-15
> The linked lesson SQL ran on PostgreSQL 19.0. The design questions ask you to reason about changes to those examples.

## Easy

### Q1 · easy · Does active mean a backend is consuming CPU?

> [!success]- Answer
> No. An active query may be waiting. Inspect the wait event independently.
>
> **Learn it** · [[PostgreSQL Monitoring and Incident Triage#Follow the wait chain]]

## Medium

### Q2 · medium · Does NOT VALID allow new invalid writes? #level/mid

> [!success]- Answer
> No. The historical scan is postponed. New or updated rows must satisfy the check.
>
> **Learn it** · [[PostgreSQL Online Schema Changes#Stage validation and bound waiting]]

### Q3 · medium · Why might application latency rise with no matching active query? #level/mid

> [!success]- Answer
> The request may still be waiting for a pool slot and have no backend.
>
> **Learn it** · [[PostgreSQL Monitoring and Incident Triage#Follow the wait chain]]

## Hard

### Q4 · hard · Why bound lock acquisition separately from statement execution? #level/senior

> [!success]- Answer
> lock_timeout limits individual waits. statement_timeout limits the whole statement, including useful work.
>
> **Learn it** · [[PostgreSQL Online Schema Changes#Stage validation and bound waiting]]

### Q5 · hard · Which timestamp reveals an old transaction behind a recent statement? #level/senior

> [!success]- Answer
> xact_start dates the transaction. query_start dates the current or last statement.
>
> **Learn it** · [[PostgreSQL Monitoring and Incident Triage#Follow the wait chain]]

### Q6 · hard · Why split validation and expansion into separate commits? #level/senior

> [!success]- Answer
> Locks already acquired remain until transaction end. A single transaction can retain the stronger expansion lock through the scan.
>
> **Learn it** · [[PostgreSQL Online Schema Changes#Stage validation and bound waiting]]

### Q7 · hard · Why can cancelling the last query leave the blocker intact? #level/senior

> [!success]- Answer
> An idle-in-transaction backend has no current query to cancel. The transaction still needs to end.
>
> **Learn it** · [[PostgreSQL Monitoring and Incident Triage#Follow the wait chain]]

### Q8 · hard · Can a valid CHECK eliminate every cost of SET NOT NULL? #level/senior

> [!success]- Answer
> It can prove the absence of nulls and avoid the scan. The metadata change still needs a strong lock.
>
> **Learn it** · [[PostgreSQL Online Schema Changes#Stage validation and bound waiting]]

## Expert

### Q9 · expert · Why might new readers wait behind DDL that has not acquired its lock? #level/senior

> [!success]- Answer
> A conflicting exclusive request ahead of them can form a queue. Trace both direct and queued blockers.
>
> **Learn it** · [[PostgreSQL Monitoring and Incident Triage#Follow the wait chain]]

### Q10 · expert · Why might a failed concurrent unique build still reject writes? #level/senior

> [!success]- Answer
> Uniqueness enforcement can start before the index becomes valid for plans. Inspect the catalog and clean up the failed build deliberately.
>
> **Learn it** · [[PostgreSQL Online Schema Changes#Stage validation and bound waiting]]

### Q11 · expert · How would you distinguish a lock convoy from widespread slow storage? #level/senior

> [!success]- Answer
> Sample wait types and blocker arrays over time. Shared root blockers support contention. I/O waits call for plan and storage evidence.
>
> **Learn it** · [[PostgreSQL Monitoring and Incident Triage#Follow the wait chain]]

### Q12 · expert · Can an online partial unique index be attached as a normal unique constraint? #level/senior

> [!success]- Answer
> No. The qualifying index must cover the table and meet the plain unique B-tree requirements.
>
> **Learn it** · [[PostgreSQL Online Schema Changes#Stage validation and bound waiting]]

## Related

[[_PostgreSQL Interview]]

> [!lesson-nav] PostgreSQL Interview · 8 of 11
> [[PostgreSQL Interview - Tenant Boundaries|← Previous]] · [[_PostgreSQL Interview|Interview map]] · [[PostgreSQL Interview - Durability and Failover|Next → Durability and Failover]]
