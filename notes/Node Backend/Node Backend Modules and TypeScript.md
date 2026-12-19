---
type: howto
status: draft
sources: ["[[src 2026-11-29 node-backend docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [Node ESM, ES modules in Node, type stripping, run TypeScript in Node, import.meta.dirname, subpath imports]
tags: [node, backend, esm, typescript]
---

# Node Backend Modules and TypeScript

> [!abstract] In one breath
> Put `"type": "module"` in `package.json`, write `import`/`export` with **full file extensions**, and Node 26 runs your `.ts` files directly by **stripping the types**. `tsc` only checks types; it doesn't build anything.

## The story

You start `apps/api` and immediately face old Node questions: `require` or `import`? Do I need a build step for TypeScript? Why is `__dirname` undefined?
On Node 26 the answers are short: ESM everywhere, no build step for erasable TypeScript, and `import.meta.dirname`.
The traps are the few TypeScript features Node can't strip, and imports without extensions.

## The picture

```mermaid
flowchart LR
  F["src/app.ts"] --> Q{"which module system?"}
  Q -->|".mts / .mjs"| ESM["ES module"]
  Q -->|".cts / .cjs"| CJS["CommonJS"]
  Q -->|".ts / .js"| P{"nearest package.json<br/>type field?"}
  P -->|"module"| ESM
  P -->|"commonjs"| CJS
  P -->|"none"| D{"ESM syntax<br/>in the file?"}
  D -->|yes| ESM
  D -->|no| CJS
  ESM --> S["strip types → run<br/>(no type check)"]
```
*Explicit markers win: the extension first, then `"type"`. Only without either does Node sniff the source for `import`/`export`, which costs startup time, so always set `"type"`.*[^1][^2]

## How it works

### 1. Turn on ESM for the package
**Pattern:** one field in the nearest `package.json`.
```json
{ "type": "module" }
```

**In the job board API** (`apps/api/package.json`, because the type applies to every file below it):
```jsonc
{
  "name": "@job-board/api",
  "type": "module",
  "imports": { "#src/*": "./src/*" },          // private alias, must start with #
  "scripts": {
    "dev": "node --watch --env-file-if-exists=.env src/main.ts",
    "start": "node src/main.ts",
    "test": "node --test",
    "typecheck": "tsc"
  }
}
```
`"imports"` entries must start with `#` and only apply inside this package. It is the closest thing to `tsconfig` `paths`, which Node ignores.[^2][^3]

### 2. ESM rules that bite

| Rule | Example |
|---|---|
| relative imports need the extension (index files too) | `import { log } from './logger.ts'`, not `'./logger'`[^1] |
| built-ins use the `node:` scheme | `import { readFile } from 'node:fs/promises'`[^1] |
| no `__dirname` / `__filename` | `import.meta.dirname`, `import.meta.filename`[^1] |
| no `require.main === module` | `if (import.meta.main) main()`[^1] |
| JSON needs an import attribute | `import pkg from './package.json' with { type: 'json' }`[^1] |
| top-level `await` works | `const config = await loadSecrets()`[^1] |

Real error for a missing extension (Node 26.13.1): `Error [ERR_MODULE_NOT_FOUND]: Cannot find module '…/util' imported from …/noext.ts`.

### 3. CommonJS interop
- `import` can load a CommonJS module: `module.exports` becomes the default export.[^1]
- `require()` can load an ES module **if it has no top-level `await`** (no longer experimental since v25.4).[^1][^4]

### 4. Run TypeScript without a build
Node executes `.ts` files that contain only **erasable** syntax: it replaces the types with whitespace and runs the result. There is **no type checking**, and `tsconfig.json` is ignored.[^3] Stable since v25.2 / v24.12.[^3]

**Pattern:** what Node can and can't strip.
```ts
import { add, type Seniority } from './util.ts'  // ✅ type-only import marked with `type`
const s: Seniority = 'mid'                         // ✅ annotations are erased
enum Role { Admin }                                // ❌ ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX
class A { constructor(public id: string) {} }      // ❌ parameter property: needs codegen
```
Also unsupported: `namespace` with runtime code, `import x = require()` aliases, decorators, and `.tsx` files.[^3]

**In the job board API:** `src/errors.ts` writes the field out by hand, because a parameter property can't be stripped.
```ts
export class HttpError extends Error {
  status: number
  code: string
  constructor(status: number, code: string, message: string, options?: ErrorOptions) {
    super(message, options)       // options.cause keeps the original error
    this.status = status
    this.code = code
  }
}
```

### 5. Let `tsc` check what Node runs
The docs recommend these options, so the checker rejects what Node can't strip.[^3] The file lives at `apps/api/tsconfig.json` and is only used by `npm run typecheck` and the editor.
```jsonc
{
  "compilerOptions": {
    "noEmit": true,                          // Node runs the .ts; tsc only checks
    "target": "esnext",
    "module": "nodenext",
    "rewriteRelativeImportExtensions": true,
    "allowImportingTsExtensions": true,      // lets tsc accept './x.ts' specifiers
    "erasableSyntaxOnly": true,              // errors on enum, parameter properties…
    "verbatimModuleSyntax": true,            // forces `import type` where needed
    "strict": true,
    "types": ["node"]                        // @types/node@26
  }
}
```

> [!tip] When you need full TypeScript
> Enums, decorators or `paths` need a real compiler. The docs point to a third-party runner such as `tsx` (`node --import=tsx file.ts`).[^3] More on the type system in [[_TypeScript|TypeScript]].

## Gotchas

> [!warning] A type import without `type` crashes at runtime
> `import { Seniority } from './util.ts'` (where `Seniority` is only a type) fails with `SyntaxError: The requested module './util.ts' does not provide an export named 'Seniority'`. Write `import { type Seniority }`, and let `verbatimModuleSyntax` catch it in `tsc`.[^3]

> [!warning] No TypeScript inside `node_modules`
> Node refuses to strip types in files under `node_modules`. Publish packages as JavaScript.[^3]

> [!warning] A top-level `await` that never settles exits with code 13
> E.g. awaiting a DB connection that never resolves. Put timeouts on startup awaits.[^1]

## Check yourself

> [!question]- Node runs `src/main.ts` fine but the app has a type error. Why didn't Node complain?
> Type stripping does no type checking. Run `tsc` (with `noEmit`) in CI and in the editor.

> [!question]- Why can't you write `constructor(public status: number)` in this project?
> Parameter properties need code generation, not just erasing types, so Node throws `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`. `erasableSyntaxOnly` flags it in `tsc`.

> [!question]- What replaces `__dirname` in an ES module?
> `import.meta.dirname` (and `import.meta.filename`).

> [!ai] Verified (2026-11-29, Node 26.13.1, TypeScript 7.0.2, @types/node 26)
> The whole `apps/api` scratch project passes `tsc` with the tsconfig above and runs with plain `node src/main.ts`. In a scratch `esmdemo` folder: JSON import, `import.meta.dirname`, `import.meta.main` and top-level `await` worked. The missing-extension, missing-`type` and `enum` errors are real output, `require()` of an `.mjs` file worked, and `typeof __dirname` printed `undefined` in an `.mjs` file.

## Related

[[Node Backend Overview]] · [[Node Backend Process and Config]] · [[Node Backend Testing]] · [[_TypeScript|TypeScript]] · [[_Turborepo|Turborepo]]

[^1]: [[src 2026-11-29 node-backend docs]]: esm (Enabling, Mandatory file extensions, `node:` imports, `import.meta`, CommonJS interop, JSON modules, Top-level await)
[^2]: [[src 2026-11-29 node-backend docs]]: packages (Determining module system, Subpath imports)
[^3]: [[src 2026-11-29 node-backend docs]]: typescript (Type stripping, TypeScript features, Importing types, Type stripping in dependencies, Paths aliases)
[^4]: [[src 2026-11-29 node-backend docs]]: modules (Loading ECMAScript modules using `require()`)

> [!lesson-nav] Node Backend · 3 of 12
> [[Node Backend Event Loop|← Previous]] · [[_Node Backend|Topic map]] · [[Node Backend Process and Config|Next → Process and Config]]
