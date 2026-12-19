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
aliases: [Oxfmt, oxfmtrc, Oxc formatter]
tags: [code-quality, tooling, oxc, formatting]
---

# Code Quality Oxfmt

> [!abstract] In one breath
> Oxfmt is Oxc's Prettier-compatible formatter. `oxfmt` formats in place, `oxfmt --check` only reports, options live in `.oxfmtrc.json` (no CLI style flags), and it has import, Tailwind and `package.json` sorting built in. As of 2026-11 it is still **0.x** (0.80.0).

## The story

The Oxc version of the job board has Oxlint for bugs. It still needs something to end the quote-and-indent noise in PRs.
The team wants Prettier's familiar output, but faster, and without installing three Prettier plugins for import sorting and Tailwind classes.

## The picture

```mermaid
flowchart LR
  F["file"] --> L{"language"}
  L -- "JS/TS, JSON, CSS/SCSS/Less,<br/>GraphQL, TOML, YAML,<br/>Markdown, HTML, Vue" --> N["native Rust formatter"]
  L -- "Angular, Svelte, Astro,<br/>MDX, Handlebars, MJML" --> P["bundled Prettier<br/>(npm package only)"]
  N & P --> O["formatted output"]
```
*Most languages are formatted natively; the rest go through a Prettier copy shipped inside the `oxfmt` package.*[^1]

## How it works

### 1. Install and the two scripts
```bash
pnpm add -w -D -E oxfmt@0.80.0
```
```json
{ "scripts": { "fmt": "oxfmt", "fmt:check": "oxfmt --check" } }
```
`oxfmt` with no arguments "formats the current directory (equivalent to `prettier --write .`)". `--check` writes nothing and fails if anything would change.[^2]

### 2. Config, not flags
"CLI options like `--no-semi` are not supported. Use the configuration file instead to ensure consistent settings across CLI and editor integrations."[^2]

| Option | Default | Note |
|---|---|---|
| `printWidth` | **100** | Prettier uses 80 |
| `tabWidth` / `useTabs` | 2 / false | spaces |
| `semi` | true | |
| `singleQuote` | false | double quotes |
| `trailingComma` | `"all"` | |
| `sortImports` | off | built in, based on perfectionist |
| `sortTailwindcss` | off | built in |
| `sortPackageJson` | **on** | reorders `package.json` keys |
[^3]

**In the job board** (`.oxfmtrc.json` at the repo root):
```jsonc
{
  "$schema": "./node_modules/oxfmt/configuration_schema.json",
  "printWidth": 100,                          // explicit, so nobody "fixes" it to Prettier's 80
  "sortImports": {},                          // {} = on, with the default groups
  "ignorePatterns": ["**/*.generated.ts"]     // generated code keeps its shape
}
```
Real result on `apps/api/src/applications.ts`: quotes became double, semicolons were added, the `Application` type was split one field per line, and imports were grouped with a blank line between the external `zod` and the sibling `./db`. The names inside the braces (`saveApplication, notifyEmployer`) kept their order; Biome's import sorting reorders those too.

### 3. Nearest config wins
Oxfmt looks for `.oxfmtrc.json`, `.oxfmtrc.jsonc`, `oxfmt.config.ts` or `oxfmt.config.mts`, starting at each file and walking up. "The nearest config file to each formatted file wins."[^3]
Pass `--disable-nested-config` if you only have a root config: it resolves the config once, which is faster.[^3] Per-glob changes go in `overrides` (`files`, `excludeFiles`, `options`).[^3]

> [!example]- `oxfmt.config.ts`: the same config in TypeScript
> ```ts
> import { defineConfig } from "oxfmt";   // optional, gives types and autocomplete
>
> export default defineConfig({
>   printWidth: 100,
>   sortImports: {},
>   ignorePatterns: ["**/*.generated.ts"],
> });
> ```
> TS config files need the npm package; the standalone binary doesn't support them.[^2]

### 4. Coming from Prettier
```bash
pnpm exec oxfmt --migrate=prettier    # writes .oxfmtrc.json from your Prettier config
```
Oxfmt "is compatible with Prettier v3.9.9 for many configurations". Prettier **plugins** don't load, but the popular ones (import sorting, Tailwind, `package.json`) are built in. Upgrading Prettier to 3.9.9 first keeps the diff smallest.[^4]

## Gotchas

> [!warning] The first run touches `package.json`
> `sortPackageJson` is on by default. In my run, `oxfmt --check` flagged every `package.json`, and `oxfmt` moved `"packageManager"` below `"devDependencies"`. Commit that in its own "chore: format" commit, or turn it off.[^3]

> [!warning] Standalone binary skips files silently
> The standalone binary "does not support Prettier-backed formats (these files are skipped), dynamic config files (`oxfmt.config.ts`), Tailwind CSS class sorting, LSP mode". Use the npm package.[^2]

> [!warning] `.editorconfig` is read, but only the nearest one
> Oxfmt maps `indent_size`, `max_line_length` and friends from `.editorconfig`, but "`root = true` is not respected" and nested files aren't merged.[^3]

## Check yourself

> [!question]- How do you turn off semicolons for one run with `oxfmt --no-semi`?
> You can't. Style options only come from the config file, so the CLI, the editor and CI always agree.

> [!question]- Why might a Svelte file not get formatted on a CI image that uses the Oxfmt binary from GitHub Releases?
> Svelte is a Prettier-backed format, which needs Node and the npm package. The standalone binary skips it.

> [!ai] Verified (2026-11-29, oxfmt 0.80.0, Node 24.22.3)
> In a scratch job-board repo: `oxfmt --check` listed 7 files and exited 1 ("No config found, using defaults"), `oxfmt --init` wrote `{ "$schema": …, "ignorePatterns": [] }`, the `.oxfmtrc.json` above formatted the files as described (including the `package.json` reorder), and `oxfmt --check` then exited 0. The `oxfmt.config.ts` passes `tsc --strict`, and Oxfmt applied it.

## Related

[[Code Quality Oxlint]] · [[Code Quality Biome Setup]] · [[Code Quality Editor Setup]] · [[Code Quality Git Hooks]] · [[_Tailwind CSS|Tailwind CSS]]

[^1]: [[src 2026-11-29 code-quality docs]]: Oxfmt language-support
[^2]: [[src 2026-11-29 code-quality docs]]: Oxfmt overview and quickstart
[^3]: [[src 2026-11-29 code-quality docs]]: Oxfmt config and sorting
[^4]: [[src 2026-11-29 code-quality docs]]: Oxfmt migrate-from-prettier and unsupported-features

> [!lesson-nav] Code Quality · 6 of 10
> [[Code Quality Oxlint|← Previous]] · [[_Code Quality|Topic map]] · [[Code Quality Editor Setup|Next → Editor Setup]]
