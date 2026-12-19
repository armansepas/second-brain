---
type: concept
status: draft
sources: ["[[src 2026-11-29 code-quality docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [Biome vs Oxlint, Biome vs Prettier, Oxc vs Biome, choose a linter]
tags: [code-quality, tooling, biome, oxc]
---

# Code Quality Choosing a Toolchain

> [!abstract] In one breath
> **Biome** is one package and one config that formats, lints and sorts imports, for JS/TS *and* CSS, JSON, GraphQL, HTML, Markdown, YAML. **Oxc** gives you two separate drop-in tools, Oxlint (ESLint-compatible, strong type-aware rules) and Oxfmt (Prettier-compatible). Prettier + ESLint is the slow, plugin-rich original.

## The story

The job board needs one formatter and one linter before anyone writes `.husky/pre-commit`.
The team wants: little config to maintain, checks that also cover `packages/ui`'s Tailwind CSS, and a rule that catches the un-awaited `notifyEmployer()`. Nobody has an existing ESLint setup to keep.

## The picture

```mermaid
flowchart TD
  S{"Already have a big<br/>ESLint + Prettier setup?"} -- "yes, with custom plugins" --> O["Oxlint + Oxfmt<br/>(drop-in, same rule names,<br/>ESLint plugins via JS plugins)"]
  S -- "no / small" --> T{"Need many type-aware rules<br/>(typescript-eslint level)?"}
  T -- yes --> O
  T -- "a few are enough" --> L{"Want CSS/JSON/GraphQL/HTML<br/>linted by the same tool?"}
  L -- yes --> B["Biome<br/>(one package, one biome.json)"]
  L -- no --> E["either works:<br/>pick by team taste"]
  S -- "yes, and a plugin has no port" --> P["stay on ESLint + Prettier<br/>(for now)"]
```
*A decision path built from what each project's docs say it is best at.*[^1][^2][^3]

## How it works

### 1. What each one is

| | Biome 2.6.9 | Oxlint 1.95.0 + Oxfmt 0.80.0 | ESLint 10 + Prettier 3 |
|---|---|---|---|
| Shape | one toolchain: "come in one package, share one configuration, and never contradict each other"[^1] | "each of its tools is a drop-in replacement for an existing one, with its own configuration file"[^1] | two tools, glued with `eslint-config-prettier`[^4] |
| Config | `biome.json` | `.oxlintrc.json` / `oxlint.config.ts` + `.oxfmtrc.json` / `oxfmt.config.ts` | `eslint.config.js` + `.prettierrc` |
| Rule names | own `camelCase` names (`eqeqeq` → `noDoubleEquals`)[^1] | ESLint names and options (`eqeqeq`, `no-console`)[^1] | ESLint names |
| Lints | JS, TS, JSX, CSS, JSON, GraphQL, HTML; Markdown, YAML, SCSS since 2.6[^1][^5] | JS/TS/JSX/TSX only (and the `<script>` of `.vue`/`.svelte`/`.astro`)[^2] | whatever plugins cover |
| Type-aware rules | own type inference, no TypeScript needed, "considerably smaller" rule count[^1] | `tsgolint` (Go TypeScript 7.0) or `tsrs` (Rust port, TS 7.1): 60 of 62 typescript-eslint type-aware rules[^2] | `typescript-eslint` + `tsc` |
| Plugins | GritQL; JavaScript plugins are "Developer preview" in 2.6[^5] | ESLint-compatible JS plugins, alpha[^2] | the whole ESLint ecosystem |
| Speed (their own benchmarks) | ~25× Prettier, ~15× ESLint[^1] | Oxlint 50–100× ESLint; Oxfmt ~30× Prettier[^2][^3] | baseline |

> [!conflict] How much faster is Oxfmt than Biome?
> Biome's comparison page says Oxfmt is "3 times faster than Biome's formatter"; Oxc's formatter page says "approximately 2x faster than Biome". Both cite Oxc's benchmark. Either way, both are far faster than Prettier.[^1][^3]

### 2. The trade-off that matters most

Biome's parser is "resilient and recoverable, which costs some speed but lets Biome format and lint your code while it is still malformed".[^1] Oxc optimises for raw speed and ESLint compatibility.
So: Biome = *one integrated tool*. Oxc = *the fastest drop-in for what you already have*.

### 3. The job board's choice

**Pattern:** pick the tool whose strengths match your constraints, and write down why.

**In the job board:** **Biome**, decided in `packages/config/README.md` so the next person knows why.

| Constraint | Why Biome fits |
|---|---|
| little config | one `biome.json` covers format, lint and import sorting[^1] |
| Tailwind CSS in `packages/ui`, lots of JSON | Biome lints CSS and JSON too; Oxlint doesn't[^1] |
| catch the floating promise | `noFloatingPromises` exists, but it's a **nursery** rule in 2.6.9[^6] |
| no ESLint to migrate | Oxc's biggest win (drop-in migration) doesn't apply |

**What lost, and why:**
- **Oxlint + Oxfmt** lost narrowly: two configs, and no CSS/JSON linting. It wins if you need typescript-eslint-level type rules. The notes [[Code Quality Oxlint]] and [[Code Quality Oxfmt]] show the same setup with Oxc.
- **ESLint + Prettier** lost: two tools, a glue config, many plugins, and the slowest feedback.

> [!ai] Added context, not from a source
> Mixing is possible (for example Biome for formatting and Oxlint for type-aware linting), but then two tools touch your files and you maintain two configs. This topic keeps to one family per repo. Unverified opinion.

## Use it when / skip it when

| Pick | When | Skip it when |
|---|---|---|
| Biome | new project, mixed file types, you want one config | you rely on ESLint plugins with no Biome equivalent |
| Oxlint + Oxfmt | migrating ESLint/Prettier, big repo, many type-aware rules | you want CSS/JSON/HTML linting from the same tool |
| ESLint + Prettier | a plugin you can't live without has no port yet | speed or config size hurts |

Oxc's own docs say: "Stay on ESLint only if you still depend on unsupported edge-case plugin behavior."[^2]

## Gotchas

> [!warning] Biome's defaults are not Prettier's
> "Biome indents with tabs while Prettier uses spaces."[^1] Oxfmt defaults to `printWidth: 100`, not Prettier's 80.[^3] Set both explicitly when switching, or the first run reformats every file.

> [!warning] Both are pre-"done"
> Oxfmt is still 0.x (0.80.0), Biome's type-aware rules are partly nursery, Oxlint's JS plugins are alpha. Pin exact versions (`-E`) and read the changelog before upgrading.[^6]

## Check yourself

> [!question]- Your team has a 3-year-old ESLint config with 6 plugins. Biome or Oxlint?
> Oxlint. It keeps ESLint's rule names and options, migrates the config with `@oxlint/migrate`, and can load ESLint JS plugins (alpha).

> [!question]- Why did the job board accept a nursery rule for floating promises?
> It's the bug that hurt most, and the rule works today (it caught `notifyEmployer()` in a real run). Nursery means "may change", so the exact version is pinned.

> [!ai] Verified (2026-11-29)
> Versions read from npm on 2026-11-29: `@biomejs/biome` 2.6.9, `oxlint` 1.95.0, `oxfmt` 0.80.0, `prettier` 3.10.1, `eslint` 10.16.0. In a scratch job-board repo, Biome flagged `notifyEmployer()` as `lint/nursery/noFloatingPromises`, and Oxlint with `oxlint-tsgolint` 7.0.2009 flagged it as `typescript(no-floating-promises)`. `biome explain noFloatingPromises` printed `Diagnostic category: lint/nursery/noFloatingPromises`.

## Related

[[Code Quality Overview]] · [[Code Quality Biome Setup]] · [[Code Quality Oxlint]] · [[Code Quality Oxfmt]] · [[_Tailwind CSS|Tailwind CSS]]

[^1]: [[src 2026-11-29 code-quality docs]]: Biome why-biome and comparison-with-other-tools
[^2]: [[src 2026-11-29 code-quality docs]]: Oxlint overview, type-aware, plugins
[^3]: [[src 2026-11-29 code-quality docs]]: Oxfmt overview and config
[^4]: [[src 2026-11-29 code-quality docs]]: Prettier integrating-with-linters
[^5]: [[src 2026-11-29 code-quality docs]]: Biome v2.6 release post (2026-10-15)
[^6]: [[src 2026-11-29 code-quality docs]]: Biome rule `noFloatingPromises`; Biome install (version pinning)

> [!lesson-nav] Code Quality · 2 of 10
> [[Code Quality Overview|← Previous]] · [[_Code Quality|Topic map]] · [[Code Quality Biome Setup|Next → Biome Setup]]
