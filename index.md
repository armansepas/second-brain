# Index

Every topic in the vault, one line each. Start here, then open a topic's map, which lists its notes.
The human-facing live dashboard is [[Home]].

## Dev

- [[_TanStack Form|TanStack Form]]: headless, type-inferred React form library; 9 lessons + a scenario and a capstone (v1.33.6)
- [[_Zod|Zod]]: TypeScript-first schema validation; parse, infer, objects, refinements, error messages (6 notes, v4.6.7)
- [[_TypeScript|TypeScript]]: types, unions and narrowing, generics, utility/mapped/conditional types, satisfies, modules and strict tsconfig, built on the job board's domain model (v7.0.2, the native Go compiler, as of 2026-11)
- [[_Auth Concepts|Auth Concepts]]: authn vs authz, Argon2id, session cookies, CSRF/SameSite, JWT, refresh rotation, token storage vs XSS, OAuth/OIDC + PKCE, RBAC (OWASP + OAuth RFCs, as of 2026-11)
- [[_Web Platform|Web Platform]]: HTTP methods, status codes and headers, fetch, cookies
- [[_Caching|Caching]]: app and HTTP caching: cache-aside and other patterns, keys, TTL and invalidation, stampede protection, LRU vs Redis/Valkey, Cache-Control, ETag/304, CDNs (RFC 9111/5861, Redis 8.12, Valkey 9.2, as of 2026-11)
- [[_pandas|pandas]]: Python DataFrames for cleaning, grouping, joining, reshaping and time series, built up as the job board's nightly analytics script (pandas 3.1.1, 2026-11)
- [[_React|React]]: components, props, state and re-rendering, every built-in hook, rules of hooks and custom hooks, Actions and forms, Suspense, error boundaries and React Compiler, built around the job board's jobs page (react 19.3.1, Compiler 1.0, as of 2026-11)
- [[_Code Quality|Code Quality]]: linters, formatters and Git hooks for a TS monorepo: Biome 2.6.9 or Oxlint 1.95 + Oxfmt 0.80, editor setup, Husky 9 + lint-staged 17, commitlint 21, CI (as of 2026-11)
- [[_Web Scraping|Web Scraping]]: fetch with httpx, parse with Beautiful Soup/selectolax, CSS selectors, robots.txt (RFC 9309), throttling, retries with backoff, pagination, Playwright for JS pages, an API when there is one, CSV/JSON Lines output; it fills the Job Board from the Fake Python sandbox (httpx 0.29.0, bs4 4.15.0, selectolax 1.0.2, Playwright 1.65.2, as of 2026-11)
- [[_SQL|SQL]]: relational modeling, constraints, joins, aggregation, CTEs, indexes, transactions and zero-downtime migrations in raw SQL (standard vs PostgreSQL marked), mirrored in Drizzle. PostgreSQL 19.0, drizzle-orm 1.0.0-rc.6 (2026-11)
- [[_Node Backend|Node Backend]]: HTTP backends on plain Node.js 26.13.1 LTS: event loop, ESM and type stripping, --env-file config, node:http, middleware (onion and next()), errors, JSON logging, graceful shutdown, streams, fetch, node:test (as of 2026-11)

## Projects

- [[_Job Board|Job Board]]: the shared app every topic's capstone builds a slice of

## Ideas

_(none yet)_

## Life

_(none yet)_
