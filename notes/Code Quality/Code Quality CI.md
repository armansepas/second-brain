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
aliases: [biome ci, code quality GitHub Actions, lint in CI]
tags: [code-quality, tooling, ci, github-actions]
---

# Code Quality CI

> [!abstract] In one breath
> CI runs the same checks as the hooks, but on the **whole repo**, read-only, on every push and PR: `biome ci` (or `oxlint` + `oxfmt --check`), `tsc --noEmit`, and commitlint over the PR's commits. It's the only layer nobody can skip, so make it a required check.

## The story

Two commits on the job board went in with `--no-verify` ("whatever", "also whatever"). Another teammate cloned the repo with `HUSKY=0` set globally and never had hooks at all.
The team needs a check that runs no matter what happens on a laptop, and that blocks the merge button until it's green.

## The picture

```mermaid
flowchart TB
  PR["push / pull request"] --> I["pnpm install<br/>--frozen-lockfile<br/>(HUSKY=0)"]
  I --> B["biome ci<br/>--error-on-warnings"]
  B --> T["tsc --noEmit"]
  T --> C{"pull request?"}
  C -- yes --> CL["commitlint<br/>--from base --to head"]
  C -- no --> G
  CL --> G(["green check<br/>required to merge"])
```
*One job, three gates, run in order; any red step fails the PR.*[^1][^2][^3]

## How it works

### 1. `biome ci`, not `biome check`
Compared with `check`, the `ci` command "doesn't provide any `--write`/`--fix` option", prints GitHub annotations when it runs on GitHub, lets you control threads, and uses `--changed` (not `--staged`) with VCS integration.[^1]
Fixing belongs on laptops; CI only reports.

### 2. The job board workflow
`.github/workflows/quality.yml` (Biome version). Action versions follow the Oxc docs (2026-11).[^4]

> [!example]- `.github/workflows/quality.yml`
> ```yaml
> name: Code quality
>
> on:
>   pull_request:
>   push:
>     branches: [main]
>
> permissions:
>   contents: read            # read-only token: this job never pushes
>
> env:
>   HUSKY: 0                  # never install git hooks on CI
>
> jobs:
>   quality:
>     runs-on: ubuntu-latest
>     steps:
>       - uses: actions/checkout@v7
>         with:
>           fetch-depth: 0    # commitlint needs the PR's commits, not just the tip
>           persist-credentials: false
>       - uses: pnpm/action-setup@v4   # reads "packageManager" from package.json
>       - uses: actions/setup-node@v6
>         with:
>           node-version: lts/*
>           cache: pnpm
>       - run: pnpm install --frozen-lockfile
>       - name: Format + lint + imports (Biome)
>         run: pnpm exec biome ci --error-on-warnings .
>       - name: Type-check
>         run: pnpm exec tsc -p tsconfig.json --noEmit
>       - name: Commit messages (PRs only)
>         if: github.event_name == 'pull_request'
>         run: pnpm exec commitlint --from ${{ github.event.pull_request.base.sha }} --to ${{ github.event.pull_request.head.sha }} --verbose
> ```

Why each choice:

| Line | Why | Alternative that lost |
|---|---|---|
| `HUSKY: 0` | "To avoid installing Git Hooks on CI servers or in Docker, use `HUSKY=0`."[^5] | letting `prepare` install hooks nobody uses |
| `pnpm exec biome` | uses the exact version pinned in `package.json` (`-E`)[^6] | `biomejs/setup-biome@v2` with `version: latest`: no Node needed, but it can drift from the pinned version[^1] |
| `--error-on-warnings` | `apps/web` keeps `noConsole` at `warn` for local debugging; warnings must not merge[^7] | making it `error` everywhere and annoying people mid-debug |
| `tsc --noEmit` | linters aren't compilers: even Oxlint's `--type-check` only covers linted files, and its docs say to run `tsc --noEmit` for the whole project[^8] | trusting the hook's `tsc`, which can be skipped |
| `fetch-depth: 0` + `--from/--to` | checks *every* commit in the PR, as in the commitlint CI guide[^3] | `--last`, which only checks the tip |

> [!tip] Pin actions to a SHA
> The Oxc docs: "For security, it is strongly recommended to pin all actions to a specific SHA hash instead of using a version tag like this."[^4]

### 3. The Oxc version
Swap the Biome step for two steps. Oxlint "will enable better warning/error annotations when it detects that it is running in a GitHub Actions environment".[^4]
```yaml
      - run: pnpm exec oxlint --deny-warnings   # fail on any warning, like --error-on-warnings
      - run: pnpm exec oxfmt --check            # fail if anything isn't formatted
```
Other ways to fail on warnings: `--max-warnings 0`, or `--quiet` to report errors only.[^9] For GitLab, use `--format=gitlab` and upload the report as a Code Quality artifact.[^4]

### 4. Only the changed files (big repos)
With `vcs.defaultBranch` set, `biome ci --changed` checks only files changed against `main`.[^10]
It's faster, but Biome "only processes the files that have diffs — it won't automatically check downstream files that import from them". Keep a full run on `main`.[^10]

## Gotchas

> [!warning] A fresh clone in CI exposed the warning
> In my CI simulation (fresh clone, `HUSKY=0`, `pnpm install --frozen-lockfile`), `biome ci --error-on-warnings .` failed on `apps/web/src/log.ts` (`noConsole`, a warning). Locally the hook had let it through, which is exactly the policy: fine to commit, not fine to merge.

> [!warning] Keep `fetch-depth: 0` for commitlint
> The commitlint CI guide sets `fetch-depth: 0` on checkout before linting the `--from base --to head` range. Don't drop it when you copy the workflow.[^3]

> [!ai] Added context, not from a source
> A workflow only *reports*. To block merges, mark the `quality` job as a **required status check** in the repo's branch protection (or ruleset) settings on GitHub.
> `actions/checkout` fetches only the tip commit by default, which is why `fetch-depth: 0` matters: without it the PR's base commit isn't in the clone for `--from`.

## Check yourself

> [!question]- Why does CI run `biome ci` instead of `biome check --write`?
> CI must not change code; it reports. `biome ci` has no write option and prints GitHub annotations on the PR.

> [!question]- The hooks already ran commitlint. Why `--from base --to head` in CI?
> Hooks can be skipped (`--no-verify`, `HUSKY=0`). CI checks every commit in the PR, including ones made without hooks.

> [!ai] Verified (2026-11-29, Biome 2.6.9, oxlint 1.95.0, oxfmt 0.80.0, @commitlint/cli 21.3.0, TypeScript 7.0.2, pnpm 11.25.0)
> The workflow file parses (`biome check` on `.github/`). GitHub Actions itself was **not** run; I ran the same steps in a fresh clone with `HUSKY=0 CI=true`: `core.hooksPath` stayed unset, `biome ci --error-on-warnings .` exited 1 on one warning (0 without the flag), `tsc --noEmit` exited 0, and `commitlint --from <first sha> --to HEAD` passed on the clean history. On an earlier history that had them, the same range command flagged the two `--no-verify` commits. With `GITHUB_ACTIONS=true`, `biome ci` printed `::warning title=lint/suspicious/noConsole,…` annotations. `oxlint --deny-warnings` and `--max-warnings 0` each exited 1 on one warning; `oxfmt --check` exited 0 on formatted files.

## Related

[[Code Quality Git Hooks]] · [[Code Quality Commit Messages]] · [[Code Quality Biome Linting]] · [[Code Quality Oxlint]] · [[_Turborepo|Turborepo]] · [[_Job Board|Job Board]]

[^1]: [[src 2026-11-29 code-quality docs]]: Biome recipes/continuous-integration
[^2]: [[src 2026-11-29 code-quality docs]]: Biome linter (severity and `--error-on-warnings`)
[^3]: [[src 2026-11-29 code-quality docs]]: commitlint ci-setup (GitHub Actions)
[^4]: [[src 2026-11-29 code-quality docs]]: Oxlint CI and Oxfmt CI (GitHub Actions, GitLab CI)
[^5]: [[src 2026-11-29 code-quality docs]]: Husky how-to (CI server and Docker)
[^6]: [[src 2026-11-29 code-quality docs]]: Biome install (Version pinning)
[^7]: [[src 2026-11-29 code-quality docs]]: Biome linter (Change rule severity)
[^8]: [[src 2026-11-29 code-quality docs]]: Oxlint type-aware (Type checking diagnostics)
[^9]: [[src 2026-11-29 code-quality docs]]: Oxlint quickstart (Fail CI reliably)
[^10]: [[src 2026-11-29 code-quality docs]]: Biome integrate-with-vcs (Process only changed files)

> [!lesson-nav] Code Quality · 10 of 10
> [[Code Quality Commit Messages|← Previous]] · [[_Code Quality|Topic map]] · [[_Networking|Next → Networking]]
