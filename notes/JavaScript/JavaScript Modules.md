---
type: concept
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-11-29 javascript docs]]"]
created: 2026-11-29
updated: 2026-12-15
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid, senior]
aliases: [ES modules, ESM, CommonJS, CJS, ESM vs CommonJS, import export, require(esm), import attributes, JSON modules, dynamic import, top-level await, "type: module"]
tags: [enriched, javascript, language, node]
---

# JavaScript Modules

> [!abstract] In one breath
> A **module** is a file with its own scope that shares code through `export` and `import`. **ES modules (ESM)** are the standard and work in browsers and Node; **CommonJS (CJS)**, with `require` and `module.exports`, is Node's older system. New code should be ESM, and Node 22+ lets the two load each other.

## The story

The job feed started as one 400-line `feed.js`. Filters, the `Job` class, API calls and date helpers all share one scope, so a `const page` in one part collides with a `page` in another.
Splitting it into `src/filters.js`, `src/job.js`, `src/api.js` and `src/dates.js` fixes that, but then you have to know which module system each file uses, and an old `legacy-format.cjs` helper from a previous project still uses `require`.

## The picture

```mermaid
flowchart TD
  F["a file Node is asked to load"] --> E{"extension?"}
  E -->|".mjs"| ESM["ES module"]
  E -->|".cjs"| CJS["CommonJS"]
  E -->|".js"| T{"nearest package.json<br/>'type' field?"}
  T -->|"'module'"| ESM
  T -->|"'commonjs'"| CJS
  T -->|"none"| D{"has import/export syntax?"}
  D -->|"yes"| ESM2["ES module<br/>(slower: tried as CJS first)"]
  D -->|"no"| CJS
```
*Node's rules for picking a module system. Being explicit (a `"type"` field or an extension) skips the guessing.*[^1]

## How it works

### 1. ES module syntax
Modules are always in **strict mode** and run in their own scope. Nothing leaks out unless it's exported.[^2]

**Pattern**
```js
// math.js
export const PAGE_SIZE = 20              // named export
export function clamp(n, min, max) { return Math.min(Math.max(n, min), max) }  // named export
export default function format(n) { return n.toLocaleString("en") }           // one default export per module

// main.js
import format, { PAGE_SIZE, clamp } from "./math.js"   // default + named
import * as math from "./math.js"                      // namespace object
```
In Node and in browsers, relative imports need the **full file name**, extension included: `"./math.js"`, not `"./math"`.[^3]

**In the job feed:** `package.json` holds `{ "type": "module" }`, so every `.js` file in the project is ESM.

### 2. Imports are live, read-only views
"The imported values are read-only views of the features that were exported." Only the exporting module can change them, and importers see the change.[^2]

```js
// src/stats.js
export let openCount = 0
export function recordOpen() { openCount += 1 }

// main.js
import { openCount, recordOpen } from "./src/stats.js"
import * as stats from "./src/stats.js"
recordOpen()
openCount          // 1: a live binding, not a copy
stats.openCount = 5  // TypeError: the namespace is read-only
```
Node caches ES modules by URL, so a second `import` of the same file reuses the first evaluation.[^3]

### 3. JSON modules and import attributes (ES2025)
```js
import jobs from "../data/jobs.json" with { type: "json" }   // the attribute is required
```
The `with { type: "json" }` part is an **import attribute**: it tells the runtime to check the file really is JSON. Leave it out and Node throws `ERR_IMPORT_ATTRIBUTE_MISSING`.[^2]

### 4. Dynamic `import()` and top-level `await`
`import()` loads a module on demand and returns a promise of its namespace. It works in CJS files too.[^2]
**Top-level `await`** lets a module wait before its importers run, like one big async function.[^2]
```js
// src/config.js (loadConfig(): any function returning a promise of settings)
export const config = await loadConfig()      // importers wait until this is done

// main.js: only load the heavy chart code when the stats tab opens
const { drawSalaryChart } = await import("./charts.js")
```

### 5. ESM and CommonJS together (Node)
| | ES module | CommonJS |
|---|---|---|
| Syntax | `import` / `export` | `require()` / `module.exports` |
| Loads | asynchronously; top-level `await` allowed | synchronously |
| File location | `import.meta.dirname`, `import.meta.filename` | `__dirname`, `__filename` |
| Top-level `this` | `undefined` | `module.exports` |

**ESM importing CJS:** `module.exports` becomes the default export. Named imports often work too, because Node detects them by static analysis.[^3]
```js
import legacy from "./legacy-format.cjs"           // the whole module.exports object
import { formatSalary } from "./legacy-format.cjs" // detected named export
```

**CJS requiring ESM (`require(esm)`):** available since Node 22.0 / 20.17, and no longer experimental since 25.4.0. It only works if the ES module graph has **no top-level `await`**; otherwise it throws `ERR_REQUIRE_ASYNC_MODULE`.[^4]
```js
// src/legacy-format.cjs
const { summary } = require("./sync-summary.js")   // fine: an ESM file without top-level await
```
Inside an ES module, `createRequire(import.meta.url)` gives you a `require` when you really need one.[^3]

## Use it when / skip it when

| Choose ESM when | Keep CommonJS when |
|---|---|
| any new package or app (the job board monorepo) | maintaining an old package whose users `require()` it on Node < 20.17 |
| code runs in the browser too | a tool's config file format demands it |

> [!ai] Which to pick in 2026
> With `require(esm)` stable, a new package can ship ESM only. Dual ESM+CJS builds mainly matter for libraries that still support old Node lines.

## Gotchas

> [!warning] Ambiguous `.js` files are slower
> Without a `"type"` field, Node tries a `.js` file as CommonJS, then re-parses it as ESM when it finds `import`. Set `"type"` explicitly.[^1]

> [!warning] No `__dirname` in ESM
> Use `import.meta.dirname` and `import.meta.filename`.[^3]

> [!warning] Browser module scripts are deferred and need a server
> `<script type="module">` doesn't run from `file://`, and runs after the HTML is parsed (module scripts are deferred automatically). Module requests use CORS, so serve the page with a local HTTP server.[^5]

## Review exercise

Two parts of the dashboard expect one shared store. Their module URLs decide whether they get it.[^lab]

**What does dynamic import resolve to?** It resolves to the module namespace. A default export is available through its default property.

Static imports expose live bindings during linking. Dynamic import returns a promise for a namespace. Resolve a small allowlist of optional views and handle a rejected import at the view boundary.[^lab]

### Do two imports run initialization twice? #level/mid

Repeated imports of the same resolved ESM URL in one loader normally reuse the module and its state.[^lab]

```mermaid
flowchart LR
  A["Resolve"] --> B["Evaluate"] --> C["Reuse"]
```
*Resolve → Evaluate → Reuse in the example below.*[^lab]

Use `src/modules.mjs` for this isolated job-feed exercise. Run `node src/modules.mjs`.

```js
import assert from "node:assert/strict"
const url = "data:text/javascript,export const store = new Map()"
const a = await import(url)
const b = await import(url)
const c = await import(url+"#other") // different URL
assert.equal(a.store,b.store)
assert.notEqual(a.store,c.store)
```

### What can break #level/senior

**Why avoid adding timestamps to every import?** Node treats different query strings or fragments as distinct URLs. Unique identities can duplicate state and keep module records alive.[^lab]

**When does a circular import fail?** A cycle can link successfully. Reading a live lexical binding before its module initializes it throws ReferenceError. Defer the read or extract the shared dependency.[^lab]

### Try it before reading the answer

Mutate a.store and check both other imports.

> [!example]- One way to check your solution
> The identical URL sees the entry through b. The distinct fragment has a separate store.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- `src/utils.js` has `export` but no `package.json` sits above it. What happens?
> Node tries it as CommonJS, fails on `export`, and re-runs it as ESM: it works, but slower. Add `"type": "module"`.

> [!question]- Can a CommonJS file `require()` an ES module?
> Yes on Node 22+ (and 20.17+), if that module graph has no top-level `await`.

> [!question]- Why does `import { openCount }` show a new value after `recordOpen()`?
> Imports are live bindings to the exporter's variable, not copies.

> [!ai] Verified (2026-11-29, Node 24.22.3 and 26.13.1)
> A test project with `"type": "module"` ran every snippet: the live binding, the read-only namespace `TypeError`, the JSON import and the error without its attribute, default and named imports of a `.cjs` file, `require(esm)`, `ERR_REQUIRE_ASYNC_MODULE` for a module with top-level `await`, and `import.meta.dirname`.
> The browser rules (deferred, no `file://`) come from MDN and were not run here.

## Related

[[TypeScript Modules]] (how `tsc` resolves these) · [[_Node Backend|Node Backend]] · Turborepo *no topic yet* (packages in the job board monorepo) · [[JavaScript Scope and Closures]] · [[JavaScript this Keyword]]

[^1]: [[src 2026-11-29 javascript docs]]: Node docs, packages → Determining module system
[^2]: [[src 2026-11-29 javascript docs]]: MDN, JavaScript modules (strict mode, read-only imports, JSON modules, dynamic import, top-level await)
[^3]: [[src 2026-11-29 javascript docs]]: Node docs, esm (mandatory file extensions, caching, CommonJS interop, no `__dirname`)
[^4]: [[src 2026-11-29 javascript docs]]: Node docs, modules → Loading ECMAScript modules using `require()`
[^5]: [[src 2026-11-29 javascript docs]]: MDN, Using modules on the web

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN modules and Node ESM resolution. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 6 of 62
> [[JavaScript Prototypes and Classes|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Event Loop|Next → Event Loop]]
