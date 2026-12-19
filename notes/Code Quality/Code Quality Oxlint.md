---
type: howto
status: draft
sources: ["[[src 2026-11-29 code-quality docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [Oxlint, oxlintrc, oxlint type-aware, tsgolint]
tags: [code-quality, tooling, oxc, linting]
---

# Code Quality Oxlint

> [!abstract] In one breath
> Oxlint is Oxc's Rust linter for JS and TS. It uses ESLint's rule names, reads `.oxlintrc.json` (or `oxlint.config.ts`), turns rules on by **category**, and with `oxlint-tsgolint` or `tsrs` installed it runs **type-aware** rules like `no-floating-promises` (as of 1.95.0).

## The story

Same job board, other branch of the decision in [[Code Quality Choosing a Toolchain]]: the team keeps Oxc instead of Biome.
It needs the same three catches: `console.log` in `apps/api`, `==`, and the un-awaited `notifyEmployer()`. The last one needs types, so Oxlint must talk to the TypeScript type checker.

## The picture

```mermaid
sequenceDiagram
  participant CLI as oxlint (Rust)
  participant TS as tsgolint / tsrs
  CLI->>CLI: find files, read config, apply ignores
  CLI->>CLI: run normal rules (no-console, eqeqeq…)
  CLI->>TS: files + typescript/* type-aware rules
  TS->>TS: build the TypeScript program from tsconfig.json
  TS-->>CLI: diagnostics (no-floating-promises…)
  CLI-->>CLI: one report, exit code
```
*Oxlint does the traversal, config and plain rules; a separate backend builds the TypeScript program and runs type-aware rules.*[^1]

## How it works

### 1. Install and run
```bash
pnpm add -w -D -E oxlint@1.95.0 oxlint-tsgolint@7.0.2009   # linter + type-aware backend
pnpm exec oxlint                                           # lints the current directory
```
With no config, Oxlint "enables rules in the `correctness` category" (code that is definitely wrong), with the `eslint`, `typescript`, `unicorn` and `oxc` plugins on by default.[^2][^3]
`tsrs` (a Rust port of TypeScript 7) is the other backend: install it instead of `oxlint-tsgolint` and Oxlint uses it automatically.[^1]

### 2. The config file
```bash
pnpm exec oxlint --init     # writes .oxlintrc.json
```
**Pattern:** `categories` turn on groups of rules, `rules` fine-tune single ones, `overrides` change rules per file glob.[^2]
| Category | Means |
|---|---|
| `correctness` | definitely wrong or useless (on by default) |
| `suspicious` | likely wrong |
| `pedantic` | extra strict, may have false positives |
| `perf`, `style`, `restriction` | speed, idiom, banning features |
| `nursery` | under development |
[^2]

Severities are ESLint's: `"off"`/`"allow"`, `"warn"`, `"error"`/`"deny"`. Rule options go in an array: `["error", { … }]`.[^2]

**In the job board** (`.oxlintrc.json` at the repo root):
```jsonc
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["typescript", "unicorn", "oxc", "import"],  // REPLACES the defaults: list all you want
  "categories": { "correctness": "error", "suspicious": "warn" },
  "options": { "typeAware": true },                      // root config only
  "rules": {
    "no-console": "error",                               // ESLint core name, no prefix needed
    "eqeqeq": "error",
    "typescript/no-floating-promises": "error"           // type-aware rule
  },
  "overrides": [
    { "files": ["apps/web/**"], "rules": { "no-console": "warn" } }  // browser app may log
  ],
  "ignorePatterns": ["**/dist/**"]
}
```
`.oxlintrc.json` "supports comments (like jsonc)".[^2] Real output from the first draft of `applications.ts`:
```text
apps/api/src/applications.ts:8:3: error eslint(no-console): Unexpected console statement.
apps/api/src/applications.ts:9:20: error eslint(eqeqeq): Expected === and instead saw ==
apps/web/src/log.ts:2:3: warning eslint(no-console): Unexpected console statement.
apps/api/src/applications.ts:11:5: error typescript(no-floating-promises): Promises must be awaited, add void operator to ignore.
```

> [!example]- `oxlint.config.ts`: the same config in TypeScript
> Useful when you import a shared config from a package (`extends: [config]`), which the JSON format can't do. Needs the npm package (not the standalone binary) and Node v22.18+ or v24+.[^2]
> ```ts
> import { defineConfig } from "oxlint";   // typed, with autocomplete
>
> export default defineConfig({
>   plugins: ["typescript", "unicorn", "oxc", "import"],
>   categories: { correctness: "error", suspicious: "warn" },
>   options: { typeAware: true },
>   rules: {
>     "no-console": "error",
>     eqeqeq: "error",
>     "typescript/no-floating-promises": "error",
>   },
>   overrides: [{ files: ["apps/web/**"], rules: { "no-console": "warn" } }],
> });
> ```
> One config per folder: JSON and TS configs can't sit side by side.[^2]

### 3. Type-aware linting
Turn it on with `--type-aware` or `"options": { "typeAware": true }` in the **root** config.[^1] It supports "60 of the 62 type-aware rules from typescript-eslint".[^1]
`--type-check` also reports TypeScript compiler errors, but only in files Oxlint lints, so the docs still suggest `tsc --noEmit` for the whole project.[^1]
```bash
pnpm exec oxlint --type-aware --type-check
# apps/api/src/applications.ts:1:19: error typescript(TS2307): Cannot find module 'zod' …
```

### 4. Fixes: three levels
| Flag | Applies | Risk |
|---|---|---|
| `--fix` | safe fixes | "do not alter program behavior" |
| `--fix-suggestions` | suggestions | "may alter behavior or may not match your intent" |
| `--fix-dangerously` | dangerous fixes | "may break your code" |
[^4]

**In the job board:** on the first draft, `--fix` changed nothing. `--fix --fix-suggestions` removed the unused `z` import, deleted the `console.log` line, and turned `notifyEmployer(...)` into `void notifyEmployer(...)`. That last one silences the bug rather than fixing it, which is why suggestions never run in a hook.

### 5. Ignore one spot
```ts
// oxlint-disable-next-line no-console -- the startup banner is the one log we want
console.info("api listening on :3001");
```
Also `oxlint-disable` / `oxlint-enable` (rest of file), `oxlint-disable-line`; the `eslint-disable…` spellings work too, for migration.[^5]

### 6. Migrating from ESLint
```bash
npx @oxlint/migrate                 # reads eslint.config.js, writes .oxlintrc.json
npx @oxlint/migrate --type-aware    # include typescript-eslint's type-aware rules
```
For big repos, the docs suggest running Oxlint first and ESLint second, with `eslint-plugin-oxlint` turning off the rules both would check.[^3]

## Gotchas

> [!warning] Setting `plugins` drops the defaults
> "Setting `plugins` overwrites the default plugin set, so the array should include everything you want enabled". `"plugins": ["import"]` alone turns off `typescript`, `unicorn` and `oxc`.[^2]

> [!warning] Type-aware rules are only as good as your `tsconfig.json`
> In my run, with `"module": "nodenext"` the extensionless `import … from "./db"` didn't resolve, and `no-floating-promises` stayed silent. With `"moduleResolution": "bundler"` it fired. In monorepos, the docs also say to build dependent packages first so their `.d.ts` files exist.[^1]

> [!warning] Output looks different under a coding agent
> Run from an AI agent session, Oxlint printed one-line diagnostics; in CI on GitHub it prints annotations. Pass `-f default` (or `-f json`, `-f github`…) when you need a fixed format.[^6]

## Check yourself

> [!question]- Your config says `"plugins": ["react"]`. Do TypeScript rules still run?
> No. Setting `plugins` replaces the default set; list `"typescript", "unicorn", "oxc", "react"`.

> [!question]- Where must `options.typeAware` go in a monorepo with nested configs?
> Only in the root config. Nested configs shouldn't set it.

> [!ai] Verified (2026-11-29, oxlint 1.95.0, oxlint-tsgolint 7.0.2009, TypeScript 7.0.2, Node 24.22.3)
> Real outputs in a scratch job-board repo: no-config run (2 warnings, exit 0), `--init` output (`correctness: "error"`, plugins `typescript`, `unicorn`, `oxc`), the four diagnostics above (exit 1), the `--fix` vs `--fix-suggestions` behaviour, `--type-check` reporting TS2307, and the `oxlint-disable-next-line` comment. The `oxlint.config.ts` passes `tsc --strict` and Oxlint picked it up (`--print-config` worked). The `nodenext` silence reproduced once.

## Related

[[Code Quality Oxfmt]] · [[Code Quality Biome Linting]] · [[Code Quality Git Hooks]] · [[Code Quality CI]] · [[_TypeScript|TypeScript]]

[^1]: [[src 2026-11-29 code-quality docs]]: Oxlint overview (Type-aware linting) and type-aware page
[^2]: [[src 2026-11-29 code-quality docs]]: Oxlint config
[^3]: [[src 2026-11-29 code-quality docs]]: Oxlint built-in plugins, quickstart, overview (Adoption paths), migrate-from-eslint
[^4]: [[src 2026-11-29 code-quality docs]]: Oxlint automatic-fixes
[^5]: [[src 2026-11-29 code-quality docs]]: Oxlint ignore-comments
[^6]: [[src 2026-11-29 code-quality docs]]: Oxlint quickstart (machine-readable output) and CI (GitHub Actions)

> [!lesson-nav] Code Quality · 5 of 10
> [[Code Quality Biome Linting|← Previous]] · [[_Code Quality|Topic map]] · [[Code Quality Oxfmt|Next → Oxfmt]]
