---
type: concept
status: draft
sources: ["[[src 2026-11-29 node-backend docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior]
aliases: [Node.js versions, Node LTS, Node release schedule, Node.js backend]
tags: [node, backend, versions]
---

# Node Backend Overview

> [!abstract] In one breath
> Node.js runs your JavaScript (and type-annotated TypeScript, see [[Node Backend Modules and TypeScript]]) on a server, with one event-loop thread handling many connections at once. For production you pick an **LTS** line: as of 2026-11 that is **Node 26 'Lithium' (26.13.1)**.

## The story

The job board needs an HTTP API (`apps/api` in [[_Job Board|Job Board]]): list jobs, show one job, accept applications, export jobs for partners.
Before reaching for a framework like [[_Hono|Hono]], you want to know what Node itself gives you: the server, the event loop, env loading, errors, shutdown, streams, `fetch` and a test runner.
Frameworks are thin layers on top of exactly these pieces, so knowing them makes every framework bug easier to read.

## The picture

```mermaid
gantt
  title Node.js release lines (as of 2026-11-29)
  dateFormat YYYY-MM-DD
  axisFormat %Y
  section 22 Jod
  Maintenance LTS :2025-10-21, 2027-04-30
  section 24 Krypton
  Maintenance LTS :2026-10-20, 2028-04-30
  section 26 Lithium
  Current :2026-05-05, 2026-10-28
  Active LTS :active, 2026-10-28, 2027-10-20
  Maintenance LTS :2027-10-20, 2029-04-30
  section 27
  Alpha :2026-10-28, 2027-04-22
  Current :2027-04-22, 2027-10-20
  Active LTS :2027-10-20, 2030-04-30
```
*Three LTS lines are supported right now, and none is "Current": 26 left Current on 2026-10-28 and 27 is still Alpha. Dates come from the Release WG's `schedule.json`.*[^1]

## How it works

### 1. The release phases

| Phase | What lands | Use it for |
|---|---|---|
| **Alpha** (new, from 27) | most of `main`, including breaking changes; API and ABI may change | library authors and CI, never production[^1] |
| **Current** | new non-breaking features, for 6 months | trying new features, testing your libs |
| **Active LTS** | audited features and fixes | **production** |
| **Maintenance LTS** (up to 26 only) | critical fixes and security patches | production, but plan the upgrade |

"Production applications should only use _Active LTS_ or _Maintenance LTS_ releases."[^2]

### 2. The schedule changed with Node 27
- **Up to 26:** a new major every 6 months. Even numbers became LTS, odd numbers died after 6 months (25 reached end-of-life on 2026-06-01).[^1]
- **From 27:** one major per year. It is Alpha for 6 months (from October), Current for 6 months (from April), then LTS. **Every** line becomes LTS and gets 30 months of it, 36 months in total.[^1]

### 3. What to pick today (as of 2026-11-29)

| Line | Status | End of life | Verdict |
|---|---|---|---|
| **26.x Lithium** | Active LTS (latest 26.13.1, 2026-11-11) | 2029-04-30 | **new projects** |
| 24.x Krypton | Maintenance LTS (latest 24.22.3) | 2028-04-30 | fine; upgrade when convenient |
| 22.x Jod | Maintenance LTS | 2027-04-30 | upgrade soon |
| 27.0.0-alpha | Alpha | 2030-04-30 | CI only |
[^1][^3]

**In the job board API:** pin the line so every machine runs the same major.
```jsonc
// apps/api/package.json: engines documents the line; it doesn't install anything
{ "type": "module", "engines": { "node": ">=26" } }
```

> [!tip] Check what you're running
> `node -p "process.release.lts"` prints `Lithium` on an LTS build and `undefined` on Current or Alpha. `process.versions` lists the bundled V8, undici, npm and more.

### 4. What Node 26 brought
The Temporal date API on by default, V8 14.6, undici 8 (the engine behind `fetch`), and removals such as `http.Server.prototype.writeHeader()`. Use `writeHead()` instead.[^4]

## The running example

Every note in this topic builds one piece of the **job board API** on plain `node:http`, no framework:

```text
apps/api/
├─ package.json          # "type": "module", scripts, "#src/*" imports
├─ tsconfig.json         # type-check only; Node runs the .ts directly
├─ .env                  # local config (git-ignored)
├─ src/
│  ├─ main.ts            # entry: config → server.listen → shutdown hooks
│  ├─ app.ts             # builds the http.Server and the middleware chain
│  ├─ config.ts          # env → validated Config (Zod)
│  ├─ logger.ts          # JSON lines + request ids
│  ├─ errors.ts          # HttpError
│  ├─ shutdown.ts        # SIGTERM → drain → exit
│  ├─ partners.ts        # fetch() a partner's job feed
│  ├─ routes.ts          # /health, /jobs, /jobs/:id, /applications, /jobs/export.ndjson
│  ├─ http/              # compose(), router, sendJson()
│  ├─ middleware/        # requestId, accessLog, errorHandler, jsonBody
│  └─ data/jobs.ts       # hardcoded jobs (the real DB is the Drizzle ORM slice)
└─ test/app.test.ts      # node:test
```
*Why `apps/api`: the job board monorepo keeps the HTTP API as its own deployable app, next to `apps/web`.*

> [!ai] Added context, not from a source
> Node is a good fit for I/O-heavy APIs (talk to a DB, call other services, stream data) and a poor fit for long CPU work on the request path, which blocks every other request (see [[Node Backend Event Loop]]). Bun and Deno (*no topic yet*) run most of the same code, but this topic only covers Node.

## Gotchas

> [!warning] Don't deploy an Alpha or an odd-numbered Current
> Alpha APIs may change between releases, and old odd lines (23, 25) never got LTS and are already end-of-life. Use the newest LTS.[^1]

> [!warning] Versions here go stale
> Every version and date above is "as of 2026-11-29". For today's answer, see the official table: <https://github.com/nodejs/release#release-schedule>.

## Check yourself

> [!question]- Which Node line should a new production API use on 2026-11-29, and why?
> 26.x 'Lithium': it is the Active LTS line (since 2026-10-28) with support until 2029-04-30. Production should only run LTS.

> [!question]- What changes for release lines from Node 27 on?
> One major per year, an Alpha phase first, and every line becomes LTS with 30 months of support (no odd/even split, no Maintenance phase).

> [!ai] Verified (2026-11-29, Node 26.13.1)
> Release data read from `nodejs.org/dist/index.json` and the Release WG's `schedule.json` on 2026-11-29. `process.release.lts` printed `Lithium` and `process.versions.undici` printed `8.12.4` on the official linux-x64 26.13.1 binary. The Gantt chart passes the vault's Mermaid check.

## Related

[[Node Backend Event Loop]] · [[Node Backend Modules and TypeScript]] · [[_Job Board|Job Board]] · [[_Hono|Hono]] · [[_TypeScript|TypeScript]]

[^1]: [[src 2026-11-29 node-backend docs]]: Release README and schedule.json
[^2]: [[src 2026-11-29 node-backend docs]]: nodejs.org previous-releases page
[^3]: [[src 2026-11-29 node-backend docs]]: nodejs.org/dist/index.json (latest per line, 2026-11-29)
[^4]: [[src 2026-11-29 node-backend docs]]: CHANGELOG_V26, 26.0.0 notable changes

> [!lesson-nav] Node Backend · 1 of 12
> [[_Node Backend|← Previous]] · [[_Node Backend|Topic map]] · [[Node Backend Event Loop|Next → Event Loop]]
