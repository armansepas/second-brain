---
type: map
status: draft
sources: ["[[src 2026-11-29 turborepo docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
aliases: [Turborepo, Turborepo map, turbo]
tags: [turborepo, monorepo, build-system]
---

# Turborepo

> [!abstract] What this topic is
> Turborepo (`turbo`) is a task runner and build system for JavaScript and TypeScript monorepos: it orders, parallelizes and caches your `package.json` scripts (v2.11.13, 2026-11).
> By the end you can set up the job board monorepo, write its `turbo.json`, share a cache with CI, and ship one app as a small Docker image.

## The running example

You're setting up **the job board monorepo** from [[_Job Board|Job Board]]: `apps/web` (Next.js), `apps/api` (Hono on Node), and the shared `packages/db`, `packages/validators` and `packages/config`.
Each note adds one piece: the workspace, the shared packages, `turbo.json`, caching, env vars, CI and finally a Docker image for the API.

## The journey

```mermaid
flowchart LR
  subgraph why["Why"]
    A["Turborepo Overview"]
  end
  subgraph repo["The repo"]
    B["Turborepo Workspaces"] --> C["Turborepo Internal Packages"]
  end
  subgraph core["Core"]
    D["Turborepo Tasks and dependsOn"] --> E["Turborepo Caching"] --> F["Turborepo Remote Caching"]
    E --> G["Turborepo Filtering"]
    E --> H["Turborepo Environment Variables"]
  end
  subgraph ship["Ship it"]
    I["Turborepo in CI"] --> J["Turborepo Docker and Prune"]
  end
  A --> B
  C --> D
  F --> I
  G --> I
  H --> I
  class A,B,C,D,E,F,G,H,I,J internal-link
```
*Click a box to open that note. Read left to right; Filtering and Environment Variables can be read in either order.*

## Reading order

| # | Note | You'll learn | The job board gets… |
|---|---|---|---|
| 1 | [[Turborepo Overview]] | the monorepo problem, what turbo does and doesn't do | the decision to use turbo |
| 2 | [[Turborepo Workspaces]] | pnpm workspaces, root and package `package.json`, `workspace:*` | its folder layout and package graph |
| 3 | [[Turborepo Internal Packages]] | Just-in-Time vs Compiled packages | JIT `@repo/validators`, compiled `@repo/db` |
| 4 | [[Turborepo Tasks and dependsOn]] | `turbo.json`, `^build`, Transit Nodes, dev tasks, per-package config | its root `turbo.json` |
| 5 | [[Turborepo Caching]] | hashes, `inputs`, `outputs`, debugging misses | builds restored in milliseconds |
| 6 | [[Turborepo Remote Caching]] | sharing the cache, Vercel or self-hosted, signing | one cache for laptop and CI |
| 7 | [[Turborepo Filtering]] | `--filter`, `...`, git ranges, `--only` | "just the API" and "everything using validators" |
| 8 | [[Turborepo Environment Variables]] | `env`, Strict Mode, pass-through, `.env` files | `DATABASE_URL` and `NEXT_PUBLIC_*` hashed correctly |
| 9 | [[Turborepo in CI]] | Remote Cache in CI, `--affected`, `turbo query` | a GitHub Actions workflow |
| 10 | [[Turborepo Docker and Prune]] | `turbo prune --docker`, multi-stage Dockerfile | a cache-friendly API image |

## Practice

Coming next.

| Kind | Note | Trains |
|---|---|---|
| — | none yet | — |

## Related topics

- [[_Job Board|Job Board]]: the monorepo layout these notes build
- [[_Zod|Zod]]: the schemas inside `@repo/validators`
- [[_TypeScript|TypeScript]]: `tsconfig`, `exports` and module resolution behind internal packages
- [[_Next.js|Next.js]] (`apps/web`) · [[_Hono|Hono]] (`apps/api`) · [[_Drizzle ORM|Drizzle ORM]] (the real `packages/db`)
- [[_Caching|Caching]]: the general idea of cache keys and invalidation
- [[_Code Quality|Code Quality]]: lint and format tasks that turbo runs
- pnpm, Docker, GitHub Actions, Vercel: *no topic yet*

## Not covered yet

- `turbo watch` (dependency-aware watch mode) and the terminal UI keybinds
- `turbo query` beyond `affected`, `turbo ls`, `--graph` details
- Boundaries and package/task tags as rules
- Generators (`turbo gen`) and `create-turbo` examples
- Publishing packages to npm (changesets)
- Multi-language packages (Rust, Python, Go) and microfrontends
- `futureFlags`, deferred hashing (`mode: "jit"`, `dependencyOutputs`)
- Experimental observability (OpenTelemetry export)
- Upgrading and codemods, migrating from Nx

Source: [[src 2026-11-29 turborepo docs]]
