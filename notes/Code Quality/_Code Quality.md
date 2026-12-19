---
type: map
status: draft
sources: ["[[src 2026-11-29 code-quality docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Code Quality, Code Quality map, linting and formatting]
tags: [code-quality, tooling]
---

# Code Quality

> [!abstract] What this topic is
> Linters, formatters and Git hooks for a TypeScript monorepo in 2026-11: Biome 2.6.9, or Oxlint 1.95.0 + Oxfmt 0.80.0, plus Husky 9.1.7, lint-staged 17.6.3 and commitlint 21.3.0.
> By the end you can choose a toolchain, configure it for a monorepo, wire it into the editor, the commit and CI, and know which layer actually guarantees anything.

## The running example

You're adding **guardrails to the [[_Job Board|job board]] monorepo** (`apps/web`, `apps/api`, `packages/*`). Week one hurt three ways: PR diffs full of quote and indent changes, a `console.log` that put applicant emails in the API logs, and an un-awaited `notifyEmployer()` that silently lost employer notifications.
Each note adds one layer, until a bad commit is fixed or refused locally and a bad PR can't merge.

## The journey

```mermaid
flowchart LR
  subgraph why["Why and which"]
    A["Code Quality Overview"] --> B["Code Quality Choosing a Toolchain"]
  end
  subgraph biome["Path 1: Biome"]
    C["Code Quality Biome Setup"] --> D["Code Quality Biome Linting"]
  end
  subgraph oxc["Path 2: Oxc"]
    E["Code Quality Oxlint"] --> F["Code Quality Oxfmt"]
  end
  subgraph wire["Wire it in"]
    G["Code Quality Editor Setup"] --> H["Code Quality Git Hooks"] --> I["Code Quality Commit Messages"] --> J["Code Quality CI"]
  end
  B --> C
  B -.-> E
  D --> G
  F -.-> G
  class A,B,C,D,E,F,G,H,I,J internal-link
```
*Click a box to open that note. The job board takes the Biome path (solid arrows); the Oxc path (dashed) shows the same setup with the other toolchain. Read one or both.*

## Reading order

| # | Note | You'll learn | The job board gets… |
|---|---|---|---|
| 1 | [[Code Quality Overview]] | formatter vs linter vs type checker; editor, hooks, CI | the plan: three layers, CI is the gate |
| 2 | [[Code Quality Choosing a Toolchain]] | Biome vs Oxlint + Oxfmt vs ESLint + Prettier | the decision (Biome) and why |
| 3 | [[Code Quality Biome Setup]] | install, `biome.jsonc`, `check`/`ci`, monorepo `extends: "//"` | one root config, a nested one for `apps/web` |
| 4 | [[Code Quality Biome Linting]] | groups, presets, severity, domains, safe/unsafe fixes, `biome-ignore` | `noConsole` + `noFloatingPromises` as errors |
| 5 | [[Code Quality Oxlint]] | `.oxlintrc.json`, categories, plugins, type-aware rules, fix levels | the same catches, Oxc version |
| 6 | [[Code Quality Oxfmt]] | `.oxfmtrc.json`, defaults vs Prettier, built-in sorting | Prettier-style formatting, Oxc version |
| 7 | [[Code Quality Editor Setup]] | extensions, format and fix on save, shared `.vscode/` | squiggles while typing, fixes on save |
| 8 | [[Code Quality Git Hooks]] | Husky v9, lint-staged, stash backup, partial staging | `pre-commit` that fixes or refuses |
| 9 | [[Code Quality Commit Messages]] | commitlint, Conventional Commits, `commit-msg` | `feat(api): …` messages, enforced |
| 10 | [[Code Quality CI]] | `biome ci`, GitHub Actions, commitlint ranges, `HUSKY=0` | a required check on every PR |

## Practice

*Coming next.*

| Kind | Note | Trains |
|---|---|---|
| — | none yet | — |

## Related topics

- [[_TypeScript|TypeScript]]: `tsc --noEmit` is the type-check layer, and type-aware lint rules lean on it
- [[_Turborepo|Turborepo]]: the job board's monorepo runner; Biome has a `turborepo` lint domain
- [[_Next.js|Next.js]], [[_React|React]], [[_Tailwind CSS|Tailwind CSS]]: Biome domains and Oxlint plugins exist for each
- Prettier, ESLint: *no topic yet* (covered here only as context)
- GitHub Actions: *no topic yet*

## Not covered yet

Biome GritQL and JavaScript plugins · Oxlint JS plugins (ESLint plugins in Oxlint) · Oxlint multi-file analysis and nested configs · Oxfmt embedded formatting and Tailwind class sorting · Vite+ · Lefthook and the pre-commit framework · commitlint custom rules and prompts · pre-push hooks · running checks through Turborepo caching

Source: [[src 2026-11-29 code-quality docs]]

> [!lesson-nav] Code Quality
> [[Git SSH Authentication|← Previous]] · [[index|All topics]] · [[Code Quality Overview|Next → Overview]]
