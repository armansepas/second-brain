---
type: concept
status: draft
sources: ["[[src 2026-12-16 typescript projects and releases]]", "[[src 2026-12-16 typescript language and compiler]]", "[[src 2026-11-29 typescript docs]]"]
created: 2026-11-29
updated: 2026-12-16
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid, senior]
aliases: [import type, verbatimModuleSyntax, moduleResolution, bundler vs nodenext, ES modules]
tags: [enriched, typescript, language, modules]
---

# TypeScript Modules

> [!abstract] In one breath
> TypeScript uses standard ES module syntax (`import`/`export`), plus `import type` for imports that only carry types. The `module` and `moduleResolution` settings must match **who runs the code**: `bundler` for apps built by Vite or Next.js, `nodenext` for code Node.js runs itself.

## The story

The job board monorepo (see [[_Job Board|Job Board]]) has two kinds of code: `apps/web` is built by Next.js's bundler, and `apps/api` is a Hono server that Node.js runs directly.
The same `import { Job } from "./types"` works in one and fails in the other, because Node requires file extensions and a bundler doesn't.
And `Job` is only a type, so it must vanish from the output, while `JOB_STATUSES` is a real value that must stay.

## The picture

```mermaid
flowchart TD
  Q{"Who resolves the imports<br/>at runtime?"} -->|"a bundler<br/>(Next.js, Vite)"| B["module: esnext<br/>moduleResolution: bundler<br/>noEmit: true"]
  Q -->|"Node.js runs tsc output"| N["module: nodenext<br/>imports need .js"]
  Q -->|"Node.js runs .ts directly<br/>(type stripping)"| S["module: nodenext<br/>erasableSyntaxOnly<br/>imports use .ts"]
  B --> W["apps/web"]
  N --> A["apps/api (built)"]
  S --> A2["apps/api (dev, scripts)"]
```
*"A single tsconfig.json can only represent a single environment", so each app gets its own settings.*[^1]

## How it works

### 1. A file is a module if it imports or exports
"Any file containing a top-level `import` or `export` is considered a module." Anything else is a global **script**. Add `export {}` to turn a file into a module.[^2]

### 2. Type-only imports
Types are erased, so an import used only for types must disappear from the JavaScript. Mark it explicitly:[^3]
```ts
import type { Job } from "./types.js"                 // whole import is types: removed from output
import { type Job, JOB_STATUSES } from "./types.js"  // inline: Job removed, JOB_STATUSES kept
```
This lets tools that compile one file at a time (Babel, swc, esbuild) know what to remove.[^3]

With **`verbatimModuleSyntax`** on (recommended, and in `tsc --init`), forgetting `type` is an error, so the output is exactly what you wrote:[^4]
```text
error TS1484: 'Job' is a type and must be imported using a type-only import when 'verbatimModuleSyntax' is enabled.
```
The compiled `apps/api/dist/app.js` keeps only the value import: `import { JOB_STATUSES } from "./types.js";` (real output).

### 3. `bundler` vs `nodenext`

| | `moduleResolution: "bundler"` | `module: "nodenext"` |
|---|---|---|
| For | code a bundler builds (`apps/web`) | code Node.js runs (`apps/api`) |
| Relative imports | `"./types"` is fine | need the extension: `"./types.js"` |
| `tsc` emits JS? | usually `noEmit`: the bundler builds | yes, or Node strips types |
| Docs' recommended set | `module: esnext`, `noEmit`, `allowImportingTsExtensions`, `verbatimModuleSyntax` | `module: nodenext`, `verbatimModuleSyntax` |
[^1]

Under `nodenext`, an extensionless import fails (real `tsc` 7.0.2 output):
```text
error TS2835: Relative import paths need explicit file extensions in ECMAScript imports when '--moduleResolution' is 'node16' or 'nodenext'. Did you mean './types.js'?
```
You write `.js` even though the file on disk is `types.ts`: the import names the file that will exist after compiling.

### 4. Running `.ts` directly in Node
Node.js runs TypeScript files by **stripping types**, so only syntax that can simply be erased is allowed.[^5]
**`erasableSyntaxOnly`** makes `tsc` reject the rest: `enum`, `namespace` with runtime code, constructor parameter properties, `import =`/`export =`.[^5]
```text
enum Color { Red }
→ error TS1294: This syntax is not allowed when 'erasableSyntaxOnly' is enabled.
```
To import `./types.ts` with the real extension *and* still emit JavaScript, add **`rewriteRelativeImportExtensions`**: it rewrites `.ts` to `.js` in the output.[^6]

> [!example]- `apps/api/tsconfig.json`: runs with `node src/app.ts` and also builds to `dist/`
> ```jsonc
> {
>   "compilerOptions": {
>     "module": "nodenext",                     // Node's own ESM rules
>     "verbatimModuleSyntax": true,             // type imports must say `type`
>     "erasableSyntaxOnly": true,               // only syntax Node can strip
>     "rewriteRelativeImportExtensions": true,  // "./types.ts" → "./types.js" in dist
>     "rootDir": "./src",                       // required since 6.0 when sources live in src/
>     "outDir": "dist",
>     "types": ["node"]                         // since 6.0 nothing is loaded by default
>   },
>   "include": ["src"]
> }
> ```
> With `"type": "module"` in `apps/api/package.json`. Both `node src/app.ts` and `node dist/app.js` printed the same output.

### 5. What TypeScript 6/7 removed
These module options are now hard errors in 7.0 (as of 2026-11):[^7]
- `moduleResolution: node` / `node10` and `classic` → use `nodenext` or `bundler`.
- `module: amd`, `umd`, `systemjs`, `none` → use `esnext` or `preserve`.
- `baseUrl` → write `paths` relative to the project root instead.
- `import … asserts { … }` → `import … with { type: "json" }`.

## Gotchas

> [!warning] `rootDir` is no longer guessed
> Since 6.0 `rootDir` defaults to the tsconfig folder. With sources in `src/` and an `outDir`, tsc 7.0.2 stops with *TS5011: The common source directory of 'tsconfig.json' is './src'. The 'rootDir' setting must be explicitly set*. Set `"rootDir": "./src"`.[^7]

> [!warning] `process` is suddenly unknown
> `types` defaults to `[]` since 6.0, so `@types/node` isn't loaded automatically: *TS2591: Cannot find name 'process'*. Add `"types": ["node"]`.[^7]

## Trace an import into emitted JavaScript

Loading the job registry registers a formatter. Importing its Job type alone must not be relied on to perform that work.[^dec16]

#level/mid A type-only import disappears. A separate side-effect import explicitly asks the host to evaluate a module. With verbatimModuleSyntax, value imports remain visible and incompatible file formats surface during checking.[^dec16]

**Try it** · Create the files below at the indicated paths in one empty scratch folder. Predict the result before running it.

**`package.json`**

```json
{"type":"module"}
```

**`registry.ts`**

```ts
// This log stands in for registration.
export type Job = { title: string };
console.log("registered");
```

**`main.ts`**

```ts
import type { Job } from "./registry.js";
import "./registry.js"; // Keep the registration.
const job: Job = { title: "QA" };
console.log(job.title);
```

> [!example]- tsconfig.json
> ```json
> {
>   "compilerOptions": {
>     "target": "es2022",
>     "module": "nodenext",
>     "strict": true,
>     "outDir": "dist",
>     "rootDir": ".",
>     "noUncheckedIndexedAccess": true,
>     "exactOptionalPropertyTypes": true,
>     "verbatimModuleSyntax": true
>   },
>   "include": [
>     "*.ts",
>     "*.tsx",
>     "*.js"
>   ]
> }
> ```

Run `tsc -p . && node dist/main.js` from the scratch folder.

**Result** · The explicit side-effect import causes registered to print before QA. Remove that import to see only QA.[^dec16]

#level/senior In a NodeNext ESM project, write relative specifiers for the output host. A .js specifier can resolve to a .ts source during checking. A paths alias changes compiler resolution without rewriting the emitted string. Verify the build in the same host that will run it.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `registered · QA`.

Continue with [[TypeScript Package Exports]].

## Check yourself

> [!question]- Why does `import { Job }` fail under `verbatimModuleSyntax` when `Job` is an interface?
> The import would be kept in the output, but there's no runtime `Job` to import. Write `import type` or `{ type Job }`.

> [!question]- When must relative imports include `.js`?
> Under `module`/`moduleResolution` `nodenext` (or `node16`), because Node's ES module loader needs the exact file name.

> [!question]- What does `erasableSyntaxOnly` protect you from?
> Using TypeScript syntax with runtime meaning (`enum`, parameter properties, namespaces) that Node's type stripping can't run.

> [!ai] Verified (2026-11-29, typescript 7.0.2, Node 24.22)
> All five errors (TS1484, TS2835, TS1294, TS5011, TS2591) were produced by `tsc` 7.0.2 in a scratch package with `"type": "module"`. The `apps/api` config compiled, `dist/app.js` kept only the value import with a `.js` extension, and `node src/app.ts` and `node dist/app.js` printed the same output.

## Related

[[TypeScript tsconfig and Strict Options]] · [[TypeScript Overview]] · [[_Node Backend|Node Backend]] · Next.js · Turborepo (the monorepo's shared config)

[^1]: [[src 2026-11-29 typescript docs]]: modules guide Choosing Compiler Options (I'm using a bundler; I'm compiling and running the outputs in Node.js)
[^2]: [[src 2026-11-29 typescript docs]]: handbook Modules (How JavaScript Modules are Defined; Non-modules)
[^3]: [[src 2026-11-29 typescript docs]]: handbook Modules (`import type`; Inline `type` imports)
[^4]: [[src 2026-11-29 typescript docs]]: TSConfig `verbatimModuleSyntax`; release notes 5.0 (`--verbatimModuleSyntax`)
[^5]: [[src 2026-11-29 typescript docs]]: TSConfig `erasableSyntaxOnly`
[^6]: [[src 2026-11-29 typescript docs]]: TSConfig `rewriteRelativeImportExtensions`
[^7]: [[src 2026-11-29 typescript docs]]: Announcing TypeScript 7.0 (Updates Since 5.x, and New Behaviors from 6.0); release notes 6.0 (`rootDir`, `types`)

[^dec16]: [[src 2026-12-16 typescript projects and releases]] · [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 21 of 30
> [[TypeScript JSX and Component Props|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript tsconfig and Strict Options|Next → tsconfig and Strict Options]]
