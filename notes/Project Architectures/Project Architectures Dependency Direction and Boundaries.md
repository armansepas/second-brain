---
type: concept
status: draft
sources: ["[[src 2026-11-29 project-architectures docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [dependency rule, dependency inversion, module boundaries, public API, composition root, dependency-cruiser]
tags: [architecture, dependencies, boundaries]
---

# Project Architectures Dependency Direction and Boundaries

> [!abstract] In one breath
> An architecture is mostly **which arrows are allowed** between modules. Point source-code dependencies at the stable business rules, cross a module only through its public API, wire concrete pieces in one place, and let a tool fail CI when an arrow points the wrong way.

## The story

In the job board API, `apply-to-job.ts` imports `pg` and runs SQL. The rule "you can't apply to a closed job" is now welded to Postgres.
A teammate in the `jobs` module renames a column, and the hiring tests break. Nobody decided that hiring depends on the jobs table; it just happened, one import at a time.

## The picture: control flow vs source dependency

```mermaid
flowchart TB
  subgraph outside["Outside (details)"]
    HTTP["adapters/http.ts<br/>Hono route"]
    PG["adapters/postgres-application-repository.ts"]
  end
  subgraph inside["Inside (policy)"]
    UC["use-cases/apply-to-job.ts"]
    PORT["use-cases/ports.ts<br/>ApplicationRepository"]
    DOM["domain/application.ts"]
  end
  HTTP -->|imports| UC
  UC -->|imports| PORT
  UC -->|imports| DOM
  PG -->|implements| PORT
```
*At runtime the use case calls Postgres, but in the source code Postgres points at the use case's interface. Every arrow points inward.*[^1]

## How it works

### 1. Dependencies point at what changes least
Martin's Dependency Rule: "source code dependencies can only point inwards. Nothing in an inner circle can know anything at all about something in an outer circle."[^1]
The inner circle is the business rule (a job must be open). The outer circle is the detail (Hono, `pg`), which changes more often.

### 2. Invert the arrow with an interface the inside owns
The **Dependency Inversion Principle** (as Cockburn quotes Martin): "High-level modules should not depend on low-level modules. Both should depend on abstractions."[^2]
In practice the use case declares the interface it needs (a *port*), and the database code implements it.

**Pattern**
```ts
// inside: declares what it needs, named by purpose
export interface ApplicationRepository { save(a: Application): Promise<void> }
// outside: implements it, imports the inside
export function postgresApplicationRepository(pool: pg.Pool): ApplicationRepository { /* SQL */ }
```

**In the job board** (`src/modules/hiring/use-cases/ports.ts`)
```ts
// Ports: interfaces OWNED by the inside, named by purpose, not by technology.
export interface ApplicationRepository {
  exists(jobId: string, userId: string): Promise<boolean>
  save(application: Application): Promise<void>
}
```

### 3. Cross a module only through its public API
A **module** is a folder of code with one job, such as `jobs` or `hiring`. Its **public API** is the one file (`index.ts`) others may import.
FSD calls it "a *contract* between a group of modules, like a slice, and the code that uses it".[^3] Shopify's modules each got "a clean dedicated interface … through a public API and took exclusive ownership of its associated data".[^4]

```ts
// src/modules/jobs/index.ts: the only door into "jobs"
export type { Job, JobStatus } from './domain/job.ts'
export { canReceiveApplications } from './domain/job.ts'
export { inMemoryJobCatalog } from './adapters/in-memory-job-catalog.ts'
export { postgresJobCatalog } from './adapters/postgres-job-catalog.ts'
```
Name each export. FSD labels `export *` "BAD CODE", because it leaks internals and hides the real interface.[^3]

### 4. Wire concrete pieces in one place: the composition root
> [!ai] Added context, not from a source
> The **composition root** is the single file that picks real adapters and passes them into use cases. It is the only file allowed to import from every module. The name comes from Mark Seemann's writing on dependency injection, not from the sources here.

```ts
// src/composition-root.ts
const catalog = pool ? postgresJobCatalog(pool) : inMemoryJobCatalog(opts.seedJobs)
// Hiring's JobDirectory port, implemented with the jobs module's public API.
const jobs: JobDirectory = {
  async find(jobId) {
    const job = await catalog.findById(jobId)
    return job ? { id: job.id, acceptsApplications: canReceiveApplications(job) } : null
  },
}
```
*Why here and not in `hiring`:* if hiring imported `jobs` itself, the two modules would be coupled. Here hiring only knows its own `JobDirectory` port.

### 5. Enforce the arrows with a tool
Fowler on monoliths: "in practice it seems too easy for module boundaries to be breached and monoliths to get tangled as well as large."[^5]
A rule that only lives in a wiki will be broken. *dependency-cruiser* (*no topic yet*) checks imports against rules in CI.

```js
// .dependency-cruiser.cjs (excerpt)
{
  name: 'domain-is-pure',
  from: { path: '^src/modules/[^/]+/domain/' },
  to: { pathNot: '^src/modules/[^/]+/domain/' },   // domain imports only domain
},
{
  name: 'modules-via-public-api',
  from: { path: '^src/modules/([^/]+)/' },
  // $1 = "my own module"; anything else must be another module's index.ts
  to: { path: '^src/modules/([^/]+)/.+', pathNot: ['^src/modules/$1/', '^src/modules/[^/]+/index\\.ts$'] },
},
```
A file in `hiring/domain/` that imports `hono` and `jobs/domain/job.ts` gets two errors:
```text
error modules-via-public-api: src/modules/hiring/domain/bad.ts → src/modules/jobs/domain/job.ts
error domain-is-pure: src/modules/hiring/domain/bad.ts → node_modules/hono/dist/cjs/index.js
```
For the frontend, FSD's own linter (Steiger) does the same job; see [[Project Architectures Feature-Sliced Design]].

### 6. Boundaries follow teams (Conway's Law)
"Any organization that designs a system … will produce a design whose structure is a copy of the organization's communication structure."[^6]
Fowler adds: "A dozen or two people can have deep and informal communications, so Conways Law indicates they will create a monolith."[^6] Draw module lines where team lines are, or will be.

## Real implementation

> [!example]- `.dependency-cruiser.cjs`: all four rules
> ```js
> /** Architecture rules as code: CI fails when an arrow points the wrong way. */
> module.exports = {
>   forbidden: [
>     {
>       name: 'domain-is-pure',
>       comment: 'domain/ may only import other domain/ files: no frameworks, no adapters',
>       severity: 'error',
>       from: { path: '^src/modules/[^/]+/domain/' },
>       to: { pathNot: '^src/modules/[^/]+/domain/' },
>     },
>     {
>       name: 'use-cases-ignore-adapters',
>       comment: 'use cases talk to ports, never to concrete adapters or drivers',
>       severity: 'error',
>       from: { path: '^src/modules/[^/]+/use-cases/' },
>       to: { path: ['^src/modules/[^/]+/adapters/', '^node_modules/(hono|pg)/'] },
>     },
>     {
>       name: 'modules-via-public-api',
>       comment: 'another module is reached only through its index.ts',
>       severity: 'error',
>       from: { path: '^src/modules/([^/]+)/' },
>       to: { path: '^src/modules/([^/]+)/.+', pathNot: ['^src/modules/$1/', '^src/modules/[^/]+/index\\.ts$'] },
>     },
>     { name: 'no-circular', severity: 'error', from: {}, to: { circular: true } },
>   ],
>   options: {
>     doNotFollow: { path: 'node_modules' },
>     tsConfig: { fileName: 'tsconfig.json' },
>     tsPreCompilationDeps: true,
>   },
> }
> ```

## Gotchas

> [!warning] dependency-cruiser and TypeScript 7.0 (as of 2026-11, v18.9.0)
> With only `typescript@7.0.2` installed it cruises **0 modules** and prints `typescript@7.0 is not supported as its API lacks what dependency-cruiser needs`. Its message suggests `typescript@^6` or `^7.1`. Fix used here: `typescript@6.0.3` as the `typescript` package, plus `ts7@npm:typescript@7.0.2` for type-checking.

> [!warning] Barrel files can create cycles
> An `index.ts` that a file inside the same slice imports back (`import … from '../'`) is a circular import. Inside a module, use relative paths to the real file; use `index.ts` only from outside.[^3]

> [!ai] Verified (2026-11-29, TypeScript 7.0.2, dependency-cruiser 18.9.0, Node 24.22.3)
> The `hiring` and `jobs` modules type-check under `strict`. `depcruise` reported `no dependency violations found (25 modules, 45 dependencies cruised)`. Planting the bad files produced exactly the errors shown above, including `use-cases-ignore-adapters` for a use case that imported the Postgres adapter.

## Check yourself

> [!question]- At runtime the use case calls Postgres. Why does the source arrow point the other way?
> The use case calls an interface it owns (`ApplicationRepository`); the Postgres adapter imports and implements that interface. Control flows out, the dependency points in.

> [!question]- Why does hiring declare its own `JobDirectory` port instead of importing the jobs module?
> So hiring doesn't depend on jobs' internals or even its public API. Only the composition root knows both, and either module can change without breaking the other.

> [!question]- What's the cheapest way to stop boundaries eroding?
> Encode them as lint rules (dependency-cruiser, Steiger) that fail CI.

## Related

[[Project Architectures Hexagonal Ports and Adapters]] · [[Project Architectures Clean Architecture]] · [[Project Architectures Monolith vs Microservices vs Serverless]] · [[TypeScript Modules]] · [[Code Quality CI]] · [[_Code Quality|Code Quality]]

[^1]: [[src 2026-11-29 project-architectures docs]]: Martin, "The Dependency Rule" and "Crossing boundaries".
[^2]: [[src 2026-11-29 project-architectures docs]]: Cockburn, "Related Patterns → Dependency Inversion".
[^3]: [[src 2026-11-29 project-architectures docs]]: FSD, "Public API" and "Issues with index files".
[^4]: [[src 2026-11-29 project-architectures docs]]: Shopify, "Componentization".
[^5]: [[src 2026-11-29 project-architectures docs]]: Fowler, "Microservice Premium".
[^6]: [[src 2026-11-29 project-architectures docs]]: Fowler, "Conway's Law".

> [!lesson-nav] Project Architectures · 2 of 12
> [[Project Architectures Overview|← Previous]] · [[_Project Architectures|Topic map]] · [[Project Architectures Layered Architecture|Next → Layered Architecture]]
