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
aliases: [install Biome, biome.json, biome check, Biome monorepo]
tags: [code-quality, tooling, biome]
---

# Code Quality Biome Setup

> [!abstract] In one breath
> Install `@biomejs/biome` with an exact version, run `biome init` to get a `biome.json`, then `biome check --write` formats, lints and sorts imports in one pass. In a monorepo, one root `biome.json` plus small nested ones with `"extends": "//"` (as of v2.6.9).

## The story

The job board picked Biome ([[Code Quality Choosing a Toolchain]]). Now it needs to be installed once at the monorepo root, configured so `apps/api` and `apps/web` can differ a little, and told to skip build output in `dist/`.

## The picture

```mermaid
flowchart LR
  F["source file"] --> P["parse once"]
  P --> FMT["formatter"]
  P --> LNT["linter"]
  P --> AS["assist<br/>(organize imports)"]
  FMT & LNT & AS --> R["biome check<br/>one report"]
  R -- "--write" --> W["safe fixes + formatting<br/>written to disk"]
```
*One parse feeds all three tools, so "a lint fix never produces code that the formatter rewrites nor vice-versa".*[^1]

## How it works

### 1. Install, pinned
**Pattern**
```bash
pnpm add -D -E @biomejs/biome     # -E = exact version, no ^ range
```
"The `-E` flag pins the exact version in your `package.json`, so every contributor and your CI run the same version of Biome."[^2] Formatting output can change between versions, so a range would let two laptops disagree.

**In the job board:** install at the workspace root (`-w`), because the hooks and CI run from the root.
```bash
pnpm add -w -D -E @biomejs/biome@2.6.9
```

### 2. Generate the config
```bash
pnpm exec biome init      # writes biome.json at the repo root
```
Real output in a Git repo (v2.6.9). It noticed `.gitignore` and turned on VCS integration by itself:
```json
{
	"$schema": "https://biomejs.dev/schemas/2.6.9/schema.json",
	"vcs": { "enabled": true, "clientKind": "git", "useIgnoreFile": true },
	"files": { "ignoreUnknown": false },
	"formatter": { "enabled": true, "indentStyle": "tab" },
	"linter": { "enabled": true, "rules": { "preset": "recommended" } },
	"javascript": { "formatter": { "quoteStyle": "double" } },
	"assist": { "enabled": true, "actions": { "source": { "organizeImports": "on" } } }
}
```
(Collapsed onto fewer lines here; the generated file uses one key per line.) The `$schema` line gives your editor autocomplete for every option.[^3]

### 3. The three commands

| Command | Does | Writes files? |
|---|---|---|
| `biome format` | formatter only | with `--write` |
| `biome lint` | linter only | safe fixes with `--write`, unsafe with `--write --unsafe` |
| `biome check` | formatter + linter + assist (import sorting) | with `--write` |
| `biome ci` | same as `check`, for CI: no `--write`, GitHub annotations | never |
[^4]

**In the job board** (`package.json` at the root). `check` is read-only ("what's wrong?"); `check:fix` formats, applies safe fixes and sorts imports:
```json
{
  "scripts": {
    "check": "biome check",
    "check:fix": "biome check --write"
  }
}
```

### 4. The root config
The config lives at the repo root, "next to your project's `package.json`". Biome looks for `biome.json`, then `biome.jsonc`, `.biome.json` and `.biome.jsonc`.[^3]
The job board uses **`biome.jsonc`** so the config can explain itself in comments (a plain `biome.json` rejects comments, see Gotchas):

> [!example]- `biome.jsonc`: the root config every package inherits
> ```jsonc
> {
>   "$schema": "https://biomejs.dev/schemas/2.6.9/schema.json",
>   // reuse .gitignore; "main" is the base for --changed
>   "vcs": { "enabled": true, "clientKind": "git", "useIgnoreFile": true, "defaultBranch": "main" },
>   "files": {
>     "ignoreUnknown": true,          // don't error on files Biome can't handle
>     "includes": [
>       "**",                         // start from everything…
>       "!!**/dist",                  // …!! = skip entirely, not even indexed for type rules
>       "!**/*.generated.ts"          // …! = don't lint/format, but still indexed
>     ]
>   },
>   // spaces instead of Biome's default tabs: a team preference, set explicitly
>   "formatter": { "enabled": true, "indentStyle": "space", "indentWidth": 2, "lineWidth": 100 },
>   "javascript": { "formatter": { "quoteStyle": "double", "semicolons": "always" } },
>   "linter": {
>     "enabled": true,
>     "rules": {
>       "preset": "recommended",
>       "suspicious": { "noConsole": "error" },          // the leaked-email bug
>       "nursery": { "noFloatingPromises": "error" }     // the lost-notification bug
>     }
>   },
>   "assist": { "enabled": true, "actions": { "source": { "organizeImports": "on" } } }
> }
> ```

Two details to know:
- `!` vs `!!`: a single `!` hides a file from linting and formatting; a double `!!` also hides it from "any project-related operation" like the module graph and type inference.[^3] Build output gets `!!`.
- Language options go under the language: Biome "refers to all variants of the JavaScript language as `javascript`. This includes TypeScript, JSX and TSX."[^3]

The rules block is explained in [[Code Quality Biome Linting]].

### 5. Monorepo: nested configs
"Since v2, Biome supports monorepos out of the box".[^5] Biome walks up from the current folder to the nearest `biome.json`. A nested file with `"extends": "//"` inherits the **root** config, wherever it sits, and only lists what's different.[^5]

**Pattern**
```json
{ "extends": "//", "linter": { "rules": { "…": "…" } } }
```

**In the job board:** the browser app may log while you debug, so `noConsole` is only a warning there (`apps/web/biome.json`):
```json
{
  "extends": "//",
  "linter": { "rules": { "suspicious": { "noConsole": "warn" } } }
}
```
Run from the root, the same `console.log` is an error (`×`) in `apps/api` and a warning (`!`) in `apps/web`.

> [!tip] Why not a shared config package?
> The [[_Job Board|job board]] layout has `packages/config/`. A published shared config (`"extends": ["@job-board/config/biome"]`) is for sharing across *repos*. Inside one monorepo, the root file plus `extends: "//"` needs no package, no build and no install step.[^5]

### 6. Coming from Prettier or ESLint
```bash
pnpm exec biome migrate prettier --write   # copies your options into biome.json
pnpm exec biome migrate eslint --write     # ports rules Biome has (identical ones by default)
```
`migrate prettier` writes every option explicitly so your output stays the same. `migrate eslint` sets the preset to `none` and turns on only the rules it ported. Add `--include-inspired` for the "inspired by" rules too.[^6]

## Gotchas

> [!warning] Comments in `biome.json` are a parse error
> `// a comment` inside `biome.json` fails with "Expected a property but instead found '// a comment'". Name the file `biome.jsonc` when you want comments.

> [!warning] Globs on the command line are your shell's, not Biome's
> `biome lint ./src/**/*.test.{js,ts}` is expanded by the shell, and some shells can't do `**`. Use `files.includes` in `biome.json` instead.[^7]

> [!warning] `files.includes` beats tool-level `includes`
> "Any file or folder that doesn't match `files.includes` is excluded from use by any of Biome's tools." A `linter.includes` can only narrow it, never widen it.[^3]

> [!warning] Two "root" configs by accident
> A nested `biome.json` without `"extends": "//"` (or `"root": false`) is treated as its own root. The docs suggest excluding vendored projects or submodules with `files.includes`.[^5]

## Check yourself

> [!question]- What's the difference between `biome check --write` and `biome ci`?
> `check --write` fixes and formats locally. `ci` only reports, has no `--write`, and prints GitHub annotations. Use `ci` in pipelines.

> [!question]- `dist/` with `!` or `!!`?
> `!!`. Build output should not be formatted, linted *or* indexed for type inference.

> [!ai] Verified (2026-11-29, Biome 2.6.9, pnpm 11.25.0, Node 24.22.3)
> `biome init` output above is real (re-indented). The commented `biome.jsonc` above parses and is picked up by the nested `"extends": "//"`; the same comments in `biome.json` gave a parse error. With the root and `apps/web` configs above, `biome check` reported `noConsole` as `×` in `apps/api/src/applications.ts` and as `!` in `apps/web/src/log.ts`, plus `noDoubleEquals`, `noUnusedImports`, `noUnusedVariables`, `organizeImports` and format diffs. `biome check --write` fixed 5 files and left the errors that have no safe fix. `biome ci --write` failed with "`--write` is not expected in this context". `biome migrate prettier --write` turned `{ "singleQuote": true, "semi": false }` into `"quoteStyle": "single"` and `"semicolons": "asNeeded"`. The two `package.json` scripts run.

## Related

[[Code Quality Biome Linting]] · [[Code Quality Editor Setup]] · [[Code Quality Git Hooks]] · [[Code Quality CI]] · [[_Turborepo|Turborepo]]

[^1]: [[src 2026-11-29 code-quality docs]]: Biome why-biome (One package)
[^2]: [[src 2026-11-29 code-quality docs]]: Biome install (Version pinning)
[^3]: [[src 2026-11-29 code-quality docs]]: Biome configure-biome
[^4]: [[src 2026-11-29 code-quality docs]]: Biome formatter, linter, continuous-integration
[^5]: [[src 2026-11-29 code-quality docs]]: Biome big-projects (Monorepo)
[^6]: [[src 2026-11-29 code-quality docs]]: Biome migrate-from-other-tools
[^7]: [[src 2026-11-29 code-quality docs]]: Biome linter (CLI caution)

> [!lesson-nav] Code Quality · 3 of 10
> [[Code Quality Choosing a Toolchain|← Previous]] · [[_Code Quality|Topic map]] · [[Code Quality Biome Linting|Next → Biome Linting]]
