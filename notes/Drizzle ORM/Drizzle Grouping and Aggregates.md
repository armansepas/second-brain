---
type: concept
status: draft
sources: ["[[src 2026-12-20 drizzle reports]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched]
---

# Drizzle Grouping and Aggregates

> [!abstract] Count zero correctly
> The dashboard should show teams with no listings. Counting every joined row incorrectly gives Design one listing.[^1]

## Pattern

Group by team ID after the left join. Count a non-null child key so the empty side contributes zero. Use HAVING to keep groups whose count is zero. The primary key determines the team name in this PostgreSQL query.[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/15.ts` and run `npx tsx src/15.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { jobs, teams } from './schema.ts'
import { eq, count } from 'drizzle-orm'
try {
  // Count zero correctly.
  console.log(await db.select({ team: teams.name, n: count(jobs.id) })
    .from(teams).leftJoin(jobs, eq(teams.id, jobs.teamId))
    .groupBy(teams.id).having(eq(count(jobs.id), 0)))
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. Only Design survived with n = 0.[^2]

## Counting

**What does count(*) measure after a left join?**

It counts output rows, including a placeholder for an unmatched parent. count(jobs.id) skips the null child. Use the latter for actual matches.[^1]

## Filtering

#level/mid **Where does a minimum listing count belong?**

Use HAVING after grouping because the count is a group result. WHERE eliminates individual rows first. Put eligibility in the join condition when groups with zero eligible children must remain.[^1]

## Aggregate choice

#level/mid **How would you report total slots and the largest listing?**

Use sum for the total and max for the largest. min and avg answer the corresponding lower bound and mean. Decide whether an empty sum should remain null or be displayed as zero. Inspect numeric result types before calculating in JavaScript.[^1]

## Separate count

#level/senior **When does db.$count simplify a report?**

It gives a scalar count of a table with an optional filter and can be used as a subquery. For many teams avoid awaiting one count per team. Compare a correlated count in one statement with grouped aggregation.[^1]

## Fan-out

#level/senior **How can another join inflate slot totals even if countDistinct fixes the job count?**

Each job’s slots repeat for every matching secondary row. Sum before joining the extra dimension. sumDistinct on the slot value loses legitimate equal values from different jobs.[^1]

## Precision

#level/senior **Why can a huge count look plausible yet be wrong in JavaScript?**

PostgreSQL count returns a large integer. Convenience number mapping has a finite safe range. Preserve a text or bigint representation when exact large values matter. sql<number> only declares a type. It cannot perform decoding.[^1]

## Change the metric

#level/mid Count open jobs for every team, including teams with zero, and compare with counting all jobs.

> [!example]- Compare your result
> Keep eligibility in ON and remove HAVING. Core drops from three to two. Design stays zero. A WHERE filter would lose Design.[^1]

## Check yourself

> [!question]- What happens if you remove HAVING?
> Both groups survive. Expect Core 3 and Design 0 in unspecified order.[^1]

> [!question]- What does count(*) measure after a left join?
> It counts output rows, including a placeholder for an unmatched parent.[^1]

## Related

[[SQL Aggregation]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle reports#Drizzle Grouping and Aggregates]] · [[SQL Aggregation]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle reports]].

> [!lesson-nav] Drizzle ORM · 15 of 37
> [[Drizzle Joins and Aliases|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Subqueries and Set Operations|Next → Drizzle Subqueries and Set Operations]]
