---
type: concept
status: draft
sources: ["[[src 2026-11-29 code-quality docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior]
aliases: [formatter vs linter, code quality layers, guardrails]
tags: [code-quality, tooling]
---

# Code Quality Overview

> [!abstract] In one breath
> A **formatter** decides how code *looks*, a **linter** finds code that is probably *wrong*, and a **type checker** proves types line up. You run them in three places (editor, Git hooks, CI), and only CI is a real gate, because the other two can be skipped.

## The story

Three people work on the [[_Job Board|job board]] monorepo. Week one hurts in three ways:
1. A PR changes 400 lines, but only 12 are real. The rest is one person's editor switching quotes and indentation.
2. A `console.log("submitting", input)` in `apps/api` ships, and applicant emails land in the server logs.
3. `notifyEmployer(jobId)` is called without `await`. When it throws, nobody sees it, and employers never hear about new applications.

None of these is hard to catch. They slip through because nothing checks automatically. This topic adds those checks, one layer at a time.

## The picture

```mermaid
flowchart LR
  E["Editor<br/>format + fix on save"] --> H["pre-commit hook<br/>staged files only"]
  H --> M["commit-msg hook<br/>message format"]
  M --> C["CI<br/>whole repo, required to merge"]
  E -. "can be ignored" .-> X(["warnings"])
  H -. "git commit --no-verify" .-> Y(["skipped"])
  C ==> G(["merge allowed"])
```
*The same checks run earlier and cheaper on the left, and stricter on the right. Only CI can't be skipped.*[^1][^2]

## How it works

### 1. Three different jobs

| Tool kind | Answers | Example catch in the job board | Tools in this topic |
|---|---|---|---|
| **Formatter** | "How should this look?" | single vs double quotes, line breaks | Biome formatter, Oxfmt, Prettier |
| **Linter** | "Is this probably a bug?" | `console.log` in the API, `==`, unused imports, a floating promise | Biome linter, Oxlint, ESLint |
| **Type checker** | "Do the types line up?" | `maxSalary: number = "lots"` | `tsc` (see [[_TypeScript\|TypeScript]]) |

A **floating promise** is a promise nobody awaits or catches, so its error disappears. Catching it needs type information, which is why some lint rules are **type-aware** (they ask the type system "is this a Promise?").[^3]

Prettier's docs draw the same line: "use **Prettier for formatting** and **linters for catching bugs!**"[^4] Modern linters agree. Biome has no formatting rules at all: "Unlike other linters, Biome doesn't provide any rules that check for code formatting".[^5]

### 2. Three places to run them

| Where | Runs on | Speed matters because… | Can be skipped? |
|---|---|---|---|
| **Editor** (language server) | the file you're typing | it runs on every save | yes, just ignore the squiggles |
| **Git hooks** (Husky + lint-staged) | only the staged files | it blocks every commit | yes: `git commit -n` / `--no-verify`[^2] |
| **CI** (GitHub Actions) | the whole repo | it blocks every PR | no, if the check is required |

A **Git hook** is a script Git runs at a moment like "before commit". **CI** (continuous integration) is a server that runs checks on every push or pull request.

> [!tip] The rule of thumb
> Editor = fast feedback. Hooks = convenience (auto-fix before it's committed). CI = the truth. commitlint's docs say it plainly: local linting "can easily be tinkered with", so check on CI too.[^6]

### 3. The tools in 2026-11

| Family | Formatter | Linter | Config files |
|---|---|---|---|
| **Biome** (v2.6.9) | built in | built in | one `biome.json` |
| **Oxc** (Oxlint 1.95.0, Oxfmt 0.80.0) | `oxfmt` | `oxlint` | `.oxfmtrc.json` + `.oxlintrc.json` |
| **Classic** (Prettier 3.10.1, ESLint 10.16.0) | `prettier` | `eslint` + plugins | `.prettierrc` + `eslint.config.js` |

Both Biome and Oxc are written in Rust and are many times faster than Prettier and ESLint.[^7] Which one to pick is the next note: [[Code Quality Choosing a Toolchain]].

## Gotchas

> [!warning] A formatter and a linter fighting
> If a linter has style rules and a formatter rewrites the same thing, they undo each other on every save. Prettier's docs warn that stylistic lint rules "might conflict with Prettier".[^4] Biome and Oxlint avoid this by having no formatting rules in their linter.

> [!warning] Two formatters on save
> Leaving the Prettier extension on after moving to Biome: "Two formatters running on save will fight over the same file."[^8] See [[Code Quality Editor Setup]].

## Check yourself

> [!question]- Is `==` instead of `===` a formatter problem or a linter problem?
> A linter problem. It changes behaviour (type coercion), so a rule like Biome's `noDoubleEquals` or Oxlint's `eqeqeq` reports it.

> [!question]- Hooks already run the linter. Why run it again in CI?
> Hooks can be skipped with `--no-verify` or `HUSKY=0`, and a new clone may not have them installed. CI is the only place you can *require* the checks before merge.

> [!ai] Verified (2026-11-29)
> The three week-one bugs are real outputs in a scratch copy of the job-board layout: Biome 2.6.9 reported `noConsole`, `noDoubleEquals` and (with the nursery rule on) `noFloatingPromises`; Oxlint 1.95.0 with `oxlint-tsgolint` reported `no-console`, `eqeqeq` and `typescript/no-floating-promises`; `tsc` 7.0.2 reported `TS2322` for the salary line. `git commit --no-verify` and `HUSKY=0 git commit` both skipped the hooks.

## Related

[[Code Quality Choosing a Toolchain]] · [[Code Quality Git Hooks]] · [[Code Quality CI]] · [[_TypeScript|TypeScript]] · [[_Job Board|Job Board]]

[^1]: [[src 2026-11-29 code-quality docs]]: Biome editors, git-hooks and continuous-integration pages
[^2]: [[src 2026-11-29 code-quality docs]]: Husky how-to (Skipping Git Hooks)
[^3]: [[src 2026-11-29 code-quality docs]]: Oxlint type-aware; Biome rule `noFloatingPromises`
[^4]: [[src 2026-11-29 code-quality docs]]: Prettier comparison and integrating-with-linters
[^5]: [[src 2026-11-29 code-quality docs]]: Biome linter (Rules)
[^6]: [[src 2026-11-29 code-quality docs]]: commitlint local-setup (Test the hook)
[^7]: [[src 2026-11-29 code-quality docs]]: Biome why-biome; Oxlint and Oxfmt overview pages
[^8]: [[src 2026-11-29 code-quality docs]]: Biome editors (tip)

> [!lesson-nav] Code Quality · 1 of 10
> [[_Code Quality|← Previous]] · [[_Code Quality|Topic map]] · [[Code Quality Choosing a Toolchain|Next → Choosing a Toolchain]]
