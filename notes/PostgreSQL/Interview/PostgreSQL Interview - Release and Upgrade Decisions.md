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
lessons: ["[[PostgreSQL What Is New]]", "[[SQL What Is New]]", "[[PostgreSQL Standby Reads and WAIT]]", "[[PostgreSQL Logical Replication and Cutovers]]"]
questions: 12
---

# PostgreSQL Interview - Release and Upgrade Decisions

> [!abstract] Upgrade rehearsal
> A mixed fleet is moving from PostgreSQL 18 to 19. Explain which assumptions to test before changing the minimum server version.

> [!ai] Verified on 2026-12-15
> The linked SQL fixtures ran on PostgreSQL 19.0. The comparison with earlier releases comes from release notes.

## Easy

### Q1 · easy · Which command can reorganize a table in PostgreSQL 19?

> [!success]- Answer
> REPACK rewrites the table. CLUSTER and VACUUM FULL remain available for compatibility.
>
> **Learn it** · [[PostgreSQL What Is New#Reclaim space during writes]]

## Medium

### Q2 · medium · Does a new release note section prove a feature just shipped? #level/mid

> [!success]- Answer
> No. The temporal tables section was added in 19 while the constraints arrived in 18. Check the earlier release before raising the minimum version.
>
> **Learn it** · [[PostgreSQL What Is New#History]]

### Q3 · medium · For scores 9, NULL, 7, what previous value should a missing-observation report show at 7? #level/mid

> [!success]- Answer
> If the requirement is the most recent known score, LAG with IGNORE NULLS returns 9. The default returns NULL for the preceding event.
>
> **Learn it** · [[SQL What Is New#Missing observations]]

## Hard

### Q4 · hard · How would you retrieve an existing id on conflict without a synthetic update in 19? #level/senior

> [!success]- Answer
> Use ON CONFLICT DO SELECT with RETURNING. DO NOTHING would skip the row and return no id. Keep a compatible path until every target supports 19.
>
> **Learn it** · [[SQL What Is New#Return a conflicting row]]

### Q5 · hard · How can a successful upgrade change a response from null to an empty array? #level/senior

> [!success]- Answer
> The query form of JSON_ARRAY changed for zero input rows. Test the aggregate separately because json_agg still produces SQL NULL.
>
> **Learn it** · [[SQL What Is New#Empty JSON results]]

### Q6 · hard · Why can a concurrent repack still queue behind a reader? #level/senior

> [!success]- Answer
> The final file swap needs ACCESS EXCLUSIVE. A reader can delay that phase even if writes continued during the main copy.
>
> **Learn it** · [[PostgreSQL What Is New#Reclaim space during writes]]

### Q7 · hard · A maintenance script loops across partitioned parents with concurrent REPACK. What fails? #level/senior

> [!success]- Answer
> Concurrent mode excludes partitioned parents. Check relation type, logging and replica identity before scheduling eligible individual tables.
>
> **Learn it** · [[PostgreSQL What Is New#Reclaim space during writes]]

### Q8 · hard · Why might a plan stabilized last month become a liability? #level/senior

> [!success]- Answer
> Tenant distribution can change. Stored advice may keep a once-effective strategy after its assumptions expire. Compare the unconstrained plan with representative values.
>
> **Learn it** · [[PostgreSQL What Is New#Planner and maintenance changes]]

## Expert

### Q9 · expert · How can an old dump fail even when its table definitions remain valid? #level/senior

> [!success]- Answer
> Older dumps produced with standard_conforming_strings off can be incompatible with the server requirement in 19. Recreate affected dumps and rehearse a restore.
>
> **Learn it** · [[PostgreSQL What Is New#Upgrade checks]]

### Q10 · expert · Can rebuilding a GIN index on a stored vector fix every search regression after upgrade? #level/senior

> [!success]- Answer
> No. The vector itself can contain earlier stems. Compare it with a newly computed vector and address stale stored values before rebuilding.
>
> **Learn it** · [[PostgreSQL What Is New#Search compatibility]]

### Q11 · expert · Why can an upgrade to 19 leave an application waiting for a just-created row? #level/senior

> [!success]- Answer
> An asynchronous replica can lag even with WAIT available. Capture a post-commit position, wait for replay on the selected standby and budget a fallback.
>
> **Learn it** · [[PostgreSQL Standby Reads and WAIT#Carry a commit position across requests]]

### Q12 · expert · A subscription copied sequences successfully. What remains before transferring writes? #level/senior

> [!success]- Answer
> Stop source writers, catch up changes and refresh known sequences. Validate key generation because subsequent advances do not stream continuously.
>
> **Learn it** · [[PostgreSQL Logical Replication and Cutovers#Sequence cutover in 19]]

## Related

[[_PostgreSQL Interview]]

> [!lesson-nav] PostgreSQL Interview · 11 of 11
> [[PostgreSQL Interview - Replication Contracts|← Previous]] · [[_PostgreSQL Interview|Interview map]] · [[_Caching|Next → Caching]]
