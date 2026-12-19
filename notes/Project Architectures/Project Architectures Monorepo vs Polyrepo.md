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
aliases: [monorepo, polyrepo, workspaces, internal packages]
tags: [architecture, monorepo, turborepo, pnpm]
---

# Project Architectures Monorepo vs Polyrepo

> [!abstract] In one breath
> A **monorepo** keeps several distinct projects (apps and shared packages) in one repository with explicit relationships. A **polyrepo** setup gives each project its own repository. This decides how code is *shared and changed together*, not how it is deployed: a monorepo can ship many services, and a monolith can live in one of many repos.

## The story

The job board has a Next.js web app and a Hono API, and both validate an application with the same rules.
In two repos, the Zod schema is either copy-pasted (and drifts) or published as an npm package (version bump, publish, upgrade, twice per change).
Change a field in the API and the form breaks a week later, when someone finally upgrades.

## The picture

```mermaid
flowchart LR
  subgraph mono["Monorepo: job-board/"]
    WEB["apps/web"] --> VAL["packages/validators"]
    API["apps/api"] --> VAL
    API --> DB["packages/db"]
    WEB --> UI["packages/ui"]
  end
  subgraph poly["Polyrepo"]
    R1["repo: web"] -->|"npm install @x/validators@1.4"| R3["repo: validators<br/>published to a registry"]
    R2["repo: api"] -->|"npm install @x/validators@1.5"| R3
  end
```
*In the monorepo one commit can change the schema and both consumers. In the polyrepo the two apps can sit on different versions.*[^1]

## How it works

### 1. What counts as a monorepo
"A monorepo is a single repository containing multiple distinct projects, with well-defined relationships."[^1]
A single huge app in one repo is not one: "if a repository contains a massive application without division and encapsulation of discrete parts, it's just a big repo."[^1]

> [!warning] Vendor source
> monorepo.tools is written by Nx, which sells monorepo tooling. Its comparison is one-sided by design; the polyrepo strengths below are added to balance it.

### 2. Monorepo ≠ monolith
"A good monorepo is the opposite of monolithic!"[^1] The job board monorepo has two deployables (`apps/web`, `apps/api`) and several libraries, each with its own `package.json`.

### 3. The trade-off

| Monorepo strength (monorepo.tools) | Polyrepo strength |
|---|---|
| "Share code without publishing overhead" | teams get "**autonomy**": own libraries, release cadence, rules[^1] |
| "Atomic commits across projects" | access control and CI per repo *(ai)* |
| "Enforceable conventions at scale" | small clones and simple CI per repo *(ai)* |
| one place for AI agents to read the real code | a failing project can't block another's build *(ai)* |

[^1]
The monorepo.tools counterpoint to polyrepo autonomy: "isolation doesn't eliminate the need for integration. **It just delays it.**"[^1]

> [!ai] Added context, not from a source
> The rows marked *(ai)* are common polyrepo arguments, not from the sources. A monorepo needs a task runner with caching (Turborepo, Nx) once builds get slow; a polyrepo needs versioning discipline (semver, changelogs) for shared packages.

### 4. A JavaScript monorepo is package-manager workspaces
Turborepo's docs: "We recommend starting with splitting your packages into `apps/` for applications and services and `packages/` for everything else, like libraries and tooling."[^2]

**Pattern**
```yaml
# pnpm-workspace.yaml: every folder with a package.json under these globs is a package
packages:
  - "apps/*"
  - "packages/*"
```

**In the job board** (`packages/validators/package.json`)
```json
{
  "name": "@job-board/validators",
  "private": true,
  "type": "module",
  "exports": { "./application": "./src/application.ts" },
  "dependencies": { "zod": "4.6.7" }
}
```
`exports` names the entry points other packages may import, so it doubles as the package's public API. Turborepo recommends it over `main`.[^2]

```json
// apps/api/package.json: "workspace:*" = always the local copy, never the registry
"dependencies": { "@job-board/validators": "workspace:*" }
```
```ts
// apps/api/src/parse.test.ts
// Imported through the package's "exports" entry, never with ../../packages/...
import { applyBody } from '@job-board/validators/application'
```

### 5. Boundaries between packages
"If you ever find yourself writing `../` to get from one package to another, you likely have an opportunity to re-think your approach".[^2]
Packages are a hard version of the module boundaries in [[Project Architectures Dependency Direction and Boundaries]]: an import that isn't in `exports` simply fails to resolve.

## The job board's repo

The [[_Job Board|Job Board]] spec already fixes the shape:
```text
job-board/
├─ apps/web          # Next.js
├─ apps/api          # Hono on Node
├─ packages/db       # Drizzle schema + queries
├─ packages/validators
├─ packages/ui
├─ packages/config
├─ scripts/scrape    # Python, outside the TS build
└─ turbo.json
```
Task running and caching belong to [[_Turborepo|Turborepo]].

## Gotchas

> [!warning] Nested packages (as of 2026-11, turbo 2.11)
> "Turborepo does not support nested packages like `apps/**` or `packages/**`". To group, use globs like `packages/group/*` without a `packages/group/package.json`.[^2]

> [!warning] Barrel files in packages
> Turborepo warns that barrel files "are difficult for compilers and bundlers to handle and can quickly lead to performance problems". Prefer several named `exports` entries.[^2]

> [!ai] Verified (2026-11-29, pnpm 11.25.0, turbo 2.11.13, TypeScript 7.0.2, zod 4.6.7, Node 24.22.3)
> A minimal workspace (`apps/api` + `packages/validators`, `workspace:*`, the `exports` map above) installed with pnpm. `turbo run test typecheck` reported `3 successful, 3 total`, and the API test imported the shared schema by package name and checked one valid and one invalid body.

## Check yourself

> [!question]- Is a monorepo the same as a monolith?
> No. Repo shape is about where code lives and how it's shared; a monorepo can hold many independently deployed apps.

> [!question]- What does `exports` in an internal package's `package.json` give you architecturally?
> A public API: other packages can import only the listed entry points.

## Related

[[Project Architectures Monolith vs Microservices vs Serverless]] · [[Project Architectures Folder Structures for Next.js and Hono]] · [[_Turborepo|Turborepo]] · [[_Job Board|Job Board]] · [[_Zod|Zod]] · [[TypeScript Modules]]

[^1]: [[src 2026-11-29 project-architectures docs]]: monorepo.tools (by Nx), "What is a Monorepo?", "The Polyrepo Tax".
[^2]: [[src 2026-11-29 project-architectures docs]]: Turborepo docs, "Structuring a repository" and "Internal Packages".

> [!lesson-nav] Project Architectures · 10 of 12
> [[Project Architectures Monolith vs Microservices vs Serverless|← Previous]] · [[_Project Architectures|Topic map]] · [[Project Architectures Folder Structures for Next.js and Hono|Next → Folder Structures for Next.js and Hono]]
