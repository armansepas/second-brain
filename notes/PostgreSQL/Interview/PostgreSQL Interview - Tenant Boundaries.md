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
lessons: ["[[PostgreSQL Roles and Row Security]]", "[[PostgreSQL Connection Pools and Session State]]"]
questions: 12
---

# PostgreSQL Interview - Tenant Boundaries

> [!abstract] Tenant Boundaries
> Explain your prediction aloud, then name the assumption that would change your answer. Use the linked Job Board exercise to check it.

> [!ai] Verified on 2026-12-15
> The linked lesson SQL ran on PostgreSQL 19.0. The design questions ask you to reason about changes to those examples.

## Easy

### Q1 · easy · Does an RLS policy grant SELECT by itself?

> [!success]- Answer
> No. The role needs ordinary privileges and must also satisfy the policy.
>
> **Learn it** · [[PostgreSQL Roles and Row Security#Test as the application role]]

## Medium

### Q2 · medium · Where is a PostgreSQL session setting stored? #level/mid

> [!success]- Answer
> On the backend connection. An application request may not own that backend after commit.
>
> **Learn it** · [[PostgreSQL Connection Pools and Session State#Budget backends across the fleet]]

### Q3 · medium · What happens with RLS enabled and no matching policies? #level/mid

> [!success]- Answer
> Default deny applies to ordinary users. A privileged owner test may hide this.
>
> **Learn it** · [[PostgreSQL Roles and Row Security#Test as the application role]]

## Hard

### Q4 · hard · Why could a rolling deployment exhaust connections despite steady traffic? #level/senior

> [!success]- Answer
> Old and new app processes overlap and each owns a pool. Add their maxima and other clients against the server budget.
>
> **Learn it** · [[PostgreSQL Connection Pools and Session State#Budget backends across the fleet]]

### Q5 · hard · Which clause stops a user reassigning a visible row to another employer? #level/senior

> [!success]- Answer
> WITH CHECK examines the proposed row. USING determines whether the existing target is available.
>
> **Learn it** · [[PostgreSQL Roles and Row Security#Test as the application role]]

### Q6 · hard · How do you raise work_mem for one report without leaking it? #level/senior

> [!success]- Answer
> Use SET LOCAL in the same explicit transaction as the report. End the transaction before returning the connection.
>
> **Learn it** · [[PostgreSQL Connection Pools and Session State#Budget backends across the fleet]]

### Q7 · hard · Why does adding a restrictive policy alone expose no rows? #level/senior

> [!success]- Answer
> Restrictive policies narrow an existing permissive grant. At least one permissive policy must pass.
>
> **Learn it** · [[PostgreSQL Roles and Row Security#Test as the application role]]

### Q8 · hard · Why is max_connections times work_mem a poor memory bound? #level/senior

> [!success]- Answer
> Several concurrent operations per query, hash multipliers and parallel workers can exceed that product. Idle connections may use far less.
>
> **Learn it** · [[PostgreSQL Connection Pools and Session State#Budget backends across the fleet]]

## Expert

### Q9 · expert · Can FORCE ROW LEVEL SECURITY make a superuser a representative test client? #level/senior

> [!success]- Answer
> No. Superusers and BYPASSRLS roles still bypass policies. Test an ordinary non-owner.
>
> **Learn it** · [[PostgreSQL Roles and Row Security#Test as the application role]]

### Q10 · expert · Can an application prepare once and assume the next pooled transaction can execute it? #level/senior

> [!success]- Answer
> Only with backend affinity or explicit pool support. A named prepared statement belongs to the original session.
>
> **Learn it** · [[PostgreSQL Connection Pools and Session State#Budget backends across the fleet]]

### Q11 · expert · Why can a hidden record still cause a duplicate-key error? #level/senior

> [!success]- Answer
> Integrity checks enforce global consistency even when policies hide a row. Treat errors as a possible existence signal.
>
> **Learn it** · [[PostgreSQL Roles and Row Security#Test as the application role]]

### Q12 · expert · Why is a tenant stored with plain SET risky under reuse? #level/senior

> [!success]- Answer
> A later request may inherit that backend’s state. Scope trusted identity to the transaction and test reset behavior across borrowers.
>
> **Learn it** · [[PostgreSQL Connection Pools and Session State#Budget backends across the fleet]]

## Related

[[_PostgreSQL Interview]]

> [!lesson-nav] PostgreSQL Interview · 7 of 11
> [[PostgreSQL Interview - Documents and Search|← Previous]] · [[_PostgreSQL Interview|Interview map]] · [[PostgreSQL Interview - Production Changes|Next → Production Changes]]
