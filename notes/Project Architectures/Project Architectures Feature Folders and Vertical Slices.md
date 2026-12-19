---
type: concept
status: draft
sources: ["[[src 2026-11-29 project-architectures docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [vertical slice architecture, feature folders, package by feature, screaming architecture]
tags: [architecture, vertical-slices, feature-folders, hono]
---

# Project Architectures Feature Folders and Vertical Slices

> [!abstract] In one breath
> Group code by **what it does for the user** (search jobs, close a job), not by what kind of file it is (controllers, services, repositories). A *vertical slice* holds everything one request needs, top to bottom, and shares as little as possible with other slices.

## The story

To add a "remote only" filter to job search, you open `routes/jobs.ts`, `services/job-service.ts`, `data/job-repository.ts` and `types/job.ts`.
Four folders, one feature, and three of those files also serve "close a job", so every change risks the other feature.
Most real changes are vertical (one feature, every layer), but the folders are horizontal.

## The picture

```mermaid
flowchart TB
  subgraph layered["By layer: one change touches every folder"]
    R["routes/"] --- S["services/"] --- D["data/"]
  end
  subgraph sliced["By slice: one change touches one folder"]
    SJ["slices/search-jobs.ts<br/>schema + SQL + response"]
    CJ["slices/close-job.ts<br/>rule + SQL + response"]
  end
```
*"Minimize coupling between slices, and maximize coupling in a slice."*[^1]

## How it works

### 1. Let the folders scream the domain
Martin: when you look at the top-level folders, "do they scream: **Health Care System** … Or do they scream: **Rails**".[^2]
"Frameworks are tools to be used, not architectures to be conformed to."[^2] A job board's top folders should say `jobs/`, `hiring/`, `companies/`, not `controllers/`, `models/`.

### 2. A slice is one request, front to back
Bogard: "my architecture is built around distinct requests, encapsulating and grouping all concerns from front-end to back."[^1]
Commands (writes) and queries (reads) split naturally, and each slice "can decide for itself how to best fulfill the request".[^1]

**Pattern**
```ts
// slices/<verb-noun>.ts
const input = schema                                       // this slice's input
export function verbNoun(deps) {
  return new Hono().get('/path', async (c) => { /* validate → do it → respond */ })
}
```

**In the job board** (`src/slices/search-jobs.ts`, a read slice)
```ts
// One slice = one request, top to bottom: input schema, query, response.
const query = z.object({ q: z.string().default(''), remote: z.enum(['true', 'false']).optional() })

export function searchJobs(pool: pg.Pool) {
  return new Hono().get('/jobs/search', async (c) => {
    const params = query.safeParse(c.req.query())
    if (!params.success) return c.json({ error: 'INVALID_QUERY' }, 400)
    const { q, remote } = params.data
    // A read slice can query straight into the response shape: no repository needed.
    const { rows } = await pool.query(
      `select id, title, remote from jobs
       where status = 'open' and title ilike '%' || $1 || '%' and ($2::boolean is null or remote = $2)
       order by title`,
      [q, remote === undefined ? null : remote === 'true'],
    )
    return c.json(rows)
  })
}
```

### 3. Start simple, refactor when the smell appears
Slices let you "start simple (Transaction Script) and simply refactor to the patterns that emerges from code smells".[^1]
A *transaction script* is one function that does the whole request. When the apply rules grow, that slice alone graduates to a [[Project Architectures Hexagonal Ports and Adapters|hexagonal]] module with a domain and ports.

### 4. In Hono: one sub-app per slice, mounted with `app.route()`
Hono's docs say "you should not create "Ruby on Rails-like Controllers"", because "the path parameter cannot be inferred in the Controller without writing complex generics".[^3]
Their answer for big apps: "Use `app.route()` to build a larger application".[^3]

```ts
// src/slices/index.ts
// Mounting slices with app.route() is Hono's documented way to grow an app.
export function sliceApp(pool: pg.Pool) {
  return new Hono().route('/', searchJobs(pool)).route('/', closeJob(pool))
}
```

## Feature folders vs vertical slices

| | Feature folders | Vertical slices |
|---|---|---|
| Unit | a feature area (`jobs/`, `hiring/`) | one request (`search-jobs`, `close-job`) |
| Inside the unit | can still be layered or hexagonal | whatever that request needs |
| Shared code | allowed within the feature | kept "to a minimum"[^1] |
| Pairs well with | [[Project Architectures Layered Architecture\|layers]] inside each module (Fowler) | CQRS-style read/write split |

> [!tip] They nest
> The job board's API uses feature modules (`modules/hiring/`) at the top, and slices or hexagonal internals inside, depending on how many rules each feature has.

## Use it when / skip it when

> [!ai] My synthesis from the sources in this note, not a quote
> Quoted cells carry their own footnote; the rest is judgement.

| Use it when | Skip it when |
|---|---|
| most requests are different and simple | many requests share one rich set of rules |
| features ship and get deleted independently | the team doesn't yet recognise duplication smells |
| reads need hand-tuned SQL | you need one consistent validation layer everywhere |

## Gotchas

> [!warning] It needs refactoring skill
> Bogard: "it does assume that your team understands code smells and refactoring. If your team does not understand when a "service" is doing too much to push logic to the domain, this pattern is likely not for you."[^1]

> [!ai] Gotcha: copy-pasted rules between slices (added context, not from a source)
> If "only open jobs" appears in five slices' SQL, the rule has escaped. Pull a real business rule into a shared domain function; keep only incidental code duplicated.

> [!ai] Verified (2026-11-29, TypeScript 7.0.2, Hono 4.13.23, zod 4.6.7, pg 8.23.1, PostgreSQL 19.0)
> Against a seeded database, `/jobs/search?q=typescript` returned 2 jobs and `&remote=true` returned only `job-open`. `POST /jobs/job-open/close` gave 204, then 409 the second time, and the search dropped to 1 result.

## Check yourself

> [!question]- What does "couple along the axis of change" mean?
> Put code that changes together (UI, validation, query for one feature) in one place, instead of spreading it across layer folders.

> [!question]- Why does Hono advise against Rails-style controllers?
> A handler written apart from its route can't infer path params without complex generics. Write handlers inline and compose sub-apps with `app.route()`.

## Related

[[Project Architectures Layered Architecture]] · [[Project Architectures Feature-Sliced Design]] · [[Project Architectures Folder Structures for Next.js and Hono]] · [[_Hono|Hono]] · [[_Zod|Zod]]

[^1]: [[src 2026-11-29 project-architectures docs]]: Bogard, "Vertical Slice Architecture".
[^2]: [[src 2026-11-29 project-architectures docs]]: Martin, "Screaming Architecture".
[^3]: [[src 2026-11-29 project-architectures docs]]: Hono docs, "Best Practices".

> [!lesson-nav] Project Architectures · 7 of 12
> [[Project Architectures Domain-Driven Design Basics|← Previous]] · [[_Project Architectures|Topic map]] · [[Project Architectures Feature-Sliced Design|Next → Feature-Sliced Design]]
