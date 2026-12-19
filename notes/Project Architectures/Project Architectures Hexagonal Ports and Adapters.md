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
aliases: [hexagonal architecture, ports and adapters, driving adapter, driven adapter, primary port, secondary port]
tags: [architecture, hexagonal, testing]
---

# Project Architectures Hexagonal Ports and Adapters

> [!abstract] In one breath
> Put the application **inside** and everything else (UI, HTTP, database, tests, email) **outside**. The inside talks through *ports*, which are interfaces named by purpose; each outside technology plugs in through an *adapter*. Then the app runs, and is tested, with no UI and no database at all.

## The story

The job board's apply flow must work from the web form, from a mobile app later, and from a test suite that runs in milliseconds.
The database schema is still moving, and the Postgres box is shared with three other teams.
You want to write and test the "apply" rules **today**, without waiting for either side.

## The picture

```mermaid
flowchart LR
  subgraph driving["Driving side: they call us"]
    WEB["Hono HTTP adapter"]
    TEST["node:test suite"]
  end
  subgraph app["The application (inside)"]
    UC["applyToJob use case"]
    DOM["decideApplication rule"]
  end
  subgraph driven["Driven side: we call them"]
    MEM["in-memory repository"]
    PG["Postgres repository"]
    CAT["jobs module catalog"]
  end
  WEB --> UC
  TEST --> UC
  UC --> DOM
  UC -->|"port: ApplicationRepository"| MEM
  UC -->|"port: ApplicationRepository"| PG
  UC -->|"port: JobDirectory"| CAT
```
*Two adapters fit the same port. Swapping in-memory for Postgres changes nothing inside the app.*[^1]

## How it works

### 1. Inside vs outside, not top vs bottom
Cockburn's intent: "Allow an application to equally be driven by users, programs, automated test or batch scripts, and to be developed and tested in isolation from its eventual run-time devices and databases."[^1]
"The rule to obey is that code pertaining to the _inside_ part should not leak into the _outside_ part."[^1] The six sides mean nothing; the hexagon just leaves "room to insert ports and adapters as they need".[^1]

### 2. A port is a purposeful conversation
"A port identifies a purposeful conversation. There will typically be multiple adapters for any one port".[^1]
Name ports by **what** they're for (`ApplicationRepository`, `JobDirectory`, `Clock`), never by technology (`PostgresClient`).

**Pattern**
```ts
// The inside declares the port...
interface RateRepository { getRate(amount: number): number }
// ...the app receives an adapter, not a concrete DB
const discounter = new Discounter(mockRateRepository)
```
*(Cockburn's own sample is a Java discount calculator that takes a `RateRepository` in its constructor.)*[^1]

**In the job board** (`src/modules/hiring/use-cases/apply-to-job.ts`)
```ts
// Use case: orchestrates ports + domain rule. Dependencies come in as arguments.
export function makeApplyToJob(deps: {
  jobs: JobDirectory
  applications: ApplicationRepository
  clock: Clock
  newId: () => string
}): ApplyToJob {
  return async (cmd) => {
    const job = await deps.jobs.find(cmd.jobId)
    const alreadyApplied = job ? await deps.applications.exists(cmd.jobId, cmd.userId) : false
    const error = decideApplication({ job, alreadyApplied })
    if (error) return { ok: false, error }   // a plain result, not an HTTP status
    // …build the Application, save it, return { ok: true, application }
  }
}
```
*Why a factory and not a class:* a function that closes over `deps` is the smallest TypeScript shape for "inject the adapters". A class with a constructor works the same way.

### 3. Two kinds of adapter: driving and driven
"_primary_ and _secondary_ … They could be also called _driving_ adapters and _driven_ adapters."[^1]
A **driving** (primary) adapter starts the conversation: HTTP, CLI, tests. A **driven** (secondary) adapter is called by the app: DB, email, clock.

```ts
// src/modules/hiring/adapters/http.ts: a DRIVING adapter
const result = await applyToJob({ jobId: c.req.param('jobId'), userId, personal: parsed.data })
if (!result.ok) {
  // Domain errors map to HTTP here, so the domain never mentions status codes.
  return c.json({ error: result.error }, result.error === 'JOB_NOT_FOUND' ? 404 : 409)
}
return c.json(result.application, 201)
```

### 4. The in-memory adapter is a first-class citizen
Cockburn's "most importantly" adapter is "an adapter to a "mock" database, one that sits in memory".[^1]

```ts
// src/modules/hiring/adapters/in-memory-application-repository.ts
export function inMemoryApplicationRepository(): ApplicationRepository & { all(): Application[] } {
  const rows: Application[] = []
  return {
    async exists(jobId, userId) { return rows.some((a) => a.jobId === jobId && a.userId === userId) },
    async save(application) { rows.push(application) },
    all: () => [...rows],
  }
}
```

### 5. One contract test, every adapter
> [!ai] Added context, not from a source
> If two adapters fit one port, they must behave the same. Write the port's expectations once and run them against each adapter. This is a common practice, not something Cockburn's article prescribes.

```ts
// test/contract.ts: called once with the in-memory repo, once with Postgres
export function applicationRepositoryContract(name: string, make: () => Promise<ApplicationRepository>) {
  test(`${name}: save then exists`, async () => {
    const repo = await make()
    assert.equal(await repo.exists('job-open', 'u1'), false)
    await repo.save({ /* …an Application for job-open / u1… */ })
    assert.equal(await repo.exists('job-open', 'u1'), true)
  })
}
```

### 6. Build in Cockburn's order
His suggested sequence: test harness + mock DB, then add the GUI on the mock DB, then integration tests on a real DB, then real use.[^1]
For the job board: `node:test` + in-memory → Hono route on in-memory → Postgres adapter + contract test → deploy.

## How many ports?

"At the one extreme, every use case could be given its own port … Neither extreme appears optimal." Cockburn favours "a small number, two, three or four ports".[^1]
The hiring module has three driven ports (`JobDirectory`, `ApplicationRepository`, `Clock`) and one driving use case.

## Real implementation

> [!example]- Folder layout of one hexagonal module
> ```text
> src/modules/hiring/
> ├─ domain/
> │  └─ application.ts         # entity + decideApplication rule (pure TS)
> ├─ use-cases/
> │  ├─ ports.ts               # JobDirectory, ApplicationRepository, Clock
> │  └─ apply-to-job.ts        # makeApplyToJob(deps)
> ├─ adapters/
> │  ├─ http.ts                # driving: Hono route + Zod body check
> │  ├─ in-memory-application-repository.ts   # driven
> │  └─ postgres-application-repository.ts    # driven
> └─ index.ts                  # public API of the module
> ```

> [!example]- `src/modules/hiring/adapters/postgres-application-repository.ts`
> ```ts
> import type pg from 'pg'
> import type { ApplicationRepository } from '../use-cases/ports.ts'
>
> // Same port, real database. Swapping it changes no line in domain/ or use-cases/.
> export function postgresApplicationRepository(pool: pg.Pool): ApplicationRepository {
>   return {
>     async exists(jobId, userId) {
>       const { rowCount } = await pool.query(
>         'select 1 from applications where job_id = $1 and user_id = $2',
>         [jobId, userId],
>       )
>       return (rowCount ?? 0) > 0
>     },
>     async save(a) {
>       await pool.query(
>         `insert into applications (id, job_id, user_id, name, email, portfolio_url, status, created_at)
>          values ($1, $2, $3, $4, $5, $6, $7, $8)`,
>         [a.id, a.jobId, a.userId, a.personal.name, a.personal.email, a.personal.portfolioUrl ?? null, a.status, a.createdAt],
>       )
>     },
>   }
> }
> ```

## Gotchas

> [!ai] Gotcha: ports shaped like the database (added context, not from a source)
> A port called `insertApplicationRow(row)` just moves SQL thinking inside. Shape ports around what the use case needs (`exists`, `save`), in domain types.

> [!warning] One port per table
> That is layering with extra files. Cockburn's ports are purposes ("the subscriber database", "the administrator"), and there are usually two to four.[^1]

> [!ai] Verified (2026-11-29, TypeScript 7.0.2, Node 24.22.3 `node --test`, Hono 4.13.23, zod 4.6.7, pg 8.23.1, PostgreSQL 19.0)
> The use case ran with in-memory adapters and no DB: apply → `ok`; again → `ALREADY_APPLIED`; unknown job → `JOB_NOT_FOUND`. The Hono adapter returned 201, 409, 409 (closed job), 404 and 400 (bad body). The same contract test passed against the in-memory and the Postgres repository. The full app, rewired to Postgres in the composition root, returned 201 and `JOB_NOT_OPEN`.

## Check yourself

> [!question]- Is the test suite a driving or a driven adapter?
> Driving: it calls the application, the same way the HTTP route does.

> [!question]- Where does "409 Conflict" live, and why not in the use case?
> In the HTTP adapter. The use case returns `ALREADY_APPLIED`; a CLI or queue consumer would map it differently.

> [!question]- What's Cockburn's single biggest benefit of the pattern?
> "the ability to run the application in a fully isolated mode": no UI, no database, still testable.

## Related

[[Project Architectures Dependency Direction and Boundaries]] · [[Project Architectures Clean Architecture]] · [[Project Architectures Layered Architecture]] · [[TypeScript Unions and Narrowing]] · [[_Hono|Hono]] · [[_PostgreSQL|PostgreSQL]] · [[_Zod|Zod]]

[^1]: [[src 2026-11-29 project-architectures docs]]: Cockburn, "Intent", "Nature of the Solution", "Structure", "Sample Code", "Application Notes".

> [!lesson-nav] Project Architectures · 4 of 12
> [[Project Architectures Layered Architecture|← Previous]] · [[_Project Architectures|Topic map]] · [[Project Architectures Clean Architecture|Next → Clean Architecture]]
