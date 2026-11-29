export const meta = {
  name: 'second-brain-curriculum',
  description: 'Write 24 lesson topics (lessons + scenario + capstone each) into the Obsidian vault from latest docs',
  phases: [
    { title: 'Wave 1 lessons', detail: 'foundation topics: fetch latest docs, write lessons' },
    { title: 'Wave 1 practice', detail: 'scenario + capstone per foundation topic' },
    { title: 'Wave 2 lessons', detail: 'dependent topics, linking wave 1' },
    { title: 'Wave 2 practice', detail: 'scenario + capstone per dependent topic' },
  ],
}

const VAULT = '/home/arman/Projects/secondBrain'
const SCRATCH = '/tmp/claude-1000/-home-arman-Projects-secondBrain/79e281c7-5f07-4520-9bc3-f8cd2cddf648/scratchpad'

const WAVE1 = [
  { name: 'Web Platform', slug: 'web-platform', area: 'Dev', brief: 'HTTP (methods, status codes, headers), the fetch API, cookies (HttpOnly, Secure, SameSite, Partitioned, expiry), Web Storage: localStorage vs sessionStorage (scope, limits, storage event, never store tokens), a note on IndexedDB, CORS and preflight. Sources: MDN (mdn/content on GitHub, raw markdown), WHATWG specs.', slice: 'persist job-search filters and "recently viewed jobs" in localStorage/sessionStorage, with a cookie for a theme preference; plain TypeScript modules tested in jsdom.' },
  { name: 'TypeScript', slug: 'typescript', area: 'Dev', brief: 'Current TypeScript version (check npm and the release notes for what is new), types vs interfaces, unions and narrowing, generics, inference, utility types, mapped and conditional types (basics), satisfies, as const, modules, tsconfig strict options. Sources: microsoft/TypeScript-Website handbook on GitHub + latest release notes.', slice: 'type the job board domain model (packages/validators types), discriminated unions for application status, and a type-safe Result/API client helper.' },
  { name: 'React', slug: 'react', area: 'Dev', brief: 'Components, props, state, rendering and re-rendering, ALL built-in hooks (useState, useReducer, useEffect, useLayoutEffect, useRef, useMemo, useCallback, useContext, useId, useTransition, useDeferredValue, useSyncExternalStore, useActionState, useOptimistic, use, plus any newer stable hooks), rules of hooks, custom hooks, React 19.x actions and forms, Suspense, error boundaries, React Compiler. Sources: reactjs/react.dev on GitHub (src/content) + React blog/changelog.', slice: 'job listing UI with client-side filtering, a custom useSavedJobs hook, optimistic "save job", Suspense loading; React + Vite, tested in jsdom.' },
  { name: 'Node Backend', slug: 'node-backend', area: 'Dev', brief: 'Current Node.js versions (LTS vs Current), event loop, ESM, process and env (--env-file), node:http request lifecycle, the MIDDLEWARE pattern framework-agnostic (chain, next(), onion model, ordering, error middleware), error handling, structured logging, graceful shutdown, streams basics, built-in fetch, node:test. Sources: nodejs/node doc/api on GitHub + nodejs.org.', slice: 'a minimal jobs API on plain node:http with a hand-written middleware chain (request id, logger, auth stub, JSON body parser, error handler), tested with node:test.' },
  { name: 'Caching', slug: 'caching', area: 'Dev', brief: 'Cache concepts standalone: why cache, cache-aside / read-through / write-through / write-behind, TTL, invalidation strategies, cache keys, stampede/dogpile (locks, request coalescing, jitter, stale-while-revalidate), HTTP caching (Cache-Control, ETag, 304, s-maxage, stale-while-revalidate, CDNs), in-memory LRU vs Redis/Valkey. Sources: RFC 9111, RFC 5861, MDN HTTP caching, Redis/Valkey docs.', slice: 'a caching layer for the jobs API: in-memory LRU plus Redis/Valkey cache-aside with stampede protection and ETags; verified (a Redis/Valkey docker container is allowed).' },
  { name: 'Auth Concepts', slug: 'auth-concepts', area: 'Dev', brief: 'Standalone auth concepts: authentication vs authorization, password hashing (argon2id per OWASP), sessions (cookie + server store) vs tokens, JWT structure/signing/claims/expiry, ACCESS + REFRESH tokens, rotation and reuse detection, where to store tokens (httpOnly cookie vs localStorage and why), CSRF and SameSite, XSS impact, OAuth 2 / OIDC authorization code + PKCE, RBAC. Sources: OWASP Cheat Sheet Series (GitHub), RFC 6749, RFC 9700 (OAuth security BCP), RFC 7519, OIDC core.', slice: 'access/refresh token flow with rotation and reuse detection for the job board API in Node (jose library), with RBAC for candidate/employer; tested.' },
  { name: 'SQL', slug: 'sql', area: 'Data', brief: 'Relational modeling (tables, primary/foreign keys, normalization), constraints, relations 1:1, 1:n, n:m (join tables), joins, aggregation (GROUP BY/HAVING), subqueries and CTEs, indexes basics, transactions and isolation levels, migrations (up/down, expand-contract, zero-downtime), written in RAW SQL and mirrored briefly in Drizzle. Mark what is standard SQL vs dialect-specific. Sources: PostgreSQL docs SQL-language chapters (for the standard parts), Drizzle docs for the mirror.', slice: 'the job board schema as raw SQL migration files + the key queries (open jobs by company, applications per job, saved jobs), mirrored in a Drizzle schema; run against the shared Postgres.' },
  { name: 'pandas', slug: 'pandas', area: 'Data', brief: 'pandas 3.x (read the 3.0+ whatsnew: copy-on-write, string dtype and other breaking changes), Series/DataFrame, IO (CSV/JSON/Parquet), selection (loc/iloc), cleaning (missing values, dtypes, strings, dates, duplicates, outliers), groupby/agg, merge/join, pivot/melt, time series basics, a short plotting note, an analytics workflow. Sources: pandas-dev/pandas doc/source on GitHub + whatsnew.', slice: 'clean and analyze the scraped fake-jobs dataset (from https://realpython.github.io/fake-jobs/): normalize locations, parse dates, dedupe, jobs per location/title keywords, posting trends; Python with uv.' },
  { name: 'Web Scraping', slug: 'web-scraping', area: 'Data', brief: 'Fetching (httpx), parsing (BeautifulSoup and/or selectolax), CSS selectors, pagination, politeness and legality (robots.txt, rate limits, ToS), retries/backoff, dynamic pages with Playwright, storing results (CSV/JSON), when to use an API instead. Sources: the official docs of httpx, Beautiful Soup, Playwright for Python, RFC 9309 (robots.txt).', slice: 'a polite scraper for the sandbox https://realpython.github.io/fake-jobs/ that outputs CSV for the pandas slice; actually run it. Never scrape real job sites.' },
  { name: 'Code Quality', slug: 'code-quality', area: 'Dev', brief: 'Linters and formatters today: Biome (lint + format), Oxlint and the Oxc formatter (check what exists now, e.g. oxfmt), Prettier/ESLint for context, how to choose, configuration, editor setup, CI; Git hooks with Husky (v9) + lint-staged, optional commitlint. Sources: biomejs/website, oxc-project docs, husky and lint-staged docs on GitHub.', slice: 'code-quality setup for the job board monorepo (pick Biome or Oxlint + formatter and justify), Husky pre-commit running lint-staged; verified by running it in a temporary git repo.' },
  { name: 'Turborepo', slug: 'turborepo', area: 'Dev', brief: 'Monorepo concepts, package manager workspaces, turbo.json tasks and dependsOn, outputs and caching (local/remote), filtering, internal packages (JIT vs compiled), environment variables, CI usage, pruning for Docker. Sources: vercel/turborepo docs on GitHub.', slice: 'scaffold the job-board monorepo exactly as in the Job Board spec (apps/web, apps/api, packages/db, validators, ui, config) with turbo tasks; verify that turbo run build/lint/typecheck works and that the second run is a cache hit.' },
]

const WAVE2 = [
  { name: 'Next.js', slug: 'nextjs', area: 'Dev', brief: 'Latest Next.js (16.x): App Router routing, layouts, server vs client components, data fetching, server functions/actions, CACHING in depth (Cache Components / "use cache", cacheLife, cacheTag, revalidateTag/updateTag, request memoization; check exactly what the current docs say), rendering modes, route handlers, proxy (the successor of middleware; check), metadata, images, env, deployment. Sources: vercel/next.js docs/ on GitHub + release blog posts.', slice: 'apps/web: jobs listing + job detail pages with caching and tag revalidation when an employer posts a job (server action); verified with next build.' },
  { name: 'TanStack Query', slug: 'tanstack-query', area: 'Dev', brief: 'TanStack Query v5 (React): queries, query keys, staleTime vs gcTime, mutations, invalidation, optimistic updates, infinite queries, prefetching and SSR hydration with Next.js, devtools, query options factories. Sources: TanStack/query docs on GitHub.', slice: 'jobs list with infinite scroll + optimistic "save job" mutation with rollback; tested in jsdom.' },
  { name: 'nuqs', slug: 'nuqs', area: 'Dev', brief: 'nuqs: type-safe URL search params state, parsers, useQueryState/useQueryStates, options (shallow, history, throttle), server-side cache/loaders, adapters (Next.js App Router, React), testing adapter. Sources: 47ng/nuqs docs on GitHub.', slice: 'job search filters (q, location, remote, seniority, salary min, page) in the URL, read on the server in a Next page; tested.' },
  { name: 'Tailwind CSS', slug: 'tailwind', area: 'Dev', brief: 'Tailwind CSS v4: CSS-first configuration (@import, @theme, design tokens), utilities, variants (hover, focus, group, peer, data-*), responsive and container queries, dark mode, custom utilities and variants, when not to use @apply, installation with Vite and Next. Sources: tailwindlabs/tailwindcss.com on GitHub.', slice: 'responsive job card + listing layout with dark mode and a shared theme in packages/ui; verify the CSS build output contains the expected utilities.' },
  { name: 'shadcn ui', slug: 'shadcn', area: 'Dev', brief: 'shadcn/ui: what it is (you own the code, registry), CLI init/add, components.json, theming with CSS variables, the primitives underneath (Radix / Base UI; check current), forms (its TanStack Form guide), data table, dark mode, monorepo setup. Sources: shadcn-ui/ui apps docs content on GitHub.', slice: 'a job board UI kit in packages/ui: JobCard, filter bar (Select, Checkbox, Slider), apply Dialog, built on shadcn components; type-checked and rendered in jsdom.' },
  { name: 'Zustand', slug: 'zustand', area: 'Dev', brief: 'Zustand v5: create, selectors, actions, useShallow, middleware (persist, devtools, immer), slices pattern, vanilla stores, SSR / Next.js caveats, testing, when to use it vs React context vs TanStack Query (server state). Sources: pmndrs/zustand docs on GitHub.', slice: 'a compare-jobs tray + saved jobs store persisted to localStorage; tested in jsdom.' },
  { name: 'Sentry', slug: 'sentry', area: 'Dev', brief: 'Sentry for the frontend (this is a big one): JS SDK + Next.js SDK (current major), setup wizard, error capture, error boundaries, source maps, tracing/performance, session replay, user feedback, breadcrumbs, releases, sampling, PII scrubbing (beforeSend), environments, alerts. Sources: getsentry/sentry-docs and sentry-javascript on GitHub.', slice: 'instrument apps/web of the job board (Next.js): client/server/edge config, error boundary, release + source maps config, tracing for the jobs page, beforeSend scrubbing PII from applications; type-checked, plus a unit test of the scrubbing logic.' },
  { name: 'Hono', slug: 'hono', area: 'Dev', brief: 'Hono v4: routing, Context, middleware (built-in: logger, cors, etag, cache, jwt, secure-headers, timing; and custom middleware), HONO CACHE middleware and how it behaves on Node vs edge runtimes, validation (@hono/zod-validator or standard-validator), error handling, RPC client (hc), testing with app.request, Node adapter (@hono/node-server). Sources: honojs/website on GitHub.', slice: 'apps/api: jobs routes (list/detail/create) with Zod validation, an auth middleware, ETag + cache headers, and a typed RPC client; tested with app.request.' },
  { name: 'Better Auth', slug: 'better-auth', area: 'Dev', brief: 'Better Auth (latest 1.x): setup, database adapters (Drizzle), email/password, social providers, sessions (cookies, cookie cache), plugins (e.g. jwt, bearer, two-factor, organization, admin; check current), client SDK, integration with Hono and Next.js, roles/permissions. Sources: better-auth/better-auth docs on GitHub.', slice: 'auth for the job board with candidate/employer roles using Hono + Drizzle on the shared Postgres; verify sign-up, sign-in and a protected route actually run.' },
  { name: 'OpenTelemetry', slug: 'opentelemetry', area: 'Dev', brief: 'OpenTelemetry: traces, spans, context propagation, metrics, logs, semantic conventions, resources, exporters, the Collector, sampling; Node SDK and auto-instrumentation, manual spans, instrumenting Hono and Next.js (instrumentation.ts). Sources: open-telemetry/opentelemetry.io content and opentelemetry-js docs on GitHub.', slice: 'trace the job board API (Hono) down to the DB query with manual + auto spans and export them (console or a Jaeger docker container); verify the spans exist.' },
  { name: 'Drizzle ORM', slug: 'drizzle', area: 'Data', brief: 'Drizzle ORM (current release; check for v1 / relational queries v2 changes): pg-core schema, column types, relations, select/insert/update/delete, joins, the relational query API, drizzle-kit (generate, migrate, push, studio), transactions, type inference, Zod integration, the sql`` tag for raw SQL. Sources: drizzle-team/drizzle-orm-docs on GitHub + release notes.', slice: 'packages/db for the job board against the shared Postgres: schema per the spec, migrations generated and applied, typed queries used by apps/api.' },
  { name: 'PostgreSQL', slug: 'postgresql', area: 'Data', brief: 'PostgreSQL 19 (latest; read the 18 and 19 release notes): data types (JSONB, arrays, enums, ranges, generated columns, uuidv7()), views and materialized views, index types (B-tree, GIN, GiST, BRIN, partial, expression, covering), full-text search (tsvector/tsquery), FUZZY search with pg_trgm, VECTOR search with pgvector (HNSW/IVFFlat), MULTIPLE SCHEMAS and search_path, CTEs and window functions, row-level security, partitioning, LISTEN/NOTIFY, EXPLAIN ANALYZE. EVERY feature must be labeled "Postgres-only", "extension" or "standard SQL (works in other DBs)". Sources: postgresql.org/docs/19 + release notes, pgvector README.', slice: 'the job search backend in SQL: fuzzy title search, full-text search, "similar jobs" via pgvector, salary stats as a materialized view in an analytics schema, RLS so employers see only their applications; all run on the shared Postgres 19.' },
  { name: 'AI SDK', slug: 'ai-sdk', area: 'Dev', brief: 'Vercel AI SDK v7 (package ai 7.x; read the v7 migration guide and changelog): BACKEND (AI SDK Core): generateText, streamText, providers with @ai-sdk/anthropic and a current Claude model, structured output (whatever the v7 API is), tools and multi-step calls (stopWhen), agents, embeddings, middleware, errors, testing with mock models; FRONTEND (AI SDK UI): useChat, UIMessage parts, streaming, tool call UI, transports; route handlers in Next.js. Sources: vercel/ai content/ docs on GitHub.', slice: 'the job-match assistant: a Next.js route + useChat UI with a searchJobs tool, structured extraction of a pasted job posting into the Job shape, and embeddings for similar jobs; verified with the SDK mock models (no API key).' },
]

const COMMON = [
  'You write notes into the Obsidian vault at ' + VAULT + '. AGENTS.md is already in your context: follow its trust and freshness rules and golden rule 6 (write from the LATEST official docs you fetch now, never from memory; record versions and fetch date).',
  'Today is 2026-11-29. Lessons about tools get review_after: 2027-05-29.',
  'HARD OVERRIDES for this run (they beat AGENTS.md): do NOT run any git command (no pull, commit or push); an orchestrator commits for you. Do NOT edit index.md, log.md, Home.md, dashboard.base, anything in .obsidian/ or .agents/, or any file outside your own topic folder, your own source note and your own raw folder.',
  'Reference examples of the expected quality and shape: notes/Zod/ (lessons) and notes/TanStack Form/ (lessons, a scenario and a capstone). Read one or two before writing.',
  'Verify everything you can. Scratch work goes ONLY in ' + SCRATCH + '/<your-slug>-<kind>/ . A shared PostgreSQL 19.0 server (with pgvector 0.8.7 and pg_trgm available) runs at localhost:55432, user postgres, password postgres: create your own database named <slug>_<kind> and use only that. If you need another service (Redis/Valkey, Jaeger...), run a docker container named sb-<slug>-<name> on a free port, and remove it when done. Python work uses uv in your scratch dir.',
  'Validate Mermaid with: node ' + VAULT + '/.agents/tools/mermaid-check/check.mjs "<files>" . Every [[link]] must resolve to an existing file, except the planned entry notes of other topics listed below.',
].join('\n')

function topicList(extra) {
  const all = WAVE1.concat(WAVE2)
  return 'Planned topics (entry note [[_<Folder>|<Folder>]] in notes/<Folder>/): ' + all.map(t => t.name).join(', ') + '. Existing topics: TanStack Form, Zod, Job Board.' + (extra ? '\n' + extra : '')
}

function lessonPrompt(t, extra) {
  return COMMON + '\n\n' + topicList(extra) + '\n\n' +
    'YOUR TASK: build the lesson topic "' + t.name + '" (slug ' + t.slug + ').\n' +
    'Scope: ' + t.brief + '\n' +
    'Steps: (1) Read .agents/skills/lesson/SKILL.md and follow it, plus templates/Note.md and templates/Map.md. ' +
    '(2) Fetch the current official docs and changelog into raw/2026-11-29 ' + t.slug + '-docs/ (prefer raw markdown from the docs GitHub repo; record the package version and docs commit or date). ' +
    '(3) Write sources/src 2026-11-29 ' + t.slug + ' docs.md (type: source; origin, versions, 3-line summary, verbatim key quotes, notes created). ' +
    '(4) Write the lessons in notes/' + t.name + '/, every file name prefixed with "' + t.name + ' " (e.g. "' + t.name + ' Overview.md"), sized to the topic (usually 5–10 notes, a tiny concept may be short; a ballpark, not a form). ' +
    'Pick a running example that fits THIS topic and connects to the job board where natural (see notes/Job Board/_Job Board.md). ' +
    '(5) Write the entry note notes/' + t.name + '/_' + t.name + '.md from templates/Map.md (alias "' + t.name + '", a journey diagram with clickable nodes using `class … internal-link`, a reading-order table, an empty Practice table that says "coming next", and a Not-covered list). ' +
    '(6) Link related existing or planned topics. Mark tools that have no topic as *no topic yet*. ' +
    '(7) Verify the code examples (type-check, and run them where possible) and add a Verified [!ai] callout per note; validate Mermaid and links.\n' +
    'Return the structured summary.'
}

function practicePrompt(t, kind, lessons) {
  const fileName = kind === 'scenario'
    ? '"' + t.name + ' Scenario - <Problem>.md" (choose a clear problem title)'
    : '"' + t.name + ' Capstone - <Project>.md" (a job board slice)'
  const what = kind === 'scenario'
    ? 'ONE scenario note from templates/Scenario.md: a realistic interview question or work task central to ' + t.name + ', with honest alternatives (including options outside the topic), the chain of thought, a step-by-step build, bad practices and a 30-second answer. Size it to the problem.'
    : 'ONE capstone note from templates/Capstone.md that builds this slice of the shared job board (read notes/Job Board/_Job Board.md and follow its names, monorepo layout and rules): ' + t.slice + ' Tell it as a story (we want, first idea, why it breaks, so instead, the exact file with commented code, now we have). Full files go in collapsed callouts, byte-identical to the verified code.'
  return COMMON + '\n\n' + topicList() + '\n\n' +
    'YOUR TASK: write ' + what + '\n' +
    'File: notes/' + t.name + '/' + fileName + '. Frontmatter: type ' + kind + ', status draft, topics ["[[_' + t.name + '|' + t.name + ']]"], uses (supporting tools), review_after 2027-05-29.\n' +
    'Read .agents/skills/practice/SKILL.md and .agents/skills/lesson/SKILL.md first, then the topic lessons, which were just written: ' + (lessons && lessons.notes ? lessons.notes.join(', ') : 'see notes/' + t.name + '/') + '. Apply what they teach and link them. Cite facts from sources/src 2026-11-29 ' + t.slug + ' docs.md and re-check the raw docs in raw/2026-11-29 ' + t.slug + '-docs/ for any API you use; fetch more current docs if needed.\n' +
    'Do NOT edit the entry note or the lessons; the orchestrator lists your note in the entry note. VERIFY the code for real (type-check, run, tests) and report exactly what passed in a Verified [!ai] callout with versions. Validate Mermaid and links.\n' +
    'Return the structured summary.'
}

const LESSONS_SCHEMA = {
  type: 'object',
  properties: {
    topic: { type: 'string' },
    notes: { type: 'array', items: { type: 'string' }, description: 'file names of the lesson notes written (without folder)' },
    indexLine: { type: 'string', description: 'one-line summary for index.md, including the version' },
    version: { type: 'string' },
    diagrams: { type: 'number' },
    verified: { type: 'string' },
    unsure: { type: 'string' },
    missingTopics: { type: 'array', items: { type: 'string' } },
  },
  required: ['topic', 'notes', 'indexLine', 'verified', 'unsure'],
}
const PRACTICE_SCHEMA = {
  type: 'object',
  properties: {
    file: { type: 'string', description: 'file name of the note written (without folder)' },
    trains: { type: 'string', description: 'one line: what this note trains, for the entry note Practice table' },
    verified: { type: 'string' },
    unsure: { type: 'string' },
  },
  required: ['file', 'trains', 'verified', 'unsure'],
}

function runTopic(t, lessonPhase, practicePhase, extra) {
  const lessons = agent(lessonPrompt(t, extra), { label: 'lessons: ' + t.name, phase: lessonPhase, schema: LESSONS_SCHEMA })
  const practice = lessons.then(l => {
    if (!l) return null
    return parallel([
      () => agent(practicePrompt(t, 'scenario', l), { label: 'scenario: ' + t.name, phase: practicePhase, schema: PRACTICE_SCHEMA }),
      () => agent(practicePrompt(t, 'capstone', l), { label: 'capstone: ' + t.name, phase: practicePhase, schema: PRACTICE_SCHEMA }),
    ])
  })
  return { t, lessons, practice }
}

log('Wave 1: ' + WAVE1.length + ' foundation topics')
const w1 = WAVE1.map(t => runTopic(t, 'Wave 1 lessons', 'Wave 1 practice'))
const w1Lessons = await Promise.all(w1.map(x => x.lessons))
const w1Notes = w1Lessons.filter(Boolean).map(l => l.topic + ': ' + l.notes.join(', ')).join('\n')
log('Wave 1 lessons done (' + w1Lessons.filter(Boolean).length + '/' + WAVE1.length + '); starting wave 2')

const extra = 'Wave-1 lesson notes now exist and you may deep-link them by exact file name:\n' + w1Notes
const w2 = WAVE2.map(t => runTopic(t, 'Wave 2 lessons', 'Wave 2 practice', extra))

const results = []
for (const x of w1.concat(w2)) {
  const lessons = await x.lessons
  const practice = await x.practice
  results.push({ name: x.t.name, slug: x.t.slug, area: x.t.area, lessons, practice })
}
const failed = results.filter(r => !r.lessons).map(r => r.name)
if (failed.length) log('Topics with failed lessons: ' + failed.join(', '))
return results