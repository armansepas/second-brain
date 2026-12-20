---
type: list
status: verified
sources: [me]
created: 2026-11-29
updated: 2026-12-20
verified: 2026-11-29
review_after:
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Curriculum Backlog, Resume Plan]
tags: [plan]
---

# Curriculum

> [!abstract] What this is
> The plan for the dev and data curriculum: what's done, what's left, and exactly how to resume. Paused on 2026-11-29 after the usage limit stopped both runs. **Agents: read this before continuing the curriculum.**

## Status

✅ done · ⬜ to do · Every topic gets **lessons**, one **scenario** and one **capstone** (a [[_Job Board|Job Board]] slice).

### Done: lessons

| Topic | Lessons | Scenario | Capstone |
|---|---|---|---|
| TanStack Form | ✅ | ✅ | ✅ |
| Zod | ✅ | ✅ | ✅ |
| TypeScript | ✅ | ✅ | ✅ |
| Auth Concepts | ✅ | ✅ | ✅ |
| Caching | ✅ | ✅ | ✅ |
| Web Platform | ✅ | ✅ | ⬜ |
| System Design | ✅ | ✅ | ⬜ |
| React | ✅ | ⬜ | ⬜ |
| Node Backend | ✅ | ⬜ | ⬜ |
| SQL | ✅ | ⬜ | ⬜ |
| [[_Drizzle ORM\|Drizzle ORM]] | ✅ | ⬜ | ⬜ |
| pandas | ✅ | ⬜ | ⬜ |
| Web Scraping | ✅ | ⬜ | ⬜ |
| Code Quality | ✅ | ⬜ | ⬜ |
| Go | ✅ | ⬜ | ⬜ |
| Project Architectures | ✅ | ⬜ | ⬜ |
| JavaScript | ✅ | ⬜ | ⬜ |
| Networking | ✅ | ⬜ | ⬜ |
| Programming Fundamentals | ✅ | ⬜ | ⬜ |
| Python | ✅ | ⬜ | ⬜ |
| Git | ✅ | ⬜ | ⬜ |
| Elasticsearch | ✅ | ⬜ | ⬜ |

### Not started (lessons + scenario + capstone)

| Wave | Topics | Depends on |
|---|---|---|
| 1 (foundations) | Turborepo | none |
| 2 | Next.js · TanStack Query · nuqs · Tailwind CSS · shadcn ui · Zustand · Sentry | React, TypeScript, Web Platform |
| 2 | Hono · Better Auth · OpenTelemetry | Node Backend, Auth Concepts, Caching |
| 2 | PostgreSQL (19) | SQL |
| 2 | AI SDK (v7, Anthropic provider) | Next.js, Zod |

Folder names are exact: `notes/<Topic>/`, entry note `_<Topic>.md`. Each topic's scope and its job-board capstone slice are in the `TOPICS` / `WAVE1` / `WAVE2` arrays of `.agents/tools/curriculum/run1.workflow.js` (Turborepo and wave 2) and `run2.workflow.js` (Python, Programming Fundamentals).

### Also pending

- **TanStack Form:** a lesson on form groups (`form.FormGroup`). The capstone uses it, but there's no lesson yet.
- **TanStack Form capstone vs the Job Board spec** (found by the Zod capstone, 2026-11-29): it uses `portfolio` and `work.jobs[i].title`, where the spec has `portfolioUrl` and `experience[i].role`, and its `position` step isn't in the spec's `Application`. Decide: rename in the capstone, or add `position` to the spec.
- **Zod lessons:** two `[!conflict]` callouts are waiting for your call, in [[Zod Refinements and Transforms]] and [[Zod Objects and Arrays]].
- **Topics the agents suggested** (they wrote *no topic yet* in their notes). Ask before adding any:
  - Tooling: Vite, Vitest + Testing Library, Playwright (testing), Prettier/ESLint (context), GitHub Actions, Docker, pino
  - Web: Content Security Policy and web security, Service Workers and offline, IndexedDB wrappers (idb, Dexie)
  - Data: NumPy, Polars, DuckDB, PyArrow, matplotlib, Jupyter
  - Backend: Redis/Valkey, message brokers (Kafka, SQS, RabbitMQ), OpenSearch (Elasticsearch done 2026-12-01), Prometheus/Grafana, node-postgres (pg)
  - JavaScript extras: regular expressions, typed arrays, Proxy/Reflect, Intl, Web Workers
  - Go extras: golangci-lint, errgroup, chi/gin

## How to resume

1. **Pull:** `git pull --rebase`.
2. **Start the shared database** (the DB topics and some capstones verify against it):
   `docker start sb-pg` (or create it: `docker run -d --name sb-pg -e POSTGRES_PASSWORD=postgres -p 55432:5432 pgvector/pgvector:pg19`). It's PostgreSQL 19.0 with pgvector and pg_trgm.
3. **Run in small batches**: at most **3 subagents at a time**, usually 1–2 (see "Subagents" in `AGENTS.md`), so a usage limit can't strand half-written files and tokens aren't burned. Plain lessons can use a Sonnet model. Per topic:
   - **Lessons** (the `lesson` skill): fetch the latest docs into `raw/2026-11-29 <slug>-docs/` (use today's date), write `sources/src <date> <slug> docs.md`, the lessons and the entry note.
   - **Then a scenario and a capstone** (the `practice` skill), only when the human asks for practice notes, and not as extra parallel agents. The capstone follows the Job Board spec.
   - Subagents **never run git**. They write only their own topic folder, source note and raw folder, verify their code, and validate Mermaid. The full prompts are `lessonPrompt` and `practicePrompt` in the workflow scripts; reuse them.
4. **After each batch:**
   - **Delete partial files** from agents that failed: any file in the batch's topic folders or sources that no finished agent reported.
   - **Check:** `node .agents/tools/mermaid-check/check.mjs <files>` and a link check.
   - **Commit per topic:** lessons + source note (`feat(<slug>): add <Topic> lessons from latest docs`), then the scenario, then the capstone.
   - **Wire:** `python3 .agents/tools/curriculum/wire.py done.json` (Practice tables, `index.md`, graph colors, Job Board slices), then commit those files **by explicit path, never with a glob** (a glob once committed half-written entry notes).
   - Append to `log.md`, commit, **push**.
5. **Update this note's Status tables**, commit and push.
6. **Never write nerd notes in a curriculum run.** Lessons blend junior, mid and senior content ("Levels" in `AGENTS.md`). Nerd notes happen only when the human asks.

## Lessons learned from the first runs

- Two runs of ~70 agents hit the 5-hour usage limit after ~45 agents. Use **smaller batches** and wire after each one.
- An agent that dies mid-write leaves half-written notes, which look finished. Always compare files against the finished agents' reports before committing.
- Agents re-check facts by running code. Keep that: it caught real doc gaps, e.g. TanStack Form's step validation also triggering the form's submit validator, and `z.coerce.number("")` returning `0`.
