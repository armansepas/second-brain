---
type: concept
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, concept]
---

# JavaScript Date Fns and Native Dates

> [!abstract] Job feed
> A job posted two minutes ago crosses midnight. The product wants yesterday in the viewer’s calendar and exact elapsed minutes in analytics.

## Design and behavior

**Why can two minutes count as one day?** A calendar-day comparison counts crossed date boundaries. A duration measures elapsed time.

Use Intl.DateTimeFormat for localized text. Use Temporal for explicit zoned calendar operations on supported targets. date-fns fits existing Date-based code and offers individual pure helpers. Install with npm install date-fns@4.4.0. No separate date-fns topic yet.

Compare the same zone on both sides. Here local Date constructors deliberately use the process zone. A plain calendar comparison has no elapsed-hour meaning. Specify the business zone before deriving dates from remote instants.[^lab]

### What is a common Date constructor trap? #level/mid

The month number is zero-based in the multi-argument Date constructor. Its components use the local zone.[^lab]

```mermaid
flowchart LR
  A["Instants"] --> B["Calendar policy"] --> C["Day label"]
```
*Instants → Calendar policy → Day label in the example below.*[^lab]

Use `src/date-tools.mjs` for this isolated job-feed exercise. Run `node src/date-tools.mjs`.

```js
import assert from "node:assert/strict"
import {differenceInCalendarDays} from "date-fns"
const a=new Date(2025,0,1,23,59)
const b=new Date(2025,0,2,0,1)
assert.equal(differenceInCalendarDays(b,a),1)
const day=Temporal.PlainDate.from("2025-01-01")
assert.equal(day.until("2025-01-02").days,1)
assert.equal((+b-+a)/60000,2) // fixture in UTC
```

### What can break #level/senior

**Why avoid dividing local midnight differences by 86400000?** Offset transitions change the elapsed length of a local day. Compare calendar dates in the specified zone instead.[^lab]

**When is a date helper insufficient?** A helper cannot infer whether the contract uses viewer time, employer time or UTC. Establish that policy before selecting an operation.[^lab]

### Try it before reading the answer

Change the rule to complete 24-hour periods.

> [!example]- One way to check your solution
> The example gives zero full periods. Use elapsed instants and an explicit rounding policy. Test a daylight-saving boundary separately.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- Why can two minutes count as one day?
> A calendar-day comparison counts crossed date boundaries. A duration measures elapsed time.

> [!question]- Why avoid dividing local midnight differences by 86400000?
> Offset transitions change the elapsed length of a local day. Compare calendar dates in the specified zone instead.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Zod and Runtime Validation]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript libraries]] — package · date-fns 4.4.0 differenceInCalendarDays and MDN Temporal. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 48 of 62
> [[JavaScript Zod and Runtime Validation|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Axios and Native Fetch|Next → Axios and Native Fetch]]
