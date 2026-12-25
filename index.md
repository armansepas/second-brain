# Index

Every topic in the vault, one line each. Start here, then open a topic's map, which lists its notes.
The human-facing live dashboard is [[Home]].

[[_Programming Fundamentals|Start the reading journey →]] · Follow **Next** at the end of each note, or jump to any topic below.

## Dev

- [[_Rust|Rust]] — 18 beginner lessons from Cargo and ownership to a tested job board and a server-rendered RustJX page
- [[_TanStack Form|TanStack Form]]: headless, type-inferred React form library; 9 lessons + a scenario and a capstone (v1.33.6)
- [[_Zod|Zod]]: TypeScript-first schema validation; parse, infer, objects, refinements, error messages (6 notes, v4.6.7)
- [[_TypeScript|TypeScript]] — 27 lessons from job cards to typed API clients and packages, [[TypeScript What Is New|updates]], an analytics scenario, a capstone and [[_TypeScript Interview|144 interview questions]]
- [[_Auth Concepts|Auth Concepts]]: authn vs authz, Argon2id, session cookies, CSRF/SameSite, JWT, refresh rotation, token storage vs XSS, OAuth/OIDC + PKCE, RBAC (OWASP + OAuth RFCs, as of 2026-11)
- [[_Web Platform|Web Platform]]: HTTP methods, status codes and headers, fetch, cookies
- [[_Caching|Caching]]: app and HTTP caching: cache-aside and other patterns, keys, TTL and invalidation, stampede protection, LRU vs Redis/Valkey, Cache-Control, ETag/304, CDNs (RFC 9111/5861, Redis 8.12, Valkey 9.2, as of 2026-11)
- [[_pandas|pandas]]: Python DataFrames for cleaning, grouping, joining, reshaping and time series, built up as the job board's nightly analytics script (pandas 3.1.1, 2026-11)
- [[_React|React]]: components, props, state and re-rendering, every built-in hook, rules of hooks and custom hooks, Actions and forms, Suspense, error boundaries and React Compiler, built around the job board's jobs page (react 19.3.1, Compiler 1.0, as of 2026-11)
- [[_Code Quality|Code Quality]]: linters, formatters and Git hooks for a TS monorepo: Biome 2.6.9 or Oxlint 1.95 + Oxfmt 0.80, editor setup, Husky 9 + lint-staged 17, commitlint 21, CI (as of 2026-11)
- [[_Web Scraping|Web Scraping]]: fetch with httpx, parse with Beautiful Soup/selectolax, CSS selectors, robots.txt (RFC 9309), throttling, retries with backoff, pagination, Playwright for JS pages, an API when there is one, CSV/JSON Lines output; it fills the Job Board from the Fake Python sandbox (httpx 0.29.0, bs4 4.15.0, selectolax 1.0.2, Playwright 1.65.2, as of 2026-11)
- [[_SQL|SQL]] — 19 lessons on relational design, queries, windows, writes and migrations, [[SQL What Is New|updates]] and [[_SQL Interview|72 interview questions]]
- [[_PostgreSQL|PostgreSQL]] — 20 senior lessons on concurrency, plans, data layout, tenancy, replication and recovery, [[PostgreSQL What Is New|updates]] and [[_PostgreSQL Interview|132 interview questions]]
- [[_Drizzle ORM|Drizzle ORM]] — 36 lessons on a TypeScript job board with PostgreSQL 19, schema design, queries, transactions and migrations, [[Drizzle What Is New|stable and preview updates]] and [[_Drizzle ORM Interview|132 interview questions]]
- [[_Node Backend|Node Backend]]: HTTP backends on plain Node.js 26.13.1 LTS: event loop, ESM and type stripping, --env-file config, node:http, middleware (onion and next()), errors, JSON logging, graceful shutdown, streams, fetch, node:test (as of 2026-11)
- [[_Go|Go]]: Go 1.27 from zero to a tested concurrent JSON API (modules, structs, interfaces, errors, generics incl. generic methods, goroutines/channels, sync/context, net/http routing, encoding/json + json/v2, testing and tooling)
- [[_System Design|System Design]]: requirements and estimates, scaling and load balancing, caching and CDNs, databases and sharding, consistency (CAP and PACELC), queues and events, idempotency and rate limiting, reliability, observability, search, and the interview playbook, all built on the Job Board example
- [[_Project Architectures|Project Architectures]]: how to structure projects, covering layered, hexagonal, clean, DDD basics, feature folders and vertical slices, Feature-Sliced Design, monolith vs microservices vs serverless, and monorepo vs polyrepo, plus tested job-board layouts for Next.js and Hono
- [[_JavaScript|JavaScript]] — 51 lessons from core methods to algorithms and proofs, browser and Node.js engineering, six library comparisons, [[JavaScript What Is New|updates]], [[JavaScript Fetch and Cancellation|Fetch]], ten scenarios, a capstone, [[_JavaScript Interview|204 interview questions]] and [[JavaScript Game - Foundations|a game]]
- [[_Networking|Networking]]: practical networking from TCP/IP, DNS, TCP/UDP, NAT and proxies to TLS 1.3 + Let's Encrypt, HTTP/1.1–3 (QUIC) and NGINX (routing, load balancing, TLS termination, caching, rate limiting), following one job board request hop by hop
- [[_Programming Fundamentals|Programming Fundamentals]]: language-agnostic fundamentals: how code runs (compiled, interpreted, JIT), stack, heap and GC, Big-O, arrays/lists/stacks/queues, hash maps, trees/heaps/tries, graphs (BFS/DFS), searching and sorting, recursion and DP, paradigms, SOLID, error handling, concurrency, testing, built on the job board's nightly import (as of 2026-11)
- [[_Python|Python]] — 53 lessons from [[Python Setup with uv|a first program]] to concurrency, packages, HTTP, CLI and data processing, plus [[Python What Is New|updates]] and [[_Python Interview|120 interview questions]]
- [[_Pydantic|Pydantic]] — 4 lessons on typed input, validators, serialization and settings, plus [[Pydantic What Is New|updates]] and [[_Pydantic Interview|12 interview questions]]
- [[_SQLAlchemy|SQLAlchemy]] — 8 lessons on the async ORM, Psycopg, Alembic, transaction boundaries and concurrency, plus [[SQLAlchemy What Is New|updates]] and [[_SQLAlchemy Interview|24 interview questions]]
- [[_AI Fundamentals|AI Fundamentals]] — 20 lessons and 20 Python experiments from planning and probability to neural networks, transformers and retrieval, [[_AI Fundamentals#Coverage|coverage]] and [[_AI Fundamentals Interview|72 interview questions]]
- [[_FastAPI|FastAPI]] — 24 lessons with a [[FastAPI RAG Local Lab|multi-agent RAG application]], a companion Job Board, [[FastAPI What Is New|updates]] and [[_FastAPI Interview|72 interview questions]]
- [[_LangChain|LangChain]] — 6 lessons on retrieval, vector search, tool calls, model providers and citations, plus [[LangChain What Is New|updates]] and [[_LangChain Interview|12 interview questions]]
- [[_LangGraph|LangGraph]] — 4 lessons on parallel agents, state, answer assembly and recovery, plus [[LangGraph What Is New|updates]] and [[_LangGraph Interview|12 interview questions]]
- [[_Git|Git]]: the model under the commands: objects, refs and HEAD, the three areas, history ranges, merge vs rebase, conflicts, remotes and force-with-lease, reset/revert/reflog recovery, stash/worktree/bisect, workflows, SSH host aliases for multiple accounts (git 2.56.1, as of 2026-11)
- [[_Elasticsearch|Elasticsearch]]: search engine next to Postgres: indices, shards and the inverted index, mappings and analyzers (synonyms), Query DSL and relevance tuning, pagination, facets, the typed Node client, ES|QL, vector and hybrid search (RRF), zero-downtime reindexing, syncing from Postgres with external versions, shards and scaling, built as the job board's search (Elasticsearch 9.5.7, @elastic/elasticsearch 9.5.1, as of 2026-12)
- [[_Front-end Interview|Front-end Interview]]: senior frontend interview bank from 5 Tehran job postings (SnappBox, Azki, SnappShop, Tapsell, Hamrah Mechanic): 181 questions in 15 category subfolders, Basics → Expert, plus 20 one-off flashcards (draft, model knowledge, as of 2026-12)

## Projects

- [[_Job Board|Job Board]]: the shared app every topic's capstone builds a slice of

## Ideas

_(none yet)_

## Life

_(none yet)_
