---
type: map
status: draft
sources: ["[[src 2026-11-29 node-backend docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Node Backend, Node Backend map, Node.js backend]
tags: [node, backend, http]
---

# Node Backend

> [!abstract] What this topic is
> Building HTTP backends on plain Node.js (v26.13.1 'Lithium' LTS, 2026-11): the event loop, ESM and TypeScript, config, `node:http`, middleware, errors, logs, shutdown, streams, `fetch` and `node:test`.
> By the end you can write a small production-shaped API with no framework, and you'll know what frameworks like Hono do for you.

## The running example

You're building **the job board's HTTP API** (`apps/api` in [[_Job Board|Job Board]]): `GET /health`, `GET /jobs`, `GET /jobs/:id`, `POST /applications`, a streamed `GET /jobs/export.ndjson`, and an importer that fetches partner job feeds.
Each note adds one layer. The jobs are a hardcoded array; the real database belongs to the [[_Drizzle ORM|Drizzle ORM]] and [[_PostgreSQL|PostgreSQL]] slices.

## The journey

```mermaid
flowchart TB
  subgraph runtime["The runtime"]
    A["Node Backend Overview"] --> B["Node Backend Event Loop"] --> C["Node Backend Modules and TypeScript"] --> D["Node Backend Process and Config"]
  end
  subgraph http["Serving HTTP"]
    E["Node Backend HTTP Server"] --> F["Node Backend Middleware"] --> G["Node Backend Error Handling"]
  end
  subgraph prod["Production-ready"]
    H["Node Backend Structured Logging"] --> I["Node Backend Graceful Shutdown"]
  end
  subgraph io["Data in and out"]
    J["Node Backend Streams"] --> K["Node Backend Fetch"] --> L["Node Backend Testing"]
  end
  D --> E
  G --> H
  I --> J
  class A,B,C,D,E,F,G,H,I,J,K,L internal-link
```
*Click a box to open that note. Read left to right, top to bottom.*

## Reading order

| # | Note | You'll learn | The job board API gets… |
|---|---|---|---|
| 1 | [[Node Backend Overview]] | LTS vs Current vs Alpha, which version to run | Node 26 LTS and its folder layout |
| 2 | [[Node Backend Event Loop]] | phases, microtasks, what blocks | a rule: no sync CPU work in handlers |
| 3 | [[Node Backend Modules and TypeScript]] | ESM rules, type stripping, `tsconfig` for checking | `package.json`, `tsconfig.json`, `.ts` that runs as-is |
| 4 | [[Node Backend Process and Config]] | `--env-file`, strings-only env, exit codes, `NODE_ENV` | `src/config.ts` validated with Zod |
| 5 | [[Node Backend HTTP Server]] | `req`/`res` lifecycle, bodies, timeouts, `clientError` | `src/app.ts`, `sendJson`, the JSON body reader |
| 6 | [[Node Backend Middleware]] | `next()`, the onion, ordering, error middleware | `compose()` and its middleware stack |
| 7 | [[Node Backend Error Handling]] | how errors travel, `code`/`cause`, process-level nets | `HttpError` and an `uncaughtException` policy |
| 8 | [[Node Backend Structured Logging]] | JSON lines, request ids, sync vs async stdout | `src/logger.ts` and the access log |
| 9 | [[Node Backend Graceful Shutdown]] | signals, `server.close()`, drain with a timeout | `src/shutdown.ts` and a 503 `/health` |
| 10 | [[Node Backend Streams]] | backpressure, `pipeline()`, generators | the NDJSON export |
| 11 | [[Node Backend Fetch]] | built-in `fetch`, `res.ok`, timeouts, error causes | the partner-feed importer |
| 12 | [[Node Backend Testing]] | `node:test`, port 0, mocks, fake timers, coverage | `test/app.test.ts` |

## Practice

*Coming next.* Scenarios and a capstone (the job board API slice) will be listed here.

| Kind | Note | Trains |
|---|---|---|
| — | none yet | — |

## Uses and leads to

- [[_Zod|Zod]]: validates the env config and the application body
- [[_TypeScript|TypeScript]]: the type system behind the `.ts` files Node runs
- [[_Hono|Hono]]: a framework that replaces this topic's hand-made router and `compose()`
- [[_OpenTelemetry|OpenTelemetry]] and [[_Sentry|Sentry]]: tracing and error reporting on top of the logs
- [[_Auth Concepts|Auth Concepts]] and [[_Better Auth|Better Auth]]: auth middleware for these routes
- [[_Caching|Caching]]: what to put in front of `GET /jobs`
- pino, Vitest, undici (as a package), Bun, Deno: *no topic yet*

## Not covered yet

worker_threads and cluster (CPU work, multiple cores) · the permission model · `node:sqlite` · HTTP/2 and HTTPS setup · WebSockets and server-sent events · diagnostics (`diagnostics_channel`, inspector, heap snapshots, flame graphs) · single executable apps · `node --run` and config files · security hardening (rate limits, CORS, headers)

Source: [[src 2026-11-29 node-backend docs]]

> [!lesson-nav] Node Backend
> [[_Job Board|← Previous]] · [[index|All topics]] · [[Node Backend Overview|Next → Overview]]
