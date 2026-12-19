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
lessons: ["[[PostgreSQL JSONB and GIN]]", "[[PostgreSQL Full Text Search]]"]
questions: 12
---

# PostgreSQL Interview - Documents and Search

> [!abstract] Documents and Search
> Explain your prediction aloud, then name the assumption that would change your answer. Use the linked Job Board exercise to check it.

> [!ai] Verified on 2026-12-15
> The linked lesson SQL ran on PostgreSQL 19.0. The design questions ask you to reason about changes to those examples.

## Easy

### Q1 · easy · Which type preserves the original document formatting?

> [!success]- Answer
> json stores input text. jsonb normalizes structure and keeps the last duplicate object key.
>
> **Learn it** · [[PostgreSQL JSONB and GIN#Choose an indexable document shape]]

## Medium

### Q2 · medium · What does a tsvector contain? #level/mid

> [!success]- Answer
> Normalized lexemes and optionally positions and weights. It is the searchable document representation.
>
> **Learn it** · [[PostgreSQL Full Text Search#Separate matching from ranking]]

### Q3 · medium · How can you distinguish a missing pay field from JSON null? #level/mid

> [!success]- Answer
> Check top-level key existence and use JSON extraction. Text extraction alone returns SQL NULL in both cases.
>
> **Learn it** · [[PostgreSQL JSONB and GIN#Choose an indexable document shape]]

## Hard

### Q4 · hard · Which parser suits quoted phrases and minus exclusions from a search box? #level/senior

> [!success]- Answer
> websearch_to_tsquery understands that input without requiring explicit tsquery syntax.
>
> **Learn it** · [[PostgreSQL Full Text Search#Separate matching from ranking]]

### Q5 · hard · Why might a whole-document GIN miss a tags existence query? #level/senior

> [!success]- Answer
> The operator applies to the extracted expression. Index that expression or use whole-document containment.
>
> **Learn it** · [[PostgreSQL JSONB and GIN#Choose an indexable document shape]]

### Q6 · hard · Why coalesce each field before vector concatenation? #level/senior

> [!success]- Answer
> A null vector can nullify the whole concatenation, hiding an otherwise searchable title.
>
> **Learn it** · [[PostgreSQL Full Text Search#Separate matching from ranking]]

### Q7 · hard · When is jsonb_path_ops the wrong choice? #level/senior

> [!success]- Answer
> Key-existence queries need support it lacks. Value-free structures can also force broad searches.
>
> **Learn it** · [[PostgreSQL JSONB and GIN#Choose an indexable document shape]]

### Q8 · hard · Why can an indexed query still spend time on weights? #level/senior

> [!success]- Answer
> GIN does not store weight labels, so weight restrictions need candidate rechecks.
>
> **Learn it** · [[PostgreSQL Full Text Search#Separate matching from ranking]]

## Expert

### Q9 · expert · Does JSONB array containment count duplicate skills? #level/senior

> [!success]- Answer
> No. Array order and duplicate multiplicity do not determine containment. Model counts explicitly when repeated skills matter.
>
> **Learn it** · [[PostgreSQL JSONB and GIN#Choose an indexable document shape]]

### Q10 · expert · What is lost when stripping vector positions for cover-density ranking? #level/senior

> [!success]- Answer
> ts_rank_cd depends on positions to measure proximity. Stripped lexemes cannot contribute that evidence.
>
> **Learn it** · [[PostgreSQL Full Text Search#Separate matching from ranking]]

### Q11 · expert · Why can two independent metadata edits still contend? #level/senior

> [!success]- Answer
> Both update the same table row. Separate independently edited entities if row-level contention dominates.
>
> **Learn it** · [[PostgreSQL JSONB and GIN#Choose an indexable document shape]]

### Q12 · expert · Why can LIMIT 10 still be slow for a common word? #level/senior

> [!success]- Answer
> Many matching documents may need scoring and sorting before the top ten are known. Inspect candidate volume.
>
> **Learn it** · [[PostgreSQL Full Text Search#Separate matching from ranking]]

## Related

[[_PostgreSQL Interview]]

> [!lesson-nav] PostgreSQL Interview · 6 of 11
> [[PostgreSQL Interview - Data Layout|← Previous]] · [[_PostgreSQL Interview|Interview map]] · [[PostgreSQL Interview - Tenant Boundaries|Next → Tenant Boundaries]]
