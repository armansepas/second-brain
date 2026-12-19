---
type: howto
status: draft
sources: ["[[src 2026-11-29 project-architectures docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [Next.js folder structure, Hono folder structure, job board folder layout, route groups, private folders]
tags: [architecture, folders, nextjs, hono, example]
---

# Project Architectures Folder Structures for Next.js and Hono

> [!abstract] In one breath
> Concrete, tested folder trees for the job board's two apps. **`apps/web`** (Next.js 16.4) comes in two sizes: route-colocated for small apps, Feature-Sliced Design for bigger ones. **`apps/api`** (Hono 4.13) is a modular monolith whose modules are hexagonal inside, with simple reads as vertical slices.

## The story

The previous notes each explained one idea. Now you open an empty `job-board/` repo and need to decide where the first ten files go, in both apps, on day one.
These trees are the answer, and each one was built and run.

## The picture: how the two apps meet

```mermaid
flowchart TB
  subgraph web["apps/web (Next.js)"]
    ROUTES["app/ routes"] --> PAGES["src/_pages"]
    PAGES --> FE["features · entities"]
    FE --> SH["shared/api"]
  end
  subgraph api["apps/api (Hono)"]
    MAIN["main.ts"] --> ROOT["composition-root.ts"]
    ROOT --> MOD["modules/hiring · modules/jobs"]
  end
  SH -->|"HTTP"| MOD
  VAL["packages/validators"] -.-> FE
  VAL -.-> MOD
```
*The two apps share only the wire contract (`packages/validators`), never internal code.*

## The web app (`apps/web`)

### Option A: route-colocated (small app)
Next.js "is **unopinionated** about how you organize and colocate your project files", and lists three strategies: files outside `app`, in top-level folders inside `app`, or "Split project files by feature or route".[^1] This is the third.

```text
src/
├─ app/
│  ├─ layout.tsx
│  ├─ (marketing)/about/page.tsx          # → /about
│  ├─ (candidate)/
│  │  ├─ layout.tsx                       # layout for candidate routes only
│  │  └─ jobs/
│  │     ├─ page.tsx                      # → /jobs
│  │     ├─ _lib/jobs.ts                  # private: data access for jobs routes
│  │     └─ [id]/
│  │        ├─ page.tsx                   # → /jobs/:id
│  │        └─ _components/apply-button.tsx
│  └─ (employer)/dashboard/page.tsx       # → /dashboard
├─ components/ui/button.tsx               # shared across routes
└─ lib/                                   # shared helpers
```
- **`(group)`** folders organize routes "without affecting the URL path" and can give a subset of routes its own layout.[^1]
- **`_folder`** folders are private: "opting the folder and all its subfolders out of routing".[^1]
- Even without `_`, "a route is **not publicly accessible** until a `page.js` or `route.js` file is added".[^1] The underscore makes the intent explicit.

```tsx
// src/app/(candidate)/layout.tsx
// A layout only for candidate routes; the (candidate) group adds nothing to the URL.
export default function CandidateLayout({ children }: { children: ReactNode }) {
  return <div className="candidate-shell">{children}</div>
}
```

### Option B: Feature-Sliced Design (growing app)
Next's `app/` holds only routing files. Everything else lives in FSD layers under `src/`, with `_app` and `_pages` renamed as FSD's Next.js guide requires.[^2]

```text
app/                                  # Next.js routing only
├─ layout.tsx
├─ page.tsx                           # export { JobListPage as default } from '@/_pages/job-list'
└─ jobs/[id]/page.tsx                 # export { JobDetailPage as default } from '@/_pages/job-detail'
src/
├─ _pages/
│  ├─ job-list/   { index.ts, ui/job-list-page.tsx, api/get-open-jobs.ts }
│  └─ job-detail/ { index.ts, ui/job-detail-page.tsx }
├─ features/save-job/ { index.ts, ui/save-job-button.tsx, model/use-saved-jobs.ts }
├─ entities/job/      { index.ts, ui/job-card.tsx, model/job.ts }
└─ shared/
   ├─ ui/   { index.ts, button.tsx }
   ├─ api/  { index.ts, jobs-api.ts }    # client for apps/api (stubbed here)
   └─ lib/  { index.ts, format-money.ts }
```
Why each layer exists is in [[Project Architectures Feature-Sliced Design]].

| Pick A when | Pick B when |
|---|---|
| under ~15 routes, 1–3 devs | many routes share entities and features |
| most code is used by one route | you want a linter to enforce the structure |

> [!ai] Added context, not from a source
> The ~15 routes and team-size thresholds are my rule of thumb, not from Next.js or FSD. Next's own advice is to "choose a strategy that works for you and your team and be consistent across the project".[^1]

## The API (`apps/api`)

```text
src/
├─ main.ts                      # read env, buildApp(), serve(): nothing else
├─ composition-root.ts          # picks adapters, wires use cases, mounts routes
├─ modules/                     # one folder per bounded context
│  ├─ jobs/
│  │  ├─ domain/      job.ts · salary-range.ts
│  │  ├─ adapters/    in-memory-job-catalog.ts · postgres-job-catalog.ts
│  │  └─ index.ts     # public API
│  └─ hiring/
│     ├─ domain/      application.ts
│     ├─ use-cases/   ports.ts · apply-to-job.ts
│     ├─ adapters/    http.ts · in-memory-… · postgres-…
│     └─ index.ts
└─ slices/                      # simple reads/writes with no rich rules
   ├─ search-jobs.ts
   ├─ close-job.ts
   └─ index.ts                  # mounts slices with app.route()
test/
├─ contract.ts                  # one contract, run against every repository adapter
├─ domain.test.ts · use-case.test.ts · http.test.ts · postgres.test.ts
```
- **`modules/`** is the modular monolith: each module has a public `index.ts` (see [[Project Architectures Monolith vs Microservices vs Serverless]]).
- **Inside `hiring/`**, the hexagonal split: `domain/` and `use-cases/` know nothing of Hono or `pg` ([[Project Architectures Hexagonal Ports and Adapters]]).
- **`slices/`** hold requests that are just a query; giving them ports would be ceremony ([[Project Architectures Feature Folders and Vertical Slices]]).
- **Routes are Hono sub-apps** mounted with `app.route()`, the pattern Hono's docs recommend over Rails-style controllers.[^3]

```ts
// src/main.ts
// Entry point: read config, build, serve. Nothing else.
const { app } = buildApp({ databaseUrl: process.env.DATABASE_URL })
serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 3001) })
```

## Real implementation

> [!example]- `apps/api/src/composition-root.ts`
> ```ts
> import { randomUUID } from 'node:crypto'
> import { Hono } from 'hono'
> import pg from 'pg'
> import {
>   hiringRoutes, inMemoryApplicationRepository, makeApplyToJob, postgresApplicationRepository,
>   type JobDirectory,
> } from './modules/hiring/index.ts'
> import { canReceiveApplications, inMemoryJobCatalog, postgresJobCatalog, type Job } from './modules/jobs/index.ts'
>
> // The composition root: the ONE place that knows every concrete adapter.
> export function buildApp(opts: { databaseUrl?: string; seedJobs?: Job[] } = {}) {
>   const pool = opts.databaseUrl ? new pg.Pool({ connectionString: opts.databaseUrl }) : null
>   const catalog = pool ? postgresJobCatalog(pool) : inMemoryJobCatalog(opts.seedJobs)
>
>   // Hiring's JobDirectory port, implemented with the jobs module's public API.
>   const jobs: JobDirectory = {
>     async find(jobId) {
>       const job = await catalog.findById(jobId)
>       return job ? { id: job.id, acceptsApplications: canReceiveApplications(job) } : null
>     },
>   }
>   const applications = pool ? postgresApplicationRepository(pool) : inMemoryApplicationRepository()
>
>   const applyToJob = makeApplyToJob({ jobs, applications, clock: { now: () => new Date() }, newId: randomUUID })
>   const app = new Hono().route('/', hiringRoutes(applyToJob))
>   return { app, close: async () => { await pool?.end() } }
> }
> ```

> [!example]- `apps/api/src/modules/hiring/adapters/http.ts`
> ```ts
> import { Hono } from 'hono'
> import { z } from 'zod'
> import type { ApplyToJob } from '../use-cases/apply-to-job.ts'
>
> // The same rules packages/validators would share with the web form.
> const applyBody = z.object({
>   name: z.string().min(1),
>   email: z.email(),
>   portfolioUrl: z.url().optional(),
> })
>
> // Primary (driving) adapter: turns HTTP into a use-case call and back.
> export function hiringRoutes(applyToJob: ApplyToJob) {
>   return new Hono().post('/jobs/:jobId/applications', async (c) => {
>     const parsed = applyBody.safeParse(await c.req.json().catch(() => null))
>     if (!parsed.success) return c.json({ error: 'INVALID_BODY' }, 400)
>
>     // Auth is another slice's job; a header stands in for the session here.
>     const userId = c.req.header('x-user-id')
>     if (!userId) return c.json({ error: 'UNAUTHENTICATED' }, 401)
>
>     const result = await applyToJob({ jobId: c.req.param('jobId'), userId, personal: parsed.data })
>     if (!result.ok) {
>       // Domain errors map to HTTP here, so the domain never mentions status codes.
>       return c.json({ error: result.error }, result.error === 'JOB_NOT_FOUND' ? 404 : 409)
>     }
>     return c.json(result.application, 201)
>   })
> }
> ```

## Gotchas

> [!ai] Gotcha: Node type stripping needs real file extensions (as of Node 24, from my setup, not a source)
> The API runs `.ts` files directly with `node --test`, so relative imports say `./apply-to-job.ts`. The scratch project used `allowImportingTsExtensions` and `erasableSyntaxOnly` in `tsconfig.json`; the second one forbids TS-only syntax such as enums and constructor parameter properties. The Next app uses a bundler, so it imports without extensions.

> [!warning] `"type": "commonjs"` breaks the Next build (seen 2026-11-29, Next.js 16.4.6)
> A fresh `npm init -y` wrote `"type": "commonjs"`, and `next build` failed with "Specified module format (CommonJs) is not matching the module format of the source code". Removing the field fixed it; `"type": "module"` also builds.

> [!ai] Verified (2026-11-29, Next.js 16.4.6, React 19.3.1, Hono 4.13.23, zod 4.6.7, pg 8.23.1, PostgreSQL 19.0, TypeScript 7.0.2, Node 24.22.3)
> **Option A** built with routes `/about`, `/dashboard`, `/jobs` and `/jobs/[id]`: the `(groups)` added nothing to the URL and `_lib` / `_components` produced no routes. **Option B** built (`/` static, `/jobs/[id]` dynamic) and passed Steiger. **The API**: 9 `node --test` tests passed (domain, use case, HTTP, the Postgres contract, the layered and slice variants), and dependency-cruiser found 0 violations. Not tested: auth, real deployment, the web app calling the real API.

## Check yourself

> [!question]- In Option A, what URL does `src/app/(candidate)/jobs/[id]/page.tsx` serve?
> `/jobs/:id`. The `(candidate)` group is not part of the URL.

> [!question]- Why does `apps/api` have both `modules/` and `slices/`?
> Modules hold business rules worth isolating (hexagonal inside). Slices hold requests that are just a query or a single update, where ports would add files and no safety.

## Related

[[Project Architectures Feature-Sliced Design]] · [[Project Architectures Hexagonal Ports and Adapters]] · [[Project Architectures Monorepo vs Polyrepo]] · [[_Next.js|Next.js]] · [[_Hono|Hono]] · [[_Job Board|Job Board]] · [[TanStack Form Project Structure]]

[^1]: [[src 2026-11-29 project-architectures docs]]: Next.js docs, "Project structure and organization → Organizing your project" and "Examples".
[^2]: [[src 2026-11-29 project-architectures docs]]: FSD, "Usage with Next.js".
[^3]: [[src 2026-11-29 project-architectures docs]]: Hono docs, "Best Practices → Building a larger application".

> [!lesson-nav] Project Architectures · 11 of 12
> [[Project Architectures Monorepo vs Polyrepo|← Previous]] · [[_Project Architectures|Topic map]] · [[Project Architectures Choosing an Architecture|Next → Choosing an Architecture]]
