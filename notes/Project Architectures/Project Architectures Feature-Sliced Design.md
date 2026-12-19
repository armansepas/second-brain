---
type: concept
status: draft
sources: ["[[src 2026-11-29 project-architectures docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid]
aliases: [FSD, Feature-Sliced Design, layers slices segments, Steiger]
tags: [architecture, frontend, fsd, nextjs, react]
---

# Project Architectures Feature-Sliced Design

> [!abstract] In one breath
> Feature-Sliced Design (FSD, methodology v2.1 as of 2026-11) is a standard folder structure for **frontend apps**: **layers** (app → pages → widgets → features → entities → shared), split into business **slices**, split into technical **segments**. A file may import only from layers strictly below it, and only through a slice's public API.

## The story

The job board's web app has `components/` with 90 files. `JobCard` imports `SaveJobButton`, which imports `useJobs`, which imports `JobCard` for a preview.
Nobody can say what's safe to delete, and new people put files wherever the last person did.
FSD gives every file one obvious home and makes the forbidden imports detectable by a linter.

## The picture

```mermaid
flowchart TB
  APP["app · routing, providers, global styles"] --> PAGES["pages · job-list, job-detail"]
  PAGES --> WIDGETS["widgets · big self-contained UI blocks"]
  WIDGETS --> FEATURES["features · save-job, apply-to-job"]
  FEATURES --> ENTITIES["entities · job, company, user"]
  ENTITIES --> SHARED["shared · ui, api, lib, config"]
```
*Arrows are allowed imports. A layer may use anything below it, never above, never a sibling slice on the same layer.*[^1]

## How it works

### 1. Layers: how much a module is allowed to know
FSD has seven layers, "from top to bottom": App, Processes (deprecated), Pages, Widgets, Features, Entities, Shared.[^1]

| Layer | FSD's definition | In the job board |
|---|---|---|
| App | "everything that makes the app run — routing, entrypoints, global styles, providers" | providers, root layout |
| Pages | "full pages or large parts of a page in nested routing" | `job-list`, `job-detail` |
| Widgets | "large self-contained chunks of functionality or UI" | a job search panel (not needed yet) |
| Features | "*reused* implementations of entire product features" | `save-job` |
| Entities | "business entities that the project works with" | `job` |
| Shared | "reusable functionality … detached from the specifics of the project/business" | `ui/button`, `api/jobs-api`, `lib/format-money` |

[^1]
"You don't have to use every layer … most frontend projects will have at least the Shared, Pages, and App layers."[^2]

### 2. Slices and segments
**Slices** split a layer by business domain (`entities/job`, `features/save-job`). "Slices cannot use other slices on the same layer".[^1]
**Segments** split a slice by purpose: `ui`, `api`, `model`, `lib`, `config`.[^1] App and Shared have segments but no slices.

```text
src/entities/job/
├─ model/job.ts        # the frontend's Job type + toJob(dto)
├─ ui/job-card.tsx     # how a job looks
└─ index.ts            # public API: JobCard, toJob, Job
```

### 3. The import rule
"*A module (file) in a slice can only import other slices when they are located on layers strictly below.*"[^2]

**Pattern:** the upper layer composes; lower layers expose slots.
FSD: "compose them at a higher level (`pages` / `app`). This approach uses **Inversion of Control (IoC)** patterns".[^3]

**In the job board**: `JobCard` (entity) must not import `SaveJobButton` (feature). It takes a slot instead:
```tsx
// src/entities/job/ui/job-card.tsx
// `actions` is a slot: the page plugs features in, so the entity never imports a feature.
export function JobCard({ job, actions }: { job: Job; actions?: ReactNode }) {
  return (
    <article>
      <h2><a href={`/jobs/${job.id}`}>{job.title}</a></h2>
      {/* …salary line… */}
      {actions}
    </article>
  )
}
```
```tsx
// src/_pages/job-list/ui/job-list-page.tsx
// The page composes entity + feature: the layer above wires the layers below.
{jobs.map((job) => <JobCard key={job.id} job={job} actions={<SaveJobButton jobId={job.id} />} />)}
```

### 4. Public API: one `index.ts` per slice
A public API is "a *contract* between a group of modules, like a slice, and the code that uses it".[^4] Export by name: "Only the necessary parts of the slice should be exposed".[^4]

```ts
// src/entities/job/index.ts
// Public API: the only door into this slice.
export { JobCard } from './ui/job-card'
export { toJob, type Job } from './model/job'
```
When entities really reference each other, FSD's `@x` notation (`entities/A/@x/B.ts`) is a public API just for B. "only use this notation on the Entities layer".[^4]

### 5. v2.1: pages first
"In v2.1, we recommend starting with pages, and possibly even stopping there."[^5] Keep code in the page until a second page needs it, then move it down.
Here `get-open-jobs.ts` stays in `_pages/job-list/api/` (one user). `entities/job` and `features/save-job` exist because **both** pages use them.

### 6. With Next.js: rename to `_app` and `_pages`
"To avoid conflicts, rename **both** `app` and `pages` FSD layers to `_app` and `_pages`, regardless of which router you use."[^6] Next's own `app/` folder then holds only route files that re-export pages:

```tsx
// app/jobs/[id]/page.tsx: routing file only
export { JobDetailPage as default } from '@/_pages/job-detail'
```
The full tree is in [[Project Architectures Folder Structures for Next.js and Hono]].

### 7. Check it with Steiger
FSD ships a linter, Steiger (*no topic yet*). Planted violations produced:
```text
✘ Forbidden import from higher layer "features".                                    (entity → feature)
✘ Forbidden sidestep of public API when importing from "@/entities/job/model/job".  (deep import)
```

## Use it when / skip it when

FSD "is right for your project if: You're doing **frontend** … You're building an **application**, not a library".[^7]

| Use it when | Skip it when |
|---|---|
| a growing React/Next app with several people | a small app with a handful of pages |
| onboarding needs one predictable structure | a component library (FSD is for apps) |
| the current structure is "causing trouble"[^7] | "If the current architecture works, maybe it's not worth changing."[^7] |
| — | backend code: "FSD is primarily intended for frontends"[^6] |

## Gotchas

> [!warning] Steiger flags `_pages` as a typo (as of 2026-11, steiger 0.10.0, @feature-sliced/steiger-plugin 0.8.2)
> FSD's Next.js guide says the `_pages` prefix "is also compatible with the official linter", but `fsd/typo-in-layer-name` reported `Layer "_pages" potentially contains a typo. Did you mean "pages"?`. Workaround used here: `{ rules: { 'fsd/typo-in-layer-name': 'off' } }` in `steiger.config.ts`. The other rules handle the prefix correctly.

> [!warning] Too many tiny entities and features
> v2.0 habits produce a slice for every button. Steiger's `insignificant-slice` rule flags slices used by only one page, and FSD suggests "merging that entity or feature into the page entirely".[^5]

> [!warning] Server-only code in a shared `index.ts`
> In the App Router, exporting server-only code from a slice's `index.ts` can pull it into the client bundle. FSD's fix: add `index.server.ts` for server-only exports.[^6]

> [!ai] Verified (2026-11-29, Next.js 16.4.6, React 19.3.1, TypeScript 7.0.2, steiger 0.10.0 + @feature-sliced/steiger-plugin 0.8.2)
> The job board tree (`app/` routes re-exporting `src/_pages/*`, plus `features/save-job`, `entities/job` and `shared/*`) passed `next build` with routes `/` (static) and `/jobs/[id]` (dynamic), and passed `tsc`. Steiger reported "No problems found!" with the typo rule off. Planting the two bad imports produced the two errors shown above.

## Check yourself

> [!question]- `JobCard` needs a "Save" button. Why can't it import `SaveJobButton`?
> `JobCard` is on entities and `SaveJobButton` on features, which is higher. The page passes the button in through a slot (`actions`).

> [!question]- A data loader is used by one page only. Where does it go in v2.1?
> In that page's slice (`_pages/job-list/api/`). Move it down only when a second consumer appears.

> [!question]- What's the difference between a slice and a segment?
> A slice splits a layer by business domain (`job`, `save-job`). A segment splits a slice by technical purpose (`ui`, `model`, `api`).

## Related

[[Project Architectures Feature Folders and Vertical Slices]] · [[Project Architectures Folder Structures for Next.js and Hono]] · [[Project Architectures Dependency Direction and Boundaries]] · [[_React|React]] · [[_Next.js|Next.js]]

[^1]: [[src 2026-11-29 project-architectures docs]]: FSD, "Overview → Concepts".
[^2]: [[src 2026-11-29 project-architectures docs]]: FSD, "Layers → Import rule on layers".
[^3]: [[src 2026-11-29 project-architectures docs]]: FSD, "Cross-imports".
[^4]: [[src 2026-11-29 project-architectures docs]]: FSD, "Public API".
[^5]: [[src 2026-11-29 project-architectures docs]]: FSD, "Migration from v2.0 to v2.1".
[^6]: [[src 2026-11-29 project-architectures docs]]: FSD, "Usage with Next.js".
[^7]: [[src 2026-11-29 project-architectures docs]]: FSD, "Overview → Is it right for me?".

> [!lesson-nav] Project Architectures · 8 of 12
> [[Project Architectures Feature Folders and Vertical Slices|← Previous]] · [[_Project Architectures|Topic map]] · [[Project Architectures Monolith vs Microservices vs Serverless|Next → Monolith vs Microservices vs Serverless]]
