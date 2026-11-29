---
type: source
status: draft
sources: []
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Code quality docs, Biome docs, Oxc docs, Husky docs, lint-staged docs, commitlint docs]
tags: [code-quality, tooling, biome, oxc, husky, lint-staged, commitlint]
---

# Code quality docs

## Origin

Fetched 2026-11-29 as raw markdown from each project's docs repo on GitHub.

| Project | Repo path | Commit (date) | Version at capture |
|---|---|---|---|
| **Biome** (formatter + linter) | `biomejs/website` → `src/content/docs/en/` | `f02510f420` (2026-11-28) | `@biomejs/biome` **2.6.9** (npm, 2026-11-24) |
| **Oxc**: Oxlint + Oxfmt | `oxc-project/website` → `src/docs/guide/usage/` | `c36090df4a` (2026-11-26) | `oxlint` **1.95.0**, `oxfmt` **0.80.0** (both 2026-11-23), `oxlint-tsgolint` 7.0.2009 |
| **Husky** | `typicode/husky` → `docs/` | `3f0023dc10` (2026-03-20) | `husky` **9.1.7** |
| **lint-staged** | `lint-staged/lint-staged` → `README.md`, `CHANGELOG.md` | `b7be8f989a` (2026-11-28) | `lint-staged` **17.6.3** |
| **commitlint** | `conventional-changelog/commitlint` → `docs/guides/` | `f734419f9e` (2026-11-29) | `@commitlint/cli` **21.3.0** |
| Prettier (context) | `prettier/prettier` → `docs/` (comparison, integrating-with-linters, why-prettier) | `ecd7fc5529` | `prettier` 3.10.1 |
| ESLint (context) | `eslint/eslint` → `docs/src/use/getting-started.md` | `e369c141c2` | `eslint` 10.16.0 |

- **Sites:** https://biomejs.dev · https://oxc.rs · https://typicode.github.io/husky · https://github.com/lint-staged/lint-staged · https://commitlint.js.org
- **Authors:** the Biome team (Emanuele Stoppa and contributors) · the Oxc / VoidZero team · typicode (Husky) · Andrey Okonetchnikov and lint-staged maintainers · commitlint maintainers
- **Pages taken:** Biome: why-biome, comparison-with-other-tools, install, quick-start, migrate, configure-biome, editors, integrate-with-vcs, big-projects, formatter (index, differences, option philosophy), linter (index, domains), suppressions, assist, CI, git-hooks, CLI and configuration reference, VS Code reference, versioning, the v2.6 release post, rule pages `noFloatingPromises` and `noConsole`, CHANGELOG head. Oxc: what-is-oxc, linter (overview, quickstart, config, CLI, CI, editors, type-aware, migrate-from-eslint, plugins, JS plugins, ignore comments, automatic fixes, versioning, nested config), formatter (overview, quickstart, config, CLI, CI, editors, migrate-from-prettier, beyond-prettier, sorting, unsupported features, language support, ignore files), typechecker, both CHANGELOG heads. Husky: index, get-started, how-to, troubleshoot. lint-staged: README. commitlint: getting-started, local-setup, ci-setup.
- **Raw copy:** `raw/2026-11-29 code-quality-docs/` (subfolders `biome/`, `oxc/`, `husky/`, `lint-staged/`, `commitlint/`, `prettier-eslint/`). Safe to delete; the quotes below hold the key claims.

## Summary

A **formatter** rewrites layout; a **linter** finds likely bugs. Biome does both (plus import sorting) in one package with one `biome.json`; Oxc splits them into Oxlint (ESLint-compatible rules, type-aware via `tsgolint`/`tsrs`) and Oxfmt (Prettier-compatible output), each with its own config.
Both run in the editor through a language server, in CI (`biome ci`, `oxlint`, `oxfmt --check`), and on commit.
Husky v9 installs Git hooks through `core.hooksPath`; lint-staged runs tasks on staged files only, with a stash backup; commitlint checks the message in the `commit-msg` hook, and CI re-checks everything because hooks can be skipped.

## Key quotes

### Biome
- "Formatting, linting, and assist actions come in one package, share one configuration, and never contradict each other." (why-biome)
- "Biome formats about 25 times faster than Prettier and lints about 15 times faster than ESLint." (why-biome, citing biomejs/benchmark)
- "Biome's formatter matches Prettier's output in 97% of cases" (why-biome, comparison)
- "Biome's default options also differ from Prettier's. For example, Biome indents with tabs while Prettier uses spaces." (comparison)
- "Rule names use `camelCase` rather than ESLint's `kebab-case` … For example, ESLint's `eqeqeq` is Biome's `noDoubleEquals`." (comparison)
- "ESLint has an ecosystem of JavaScript plugins that Biome cannot run. Biome's plugins are written in GritQL" (comparison)
- "Oxc takes a different approach from Biome: each of its tools is a drop-in replacement for an existing one, with its own configuration file." (comparison)
- "In Oxc's official benchmark, Oxc's parser is 5 times faster than Biome's and Oxfmt is 3 times faster than Biome's formatter." (comparison)
- "Biome's parser produces a concrete syntax tree and is built to be resilient and recoverable, which costs some speed but lets Biome format and lint your code while it is still malformed" (comparison)
- "Oxlint is scoped as a linter for JavaScript and TypeScript only, while Biome also includes support for linting CSS, JSON, GraphQL, and HTML." (comparison)
- "Biome infers types itself and does not need TypeScript installed. Its type-aware rule count is considerably smaller than Oxlint's, but coverage is growing." (comparison)
- "Biome 2.6 ships support for three new languages: Markdown, YAML and SCSS. Both formatting and linting are supported." (blog v2.6, 2026-10-15)
- "Biome can now load and execute JavaScript plugins to create new lint rules; these plugins are marked as 'Developer preview'." (blog v2.6)
- "When using a package manager, the `-E` flag pins the exact version in your `package.json`, so every contributor and your CI run the same version of Biome." (install)
- "All of these tools are enabled by default." (configure-biome, about formatter, linter and assist)
- "Biome refers to all variants of the JavaScript language as `javascript`. This includes TypeScript, JSX and TSX." (configure-biome)
- "use of the double leading `!!` to ignore files from any project-related operation" (configure-biome)
- "Unlike other linters, Biome doesn't provide any rules that check for code formatting" (linter)
- "Safe fixes are guaranteed to not change the semantic of your code." · "Unsafe fixes may change the semantic of your program." (linter)
- "Diagnostics with the `"error"` always cause the CLI to exit with an error code." · "`"warn"` are similar to errors, but they don't cause the CLI to exit with an error code, unless the `--error-on-warnings` flag is used." (linter)
- "Nursery rules require explicit opt-in via configuration on stable versions because they may still have bugs or performance problems" (linter)
- "The Scanner is **opt-in**, and it's triggered only when a rule that belongs to the project domain is enabled." (linter FAQ)
- `linter.rules.recommended`: "This option is deprecated and will be removed in the next major version. Use `linter.rules.preset` instead, or run `biome migrate` to update the configuration." (reference/configuration)
- `noFloatingPromises`: "This rule is part of the nursery group." · "This rule belongs to the types domain." (rule page)
- "Since v2, Biome supports monorepos out of the box" · "`"extends": "//"`. This syntax tells Biome to extend from the **root configuration**, regardless of where the nested configuration is." (big-projects)
- "Biome doesn't check what's actually changed in the code, meaning even adding spaces or newlines to a file will mark it as 'changed'." (integrate-with-vcs)
- "The `--staged` option is not available in the `ci` command, as you are usually not expected to commit changes during CI." (integrate-with-vcs)
- `biome ci` vs `check`: "Doesn't provide any `--write`/`--fix` option." · "when run on GitHub, the diagnostics are printed using the GitHub annotations." (continuous-integration)
- "If you are migrating from ESLint and Prettier, disable or uninstall their extensions. Two formatters running on save will fight over the same file." (editors)
- "Husky doesn't hide unstaged changes and is not able to provide the list of staged files." (recipes/git-hooks)
- "Remember to use the CLI option `--no-errors-on-unmatched` in your command, to silent possible errors in case *no files are processed*." (recipes/git-hooks)

### Oxc (Oxlint, Oxfmt)
- "The Oxidation Compiler is a collection of high-performance tools for JavaScript and TypeScript written in Rust." (what-is-oxc)
- "Our benchmarks show Oxlint is 50 to 100 times faster than ESLint." (linter)
- "By default, Oxlint enables rules in the `correctness` category." (linter/config)
- "Oxlint already supports more than 800 rules from ESLint core and various popular plugins." (migrate-from-eslint)
- "Setting `plugins` overwrites the default plugin set, so the array should include everything you want enabled" (linter/config)
- "`options.typeAware` and `options.typeCheck` are only supported in the root config file." (linter/config)
- "JS plugins are in alpha and not subject to semver." (linter/config)
- "Type-aware linting currently supports 60 of the 62 type-aware rules from typescript-eslint." (type-aware)
- "`tsgolint` uses the Go implementation of TypeScript 7.0, and `tsrs` uses a Rust port based on TypeScript 7.1." (linter)
- "Oxlint will enable better warning/error annotations when it detects that it is running in a GitHub Actions environment." (linter/ci)
- "Our benchmarks show Oxfmt to be approximately 30x faster than Prettier and 2x faster than Biome." (formatter)
- "Oxfmt uses Prettier's output as its baseline, so migrating from recent versions of Prettier produces few formatting differences." (formatter)
- "Oxfmt defaults to `printWidth: 100` (Prettier uses 80)." (formatter/config)
- "CLI options like `--no-semi` are not supported. Use the configuration file instead to ensure consistent settings across CLI and editor integrations." (formatter/quickstart)
- "The nearest config file to each formatted file wins." (formatter/config)
- "Prettier plugins are not supported (though some popular plugins have been implemented natively)" (migrate-from-prettier)
- Standalone binary: "It works as a pure CLI without Node.js, but does not support Prettier-backed formats (these files are skipped), dynamic config files (`oxfmt.config.ts`), Tailwind CSS class sorting, LSP mode, etc." (formatter/quickstart)
- Sort imports: "Disabled by default." (formatter/sorting)

### Husky
- "Uses new Git feature (`core.hooksPath`)" · "Just `2 kB` (📦 _gzipped_) with no dependencies" (index)
- "The `init` command simplifies setting up husky in a project. It creates a `pre-commit` script in `.husky/` and updates the `prepare` script in `package.json`." (get-started)
- "Most Git commands include a `-n/--no-verify` option to skip hooks" (how-to)
- "To avoid installing Git Hooks on CI servers or in Docker, use `HUSKY=0`." (how-to)
- "Hook scripts need to be POSIX compliant to ensure best compatibility as not everyone has `bash` (e.g. Windows users)." (how-to)
- "The issue arises because GUIs, launched outside a terminal, don't initialize the version manager, leaving `PATH` without the Node install path. Thus, Git hooks from GUIs often fail." (how-to)
- "Husky doesn't install in parent directories (`../`) for security reasons." (how-to)

### lint-staged
- "This project contains a script that will run arbitrary shell tasks with a list of staged files as an argument, filtered by a specified glob pattern." (README, Why)
- "By default _lint-staged_ creates a `git stash` as a backup of the original state before running any configured tasks to help prevent data loss." (README)
- "By default _lint-staged_ will run configured tasks concurrently." · "Pay extra attention when the configured globs overlap, and tasks make edits to files." (README, Task concurrency)
- "`lint-staged` will pass _absolute_ paths to the tasks" (README, Filtering files)
- "Lint-staged will automatically add any modifications to the commit as long as there are no errors." (README, Reformatting the code)
- "when building the command using JS functions it is expected to do this manually" (README, JS configuration files)
- "For a given staged file, the closest configuration file will always be used" (README, Configuration)
- "By default, when tasks undo all staged changes, lint-staged will exit with an error and abort the commit." (README, `--allow-empty`)

### commitlint
- "commitlint runs on the `commit-msg` hook, not on git's `pre-commit` hook." (local-setup)
- "Local linting is fine for fast feedback but can easily be tinkered with. To ensure all commits are linted you'll want to check commits on an automated CI Server too." (local-setup)
- "The hook needs Node.js 22.12 or later." (local-setup; `@commitlint/cli` 21.3.0 `engines.node` is `>=22.12.0`)

### Prettier and ESLint (context)
- "In other words, use **Prettier for formatting** and **linters for catching bugs!**" (prettier: comparison)
- "Most stylistic rules are unnecessary when using Prettier, but worse – they might conflict with Prettier!" (prettier: integrating-with-linters)
- "ESLint is completely pluggable. Every single rule is a plugin and you can add more at runtime." (eslint: getting-started)

## Conflicts inside this source

> [!conflict] Oxfmt vs Biome formatter speed
> Biome's comparison page says "Oxfmt is 3 times faster than Biome's formatter"; Oxc's formatter page says Oxfmt is "approximately 2x faster than Biome". Both cite Oxc's benchmark. Not resolved; treat it as "a few times faster".

## Notes created

[[_Code Quality|Code Quality]] (entry) · [[Code Quality Overview]] · [[Code Quality Choosing a Toolchain]] · [[Code Quality Biome Setup]] · [[Code Quality Biome Linting]] · [[Code Quality Oxlint]] · [[Code Quality Oxfmt]] · [[Code Quality Editor Setup]] · [[Code Quality Git Hooks]] · [[Code Quality Commit Messages]] · [[Code Quality CI]]

## Not captured yet (still on the sites)

Biome GritQL and JavaScript plugins · Biome assist actions beyond import sorting · Biome HTML/Vue/Svelte support details · Oxlint JS plugins in depth, multi-file analysis, nested configs · Oxfmt embedded formatting and Tailwind sorting · Vite+ · Lefthook and the pre-commit framework · commitlint rules reference and prompt
