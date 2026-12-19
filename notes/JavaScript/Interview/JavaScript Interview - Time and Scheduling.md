---
type: interview
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
topics: ["[[JavaScript Temporal]]", "[[JavaScript Date Fns and Native Dates]]", "[[JavaScript Greedy Interval Scheduling]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, interview]
---

# JavaScript Interview - Time and Scheduling

> [!abstract] Practice aloud
> Give a direct answer, explain the behavior and offer one test that would expose a mistake. Open the answer only after committing to a prediction.

> [!ai] Verified on 2026-12-15
> The linked lesson exercises ran on Node 26.15.0 and passed strict JavaScript checks with TypeScript 7.0.2. Browser compatibility is documented separately in [[JavaScript What Is New]].

## Easy

### Q1 · easy · What belongs in a date-only field?

> [!success]- Answer
> PlainDate represents a calendar date without inventing a time or a time zone.
>
> **Learn it** · [[JavaScript Temporal#Review exercise]]

### Q2 · easy · Why can two minutes count as one day?

> [!success]- Answer
> A calendar-day comparison counts crossed date boundaries. A duration measures elapsed time.
>
> **Learn it** · [[JavaScript Date Fns and Native Dates#Design and behavior]]

### Q3 · easy · What objective does earliest-finish interval scheduling optimize?

> [!success]- Answer
> Maximize the number of compatible intervals. Every interval contributes one regardless of duration or value.
>
> **Learn it** · [[JavaScript Greedy Interval Scheduling#Design and behavior]]

## Medium

### Q4 · medium · How do you represent a globally comparable posting time? #level/mid

> [!success]- Answer
> An Instant represents a point on the timeline. Convert it to the viewer’s zone for display.
>
> **Learn it** · [[JavaScript Temporal#How do you represent a globally comparable posting time?]]

### Q5 · medium · What is a common Date constructor trap? #level/mid

> [!success]- Answer
> The month number is zero-based in the multi-argument Date constructor. Its components use the local zone.
>
> **Learn it** · [[JavaScript Date Fns and Native Dates#What is a common Date constructor trap?]]

### Q6 · medium · Why accept equality at the boundary? #level/mid

> [!success]- Answer
> The slots are half-open. An interview ending at noon releases the room for another starting at noon.
>
> **Learn it** · [[JavaScript Greedy Interval Scheduling#Why accept equality at the boundary?]]

## Hard

### Q7 · hard · Can tomorrow at noon be 23 hours away? #level/senior

> [!success]- Answer
> Adding a calendar day preserves local time across this spring transition. Adding 24 hours lands an hour later on the clock.
>
> **Learn it** · [[JavaScript Temporal#What can break]]

### Q8 · hard · Why avoid dividing local midnight differences by 86400000? #level/senior

> [!success]- Answer
> Offset transitions change the elapsed length of a local day. Compare calendar dates in the specified zone instead.
>
> **Learn it** · [[JavaScript Date Fns and Native Dates#What can break]]

### Q9 · hard · Why can the earliest finishing interview replace the first one in an optimal schedule? #level/senior

> [!success]- Answer
> Some optimal schedule starts with the greedy choice. It need not be the only optimum. Induction then handles the remainder.
>
> **Learn it** · [[JavaScript Greedy Interval Scheduling#What can break]]

## Expert

### Q10 · expert · How should a form treat an ambiguous local time? #level/senior

> [!success]- Answer
> The disambiguation option can choose earlier, later, compatible or reject. Reject is useful when the user must explicitly choose an occurrence.
>
> **Learn it** · [[JavaScript Temporal#What can break]]

### Q11 · expert · When is a date helper insufficient? #level/senior

> [!success]- Answer
> A helper cannot infer whether the contract uses viewer time, employer time or UTC. Establish that policy before selecting an operation.
>
> **Learn it** · [[JavaScript Date Fns and Native Dates#What can break]]

### Q12 · expert · Why does the proof fail for weighted intervals? #level/senior

> [!success]- Answer
> Replacing the first interval preserves feasibility and count but may reduce value. Weighted scheduling needs a different argument, such as an optimal-prefix recurrence.
>
> **Learn it** · [[JavaScript Greedy Interval Scheduling#What can break]]

## Related

[[JavaScript Temporal]] · [[JavaScript Date Fns and Native Dates]] · [[JavaScript Greedy Interval Scheduling]] · [[_JavaScript Interview|Interview bank]]

> [!lesson-nav] JavaScript Interview · 8 of 17
> [[JavaScript Interview - Text and Localization|← Previous]] · [[_JavaScript Interview|Interview map]] · [[JavaScript Interview - Promises and the Event Loop|Next → Promises and the Event Loop]]
