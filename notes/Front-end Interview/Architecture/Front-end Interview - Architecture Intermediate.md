---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[Project Architectures Monorepo vs Polyrepo]]", "[[TypeScript Modules]]", "[[Project Architectures Feature-Sliced Design]]", "[[Project Architectures Feature Folders and Vertical Slices]]", "[[Project Architectures Folder Structures for Next.js and Hono]]"]
questions: 3
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [mid]
aliases: []
tags: [interview, front-end-interview, architecture]
---

# Front-end Interview - Architecture Intermediate

> [!abstract] What this covers
> Working inside a monorepo: choosing Nx or Turborepo, sharing code between apps and laying out a large React codebase. SnappBox, Azki and Tapsell ask for this ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q2 · medium · Nx vs Turborepo? #level/mid

> [!success]- Answer
> **Short answer:** Both build a **task graph** from your workspace and **cache** task outputs locally and remotely, so unchanged work is never repeated. **Nx** is a fuller platform: project inference through plugins, code generators, `nx affected`, a project graph UI and module-boundary lint rules. **Turborepo** is smaller and focuses on running and caching `package.json` scripts with little configuration.
>
> **Why:** Both get their speed from hashing a task's inputs (source files, dependencies, env vars, config) and replaying the cached outputs on a hit.
>
> ```json
> // turbo.json
> { "tasks": {
>     "build": { "dependsOn": ["^build"], "outputs": ["dist/**", ".next/**", "!.next/cache/**"] },
>     "test":  { "dependsOn": ["^build"] },
>     "lint":  {} } }
> ```
> ```bash
> npx nx affected -t lint test build --base=origin/main   # only projects touched by this PR
> npx turbo run build --filter=...[origin/main]            # Turbo's equivalent filter
> ```
>
> How to choose: Nx for big organizations that want guardrails (generators, enforced boundaries) and support for many languages. Turborepo for a JS-only repo that wants something minimal. Either one with remote caching (Nx Cloud, Vercel, or self-hosted) cuts CI time a lot. SnappBox names Nx.
>
> **Example: a stale cache hit that shipped the wrong API URL**
>
> ```json
> // ✗ Bug: NEXT_PUBLIC_API_URL changed for production, but turbo saw no input change
> $ NEXT_PUBLIC_API_URL=https://api.example.ir turbo run build --filter=web
> web:build: cache hit, replaying logs 8f3a2c1d9e0b
> // → production bundle still calls https://staging-api.example.ir
>
> // ✓ Fix (turbo.json): declare env vars as task inputs
> { "tasks": {
>     "build": {
>       "dependsOn": ["^build"],
>       "env": ["NEXT_PUBLIC_*", "SENTRY_RELEASE"],
>       "outputs": [".next/**", "!.next/cache/**"] } } }
>
> $ NEXT_PUBLIC_API_URL=https://api.example.ir turbo run build --filter=web
> web:build: cache miss, executing 1b7d4e6a0c3f
>
> // Nx equivalent (nx.json)
> { "targetDefaults": { "build": { "inputs": ["default", "^default",
>     { "env": "NEXT_PUBLIC_API_URL" }], "cache": true } } }
> ```
>
> A cache is only as correct as its declared inputs. An env var inlined into the bundle that isn't listed in `env` (or `inputs` in Nx) gives a wrong cache hit, and you don't notice until production.
>
> **Common wrong answer:** "Turborepo is a package manager." It runs tasks on top of pnpm, npm or yarn workspaces.
>
> **Follow-ups:** "What breaks caching?" → Undeclared inputs (env vars not listed, generated files) give stale hits or constant misses.
>
> **Learn it:** [[Project Architectures Monorepo vs Polyrepo]]

### Q3 · medium · How do you share code between apps? #level/mid

> [!success]- Answer
> **Short answer:** Put shared code in **internal packages** (`packages/ui`, `packages/api-client`) with an explicit public API through the `exports` field, link them with workspace dependencies (`"@acme/ui": "workspace:*"`), and either build them or let apps compile the TS source directly. Use Changesets for versioning only if the packages are published outside the repo.
>
> **Why:** An explicit `exports` map stops deep imports into internals, so the package can be refactored safely.
>
> ```json
> // packages/ui/package.json
> { "name": "@acme/ui",
>   "exports": { ".": "./src/index.ts", "./button": "./src/button/index.ts" },
>   "sideEffects": ["*.css"],
>   "peerDependencies": { "react": "^19" } }
> ```
>
> Decisions to explain:
> - **Just-in-time vs built packages:** exporting the TS source is simplest (the app's bundler compiles it). Built packages (`tsup`, `vite build --lib`) are needed when they're published or used by tools that can't compile TS.
> - **TypeScript:** project references (`composite: true`) or path aliases. References give incremental type-checking.
> - **React as a peer dependency**, so the app never ends up with two copies of React (which breaks hooks).
> - **Split by reason to change:** UI kit, API client, utils and config presets (eslint, tsconfig) as separate packages. Avoid a giant `shared` package everything depends on.
>
> **Example: "Invalid hook call" from a shared package (bug and fix)**
>
> ```json
> // Browser error after using @acme/ui in apps/admin:
> //   Invalid hook call. Hooks can only be called inside of the body of a
> //   function component. … 3. You might have more than one copy of React
> //   in the same app.
>
> $ pnpm why react --filter admin
> admin  → react 19.1.0
> @acme/ui → react 18.3.1        ← a second copy
>
> // ✗ packages/ui/package.json
> { "dependencies": { "react": "^18.3.0" } }
>
> // ✓ React is provided by the app, not the library
> { "name": "@acme/ui",
>   "peerDependencies": { "react": "^19.0.0", "react-dom": "^19.0.0" },
>   "devDependencies":  { "react": "^19.1.0", "react-dom": "^19.1.0" },
>   "exports": { ".": "./src/index.ts" } }
>
> $ pnpm install && pnpm why react --filter admin
> admin  → react 19.1.0
> @acme/ui → react 19.1.0        ← one copy, hooks work
> ```
>
> Any library that uses hooks or context (React, a router, a query client) must list it as a peer dependency. Otherwise each package may bring its own copy, and React's internal state is split between them.
>
> **Common wrong answer:** "Copy the component into each app." The copies drift and bugs get fixed in only one place.
>
> **Follow-ups:** "Why `sideEffects`?" → It tells bundlers which files can be dropped by tree shaking.
>
> **Learn it:** [[TypeScript Modules]] · [[Project Architectures Monorepo vs Polyrepo]]

### Q4 · medium · How do you structure a large React app's folders? #level/mid

> [!success]- Answer
> **Short answer:** Group by **feature or domain**, not by technical type. Each feature (`features/orders`) holds its UI, hooks, API calls and model. Shared, generic code lives in lower layers (`shared/ui`, `shared/lib`). Dependencies point one way, from app to features to shared, and lint rules enforce it. Feature-Sliced Design formalizes this.
>
> **Why:** A type-based structure (`components/`, `hooks/`, `services/`) scatters one feature across the whole tree, so every change touches five folders and nobody owns anything. Feature folders keep changes local and make deleting a feature easy.
>
> ```text
> src/
> ├─ app/            # routing, providers, global styles
> ├─ pages/          # route compositions (or Next's app/)
> ├─ features/
> │  ├─ order-tracking/{ui,model,api,index.ts}
> │  └─ checkout/{ui,model,api,index.ts}
> ├─ entities/       # FSD: domain objects (order, courier)
> └─ shared/         # ui kit, lib, api client, config
> ```
>
> Rules: each feature exports through `index.ts`; features don't import each other's internals (compose them in pages, or move shared logic down to `entities`); colocate tests and stories. In Next.js App Router, keep `app/` thin (routes, layouts) and import from `features/`.
>
> **Example: enforcing feature public APIs with plain ESLint**
>
> ```js
> // eslint.config.js
> export default [{
>   files: ["src/**/*.{ts,tsx}"],
>   rules: {
>     "no-restricted-imports": ["error", { patterns: [{
>       group: ["@/features/*/*"],          // anything deeper than the feature root
>       message: "Import from the feature's public API, e.g. '@/features/cart'.",
>     }] }],
>   },
> }];
>
> // src/features/cart/index.ts (the public API)
> export { CartDrawer } from "./ui/CartDrawer";
> export { useCart } from "./model/useCart";
> export type { CartLine } from "./model/types";
>
> // src/features/checkout/ui/Summary.tsx
> import { useCartStore } from "@/features/cart/model/cart.store";   // ✗
> // $ npx eslint src
> // src/features/checkout/ui/Summary.tsx
> //   1:1  error  '@/features/cart/model/cart.store' import is restricted from being
> //               used by a pattern. Import from the feature's public API, e.g.
> //               '@/features/cart'  no-restricted-imports
> import { useCart } from "@/features/cart";                          // ✓
> ```
>
> Now the cart team can rename or move `cart.store.ts` freely. Only `index.ts` is a contract, and CI catches anyone who reaches past it.
>
> **Common wrong answer:** "There's one correct structure." What matters is consistency and enforced dependency direction.
>
> **Follow-ups:** "Two features need the same thing?" → Move it down a layer, to an entity or shared.
>
> **Learn it:** [[Project Architectures Feature-Sliced Design]] · [[Project Architectures Feature Folders and Vertical Slices]] · [[Project Architectures Folder Structures for Next.js and Hono]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Architecture Basics]] · [[Front-end Interview - Architecture Senior]] · [[Front-end Interview - Architecture Expert]]

> [!lesson-nav] Front-end Interview · 50 of 63
> [[Front-end Interview - Architecture Basics|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Architecture Senior|Next → Architecture Senior]]
