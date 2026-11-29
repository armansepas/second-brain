export const meta = {
  name: 'second-brain-curriculum-2',
  description: 'Write 7 more lesson topics (languages, fundamentals, networking, system design, architectures) with scenario + capstone each',
  phases: [
    { title: 'Lessons', detail: 'fetch latest docs, write lessons per topic' },
    { title: 'Practice', detail: 'scenario + capstone per topic' },
  ],
}

const VAULT = '/home/arman/Projects/secondBrain'
const SCRATCH = '/tmp/claude-1000/-home-arman-Projects-secondBrain/79e281c7-5f07-4520-9bc3-f8cd2cddf648/scratchpad'

const TOPICS = [
  { name: 'JavaScript', slug: 'javascript', area: 'Dev', brief: 'Modern JavaScript (current ECMAScript edition; check what was added recently): values and types, coercion and equality, scope and closures, this, prototypes and classes, modules (ESM vs CommonJS), the event loop (tasks, microtasks), promises and async/await, iterators and generators, error handling, immutability helpers, Map/Set/WeakMap, structuredClone, newer built-ins (e.g. Array grouping, Set methods, Iterator helpers, Temporal if shipped; verify status). Link the TypeScript topic for types. Sources: MDN (mdn/content on GitHub), TC39 finished proposals list, ECMAScript spec.', slice: 'a dependency-free JavaScript "job board widget" (ESM module) that fetches jobs, renders a list, debounces search, and handles errors and cancellation with AbortController; tested with node:test + jsdom.' },
  { name: 'Python', slug: 'python', area: 'Dev', brief: 'Modern Python (latest stable 3.x; read the whatsnew of the last two releases): syntax and data model, types and type hints, comprehensions, functions/closures/decorators, classes and dataclasses, protocols, iterators/generators, context managers, exceptions, modules/packages, async/await (asyncio), the standard library highlights, project tooling with uv (venv, pyproject, lockfile), testing with pytest, typing checkers. Sources: docs.python.org (cpython Doc/ on GitHub), uv docs.', slice: 'a typed Python CLI for the job board (uv project): loads the scraped jobs CSV, validates rows (dataclasses or pydantic; justify), and prints stats; with pytest tests.' },
  { name: 'Go', slug: 'go', area: 'Dev', brief: 'Go (latest stable release; read the latest release notes): packages and modules, types, structs, methods, interfaces, errors (wrapping, errors.Is/As), generics, slices/maps, goroutines, channels, select, sync and context, net/http (routing patterns in the standard mux), encoding/json, testing and benchmarks, tooling (go vet, go test, gofmt). Sources: go.dev/doc, go.dev/ref/spec, the Go blog, release notes.', slice: 'a Go "job alerts" microservice for the job board: an HTTP API (standard library mux) plus a worker pool that matches new jobs to saved searches using goroutines and channels, with context cancellation; go test passing.' },
  { name: 'Programming Fundamentals', slug: 'programming-fundamentals', area: 'Dev', brief: 'Language-agnostic fundamentals: how programs run (compiled vs interpreted, memory: stack vs heap, references vs values), data structures (arrays, linked lists, hash maps, stacks/queues, trees, heaps, graphs, tries), Big-O, core algorithms (searching, sorting, recursion, BFS/DFS, dynamic programming basics), paradigms (procedural, OOP, functional), SOLID and clean-code principles, error handling, concurrency vs parallelism, testing basics. Examples in TypeScript (and small Python/Go contrasts where useful). Sources: authoritative references (e.g. MIT OCW / CLRS-style explanations, MDN for JS specifics, language docs); cite what you use.', slice: 'job search algorithms for the job board in TypeScript: a trie for title autocomplete, a min-heap for "top N jobs by match score", and BFS over a skills graph for related skills; with tests and Big-O analysis.' },
  { name: 'Networking', slug: 'networking', area: 'Dev', brief: 'A practical "little networking" topic: the TCP/IP model, IP addresses and ports, TCP vs UDP (handshake, reliability), DNS resolution, HTTP/1.1 vs HTTP/2 vs HTTP/3 (QUIC), routing (how packets and requests are routed, NAT, reverse proxies, load balancers), TLS/SSL (handshake, certificates, chains, Let\'s Encrypt/ACME, TLS 1.3), NGINX (server blocks, location matching, reverse proxy, upstream load balancing, TLS termination, caching, rate limiting, headers). Sources: RFCs (9293 TCP, 8446 TLS 1.3, 9110 HTTP, 9000 QUIC), nginx.org docs, MDN, Let\'s Encrypt docs.', slice: 'put NGINX in front of the job board (web + api) with docker: TLS termination with a locally generated certificate, routing /api to the API and / to web, gzip, rate limiting on /api, security headers; verify with curl (handshake, routes, headers, 429).' },
  { name: 'System Design', slug: 'system-design', area: 'Dev', brief: 'General system design concepts: requirements (functional vs non-functional), back-of-the-envelope estimates, scalability (vertical vs horizontal), load balancing, caching layers, databases (SQL vs NoSQL, replication, sharding, partitioning, indexes), consistency models and CAP/PACELC, queues and async processing, event-driven design, rate limiting, idempotency, observability, reliability (timeouts, retries, circuit breakers), CDNs, search, how to run a system design interview. Sources: authoritative references (e.g. the Google SRE book, AWS Well-Architected, Martin Kleppmann\'s published talks/articles, vendor docs); cite what you use and mark opinions as [!ai].', slice: 'a system design document for the job board at scale (millions of jobs, search, alerts, AI matching): requirements, estimates, architecture diagram, data model, scaling and caching decisions, trade-offs; plus one small verified piece of code (e.g. an idempotent apply endpoint or a token-bucket rate limiter) with tests.' },
  { name: 'Project Architectures', slug: 'project-architectures', area: 'Dev', brief: 'How to structure projects: layered architecture, hexagonal (ports and adapters), clean architecture, feature-sliced / feature folders, vertical slices, modular monolith vs microservices vs serverless, monorepo vs polyrepo, domain-driven design basics (bounded contexts, entities, value objects), dependency direction and boundaries, folder structures for frontend (Next/React) and backend (Node/Hono) apps, when each architecture fits. Sources: original articles by the authors (Alistair Cockburn on hexagonal, Robert C. Martin on clean architecture, Martin Fowler on microservices/monoliths), Feature-Sliced Design docs; cite and mark opinions as [!ai].', slice: 'restructure the job board API as a modular monolith with hexagonal boundaries (jobs, applications, auth modules; ports for the DB and AI), showing the folder tree, dependency rules enforced by a lint rule or test, and one feature implemented end to end; type-checked and tested.' },
]

const ALL_TOPIC_NAMES = 'Web Platform, TypeScript, React, Node Backend, Caching, Auth Concepts, SQL, pandas, Web Scraping, Code Quality, Turborepo, Next.js, TanStack Query, nuqs, Tailwind CSS, shadcn ui, Zustand, Sentry, Hono, Better Auth, OpenTelemetry, Drizzle ORM, PostgreSQL, AI SDK, JavaScript, Python, Go, Programming Fundamentals, Networking, System Design, Project Architectures'

const COMMON = [
  'You write notes into the Obsidian vault at ' + VAULT + '. AGENTS.md is already in your context: follow its trust and freshness rules and golden rule 6 (write from the LATEST official docs or authoritative sources you fetch now, never from memory; record versions and fetch date).',
  'Today is 2026-11-29. Lessons about tools and languages get review_after: 2027-05-29; timeless concept notes may use 2028-11-29.',
  'HARD OVERRIDES for this run (they beat AGENTS.md): do NOT run any git command (no pull, commit or push); an orchestrator commits for you. Do NOT edit index.md, log.md, Home.md, dashboard.base, anything in .obsidian/ or .agents/, or any file outside your own topic folder, your own source note and your own raw folder. Other agents are writing other topics at the same time.',
  'Reference examples of the expected quality and shape: notes/Zod/ (lessons) and notes/TanStack Form/ (lessons, a scenario and a capstone). Read one or two before writing.',
  'Verify everything you can. Scratch work goes ONLY in ' + SCRATCH + '/<your-slug>-<kind>/ . A shared PostgreSQL 19.0 server runs at localhost:55432 (user postgres, password postgres): if you need a DB, create your own database named <slug>_<kind>. Other services (e.g. nginx) run as docker containers named sb-<slug>-<name> on free ports; remove them when done. Go is installed (go1.27); Python via uv; Node 24.',
  'Validate Mermaid with: node ' + VAULT + '/.agents/tools/mermaid-check/check.mjs "<files>" . Every [[link]] must resolve to an existing file, except the planned entry notes of other topics.',
  'Planned topics (entry note [[_<Folder>|<Folder>]] in notes/<Folder>/; many are being written right now by other agents): ' + ALL_TOPIC_NAMES + '. Existing topics: TanStack Form, Zod, Job Board (notes/Job Board/_Job Board.md is the shared app spec).',
].join('\n')

function lessonPrompt(t) {
  return COMMON + '\n\n' +
    'YOUR TASK: build the lesson topic "' + t.name + '" (slug ' + t.slug + ').\n' +
    'Scope: ' + t.brief + '\n' +
    'Steps: (1) Read .agents/skills/lesson/SKILL.md and follow it, plus templates/Note.md and templates/Map.md. ' +
    '(2) Fetch the current official docs/sources into raw/2026-11-29 ' + t.slug + '-docs/ (prefer raw markdown from docs GitHub repos; record versions and dates). ' +
    '(3) Write sources/src 2026-11-29 ' + t.slug + ' docs.md (type: source; origin, versions, 3-line summary, verbatim key quotes, notes created). ' +
    '(4) Write the lessons in notes/' + t.name + '/, every file name prefixed with "' + t.name + ' ", sized to the topic (usually 5–10 notes; a ballpark, not a form). Pick a running example that fits this topic and connects to the job board where natural. ' +
    '(5) Write the entry note notes/' + t.name + '/_' + t.name + '.md from templates/Map.md (alias "' + t.name + '", a journey diagram with clickable nodes using `class … internal-link`, a reading-order table, an empty Practice table saying "coming next", a Not-covered list). ' +
    '(6) Link related topics; mark tools without a topic as *no topic yet*. ' +
    '(7) Verify code examples (type-check / run / test) and add a Verified [!ai] callout per note; validate Mermaid and links.\n' +
    'Return the structured summary.'
}

function practicePrompt(t, kind, lessons) {
  const fileName = kind === 'scenario'
    ? '"' + t.name + ' Scenario - <Problem>.md" (choose a clear problem title)'
    : '"' + t.name + ' Capstone - <Project>.md" (a job board slice)'
  const what = kind === 'scenario'
    ? 'ONE scenario note from templates/Scenario.md: a realistic interview question or work task central to ' + t.name + ', with honest alternatives (including options outside the topic), the chain of thought, a step-by-step build, bad practices and a 30-second answer. Size it to the problem.'
    : 'ONE capstone note from templates/Capstone.md that builds this slice of the shared job board (read notes/Job Board/_Job Board.md and follow its names, layout and rules): ' + t.slice + ' Tell it as a story (we want, first idea, why it breaks, so instead, the exact file with commented code, now we have). Full files go in collapsed callouts, byte-identical to the verified code.'
  return COMMON + '\n\n' +
    'YOUR TASK: write ' + what + '\n' +
    'File: notes/' + t.name + '/' + fileName + '. Frontmatter: type ' + kind + ', status draft, topics ["[[_' + t.name + '|' + t.name + ']]"], uses (supporting tools), review_after 2027-05-29.\n' +
    'Read .agents/skills/practice/SKILL.md and .agents/skills/lesson/SKILL.md first, then the topic lessons, which were just written: ' + (lessons && lessons.notes ? lessons.notes.join(', ') : 'see notes/' + t.name + '/') + '. Apply what they teach and link them. Cite facts from sources/src 2026-11-29 ' + t.slug + ' docs.md and the raw docs in raw/2026-11-29 ' + t.slug + '-docs/; fetch more current docs if needed.\n' +
    'Do NOT edit the entry note or the lessons. VERIFY the code for real (type-check, run, tests) and report exactly what passed in a Verified [!ai] callout with versions. Validate Mermaid and links.\n' +
    'Return the structured summary.'
}

const LESSONS_SCHEMA = {
  type: 'object',
  properties: {
    topic: { type: 'string' },
    notes: { type: 'array', items: { type: 'string' } },
    indexLine: { type: 'string' },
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
    file: { type: 'string' },
    trains: { type: 'string' },
    verified: { type: 'string' },
    unsure: { type: 'string' },
  },
  required: ['file', 'trains', 'verified', 'unsure'],
}

const results = await pipeline(
  TOPICS,
  t => agent(lessonPrompt(t), { label: 'lessons: ' + t.name, phase: 'Lessons', schema: LESSONS_SCHEMA }),
  (l, t) => parallel([
    () => agent(practicePrompt(t, 'scenario', l), { label: 'scenario: ' + t.name, phase: 'Practice', schema: PRACTICE_SCHEMA }),
    () => agent(practicePrompt(t, 'capstone', l), { label: 'capstone: ' + t.name, phase: 'Practice', schema: PRACTICE_SCHEMA }),
  ]).then(p => ({ name: t.name, slug: t.slug, area: t.area, lessons: l, practice: p })),
)
return results