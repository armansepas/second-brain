---
type: concept
status: draft
sources: ["[[src 2026-11-29 project-architectures docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2028-11-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [DDD, domain-driven design, bounded context, ubiquitous language, entity, value object, aggregate]
tags: [architecture, ddd, modeling]
---

# Project Architectures Domain-Driven Design Basics

> [!abstract] In one breath
> DDD builds the code around a model of the business, spoken in the business's own words. Its big idea for structure is the **bounded context**: one consistent model per part of the business. Its small ideas are **entities** (things with identity), **value objects** (values compared by content) and **aggregates** (clusters saved as one unit).

## The story

In the job board, "job" means three different things.
To the employer it's a **listing** with a description and tags. To hiring it's **something you can apply to** (open or not). To analytics it's **a row of salary data**.
One giant `Job` type that serves all three grows forty optional fields, and every team edits it.

## The picture: the job board's bounded contexts

```mermaid
flowchart LR
  subgraph catalog["Catalog context"]
    CJ["Job = listing<br/>title, description, tags, salary"]
  end
  subgraph hiring["Hiring context"]
    HJ["JobForHiring<br/>id, acceptsApplications"]
    HA["Application<br/>status: submitted → offer"]
  end
  subgraph analytics["Analytics context"]
    AJ["Job = data point<br/>salary, tags, postedAt"]
  end
  CJ -->|"translated at the boundary"| HJ
  CJ -->|"read model"| AJ
```
*Same word, three models. Each context keeps only what it needs and translates at the edge.*[^1]

## How it works

### 1. Ubiquitous language
DDD centres development "on programming a domain model that has a rich understanding of the processes and rules of a domain".[^2]
The model doubles as a **ubiquitous language**: the shared vocabulary of developers and domain experts, used in code too.[^1] If recruiters say "application", the type is `Application`, not `Submission`.

### 2. Bounded contexts
"DDD deals with large models by dividing them into different Bounded Contexts and being explicit about their interrelationships."[^1]
Evans: "total unification of the domain model for a large system will not be feasible or cost-effective".[^1] Fowler's example: at an electricity utility, "meter" meant different things to different departments.[^1]

**In the job board:** hiring owns its own job type and never imports catalog's `Job`.
```ts
// src/modules/hiring/domain/application.ts
// What hiring needs to know about a job. Not the jobs module's Job type:
// each bounded context keeps its own model of shared concepts.
export type JobForHiring = { id: string; acceptsApplications: boolean }
```
The translation happens once, in the composition root (see [[Project Architectures Dependency Direction and Boundaries]]).

> [!ai] Added context, not from a source
> In code, a bounded context usually becomes a **module** in a modular monolith (`src/modules/hiring/`) or a **service** in microservices. Fowler notes that microservices "only work well if you come up with good, stable boundaries between the services - which is essentially the task of drawing up the right set of BoundedContexts".[^3]

### 3. Entities: identity that lasts
"**Entity:** Objects that have a distinct identity that runs through time and different representations."[^4]
An `Application` stays the same application while its status moves from `submitted` to `offer`. Two applications with identical fields are still two applications, because their `id` differs.

### 4. Value objects: equal by value, immutable
"**Value Object:** Objects that matter only as the combination of their attributes."[^4] "value objects should be immutable".[^4]
JavaScript works against you here: it "tests equality for js objects by looking at their references".[^5]

**Pattern**
```ts
const v = freeze({ ...validated })        // build once, valid by construction
same(a, b)  // compare fields, never a === b
change(v)   // returns a NEW value; the old one is untouched
```

**In the job board** (`src/modules/jobs/domain/salary-range.ts`)
```ts
// The only way to build one, so an invalid range can never exist.
export function salaryRange(min: number, max: number, currency: Currency): SalaryRange {
  if (!Number.isInteger(min) || !Number.isInteger(max) || min < 0) {
    throw new RangeError('salary must be whole, non-negative numbers')
  }
  if (min > max) throw new RangeError('salaryMin must be <= salaryMax')
  return Object.freeze({ min, max, currency })
}

// Compare by value, never by reference.
export function sameSalary(a: SalaryRange, b: SalaryRange): boolean {
  return a.min === b.min && a.max === b.max && a.currency === b.currency
}
```
*Why a function and not a class with `equals()`:* Fowler points out that a custom `equals` "is a mystery to any other JavaScript library" anyway, so a frozen plain object plus a comparison function is simpler.[^5]

### 5. Aggregates: save and load as one unit
"A DDD aggregate is a cluster of domain objects that can be treated as a single unit." Outside code references only the **aggregate root**, and "Transactions should not cross aggregate boundaries."[^6]
**In the job board:** an `Application` and its `experience[]` entries form one aggregate. You save the whole application; nothing outside edits an experience entry directly.

### 6. Domain services
"**Service:** A standalone operation within the context of your domain."[^4] Fowler's examples are mostly gateways to the outside: "Database Connection, Messaging Gateway, Repository".[^4]

## The building blocks at a glance

| Block | Identity? | Mutable? | Job board example |
|---|---|---|---|
| Entity | yes (`id`) | yes, through its rules | `Application`, `Job`, `Company` |
| Value object | no | no, replace it | `SalaryRange`, an email address, `Personal` |
| Aggregate | root's `id` | as a whole | `Application` + its `experience[]` |
| Service | no | stateless if possible | `JobDirectory`, `ApplicationRepository` |

## Use it when / skip it when

> [!ai] My synthesis from the sources in this note, not a quote
> Quoted cells carry their own footnote; the rest is judgement.

| Use it when | Skip it when |
|---|---|
| "complex domains, where a lot of often-messy logic needs to be organized"[^2] | the app is forms over a database |
| several teams or departments use the same words differently | one small team, one vocabulary |
| you're deciding module or service boundaries | the tactical patterns would be the only thing you adopt |

## Gotchas

> [!warning] "Entity" means three things
> Fowler: "Entity is often used to represent a database table … Service has the whole Service Oriented Architecture thing going on".[^4] Also: FSD's `entities` layer and Martin's Entities circle. Say which one you mean.

> [!ai] Gotcha: a shared `Job` type across contexts (my reading of bounded contexts)
> Putting one `Job` in `packages/validators` and importing it everywhere re-creates the forty-field model. Share the **API contract** (Zod schema of what crosses the wire), not the internal model.

> [!ai] Verified (2026-11-29, TypeScript 7.0.2, Node 24.22.3)
> `node --test` confirmed: two `salaryRange(70000, 90000, 'EUR')` values are different references but `sameSalary` is true. The value is frozen, so assigning `min` throws `TypeError`. `salaryRange(90000, 70000, …)` throws `RangeError`, and `raiseBy` returns a new range while the original keeps `min: 70000`.

## Check yourself

> [!question]- Why does hiring have `JobForHiring` instead of importing catalog's `Job`?
> Different bounded contexts keep their own models. Hiring needs only `id` and `acceptsApplications`, so catalog can change its `Job` freely.

> [!question]- Entity or value object: a salary range? An application?
> Salary range: value object (equal when min, max and currency match). Application: entity (has an id that survives status changes).

> [!question]- What does "transactions should not cross aggregate boundaries" mean for applying?
> Saving an application (with its experience entries) is one transaction. Closing the job is a different aggregate and a different transaction.

## Related

[[Project Architectures Clean Architecture]] · [[Project Architectures Monolith vs Microservices vs Serverless]] · [[Project Architectures Dependency Direction and Boundaries]] · [[_Job Board|Job Board]] · [[TypeScript satisfies and as const]]

[^1]: [[src 2026-11-29 project-architectures docs]]: Fowler, "Bounded Context".
[^2]: [[src 2026-11-29 project-architectures docs]]: Fowler, "Domain Driven Design".
[^3]: [[src 2026-11-29 project-architectures docs]]: Fowler, "Monolith First".
[^4]: [[src 2026-11-29 project-architectures docs]]: Fowler, "Evans Classification".
[^5]: [[src 2026-11-29 project-architectures docs]]: Fowler, "Value Object".
[^6]: [[src 2026-11-29 project-architectures docs]]: Fowler, "DDD Aggregate".

> [!lesson-nav] Project Architectures · 6 of 12
> [[Project Architectures Clean Architecture|← Previous]] · [[_Project Architectures|Topic map]] · [[Project Architectures Feature Folders and Vertical Slices|Next → Feature Folders and Vertical Slices]]
