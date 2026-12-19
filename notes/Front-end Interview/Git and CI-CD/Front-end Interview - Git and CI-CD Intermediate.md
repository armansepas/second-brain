---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[Code Quality CI]]", "[[Code Quality Git Hooks]]", "[[Git Undoing Things]]", "[[Git Stash Worktrees and Bisect]]", "[[Git History]]"]
questions: 3
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [mid]
aliases: []
tags: [interview, front-end-interview, git-and-ci-cd]
---

# Front-end Interview - Git and CI-CD Intermediate

> [!abstract] What this covers
> Build tools (Vite, Webpack and Turbopack at Azki; Vite at Tapsell), what a frontend CI pipeline runs (SnappShop and Azki ask for CI/CD, Tapsell names GitLab CI), and the Git commands that get you out of trouble ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q3 · medium · Vite vs Webpack: what's different? #level/mid

> [!success]- Answer
> **Short answer:** In development, **Vite** doesn't bundle your code. It serves source files as native ES modules and transforms them on request, and it pre-bundles dependencies with esbuild. Startup is near-instant and HMR stays fast as the app grows. For production, Vite bundles with Rollup (newer versions are moving to the Rust-based Rolldown). **Webpack** bundles in development and production alike. It's slower to start, but it's very configurable and has a huge loader and plugin ecosystem, plus native module federation.
>
> **Why:** Webpack's dev server rebuilds the affected part of a dependency graph. Vite lets the browser request modules and transforms only what's requested. Turbopack (Next.js's Rust bundler, now its default in recent versions) is another incremental approach.
>
> ```ts
> // vite.config.ts
> import { defineConfig } from 'vite';
> import react from '@vitejs/plugin-react';
> export default defineConfig({
>   plugins: [react()],
>   build: { target: 'es2019', sourcemap: true,
>            rollupOptions: { output: { manualChunks: { vendor: ['react', 'react-dom'] } } } },
> });
> ```
>
> Gotchas: Vite's `build.target` and the legacy plugin matter for old Android webviews (Tapsell). Environment variables are exposed through `import.meta.env.VITE_*`. Library mode (`build.lib`) suits SDKs. In a Webpack-to-Vite migration, `require` calls, `process.env` and custom loaders need replacements.
>
> **Example: the errors you hit migrating from CRA/Webpack to Vite**
>
> ```tsx
> // ✗ 1. Browser console after switching to Vite:
> //    Uncaught ReferenceError: process is not defined
> const api = process.env.REACT_APP_API_URL;
> // ✓ Vite exposes VITE_* variables on import.meta.env
> const api2 = import.meta.env.VITE_API_URL;
>
> // ✗ 2. Uncaught ReferenceError: require is not defined
> const logo = require("./logo.png");
> // ✓ ES imports only
> import logoUrl from "./logo.png";
>
> // ✗ 3. CRA's SVG-as-component import has no Vite equivalent built in
> import { ReactComponent as Logo } from "./logo.svg";
> // ✓ add vite-plugin-svgr, then
> import Logo from "./logo.svg?react";
>
> // Result on a ~1,500-module app (typical numbers):
> //   webpack dev server: cold start ~40 s, HMR ~2 s
> //   vite:               cold start ~1.5 s, HMR ~100 ms
> ```
>
> These three are the most common migration errors because Webpack used to quietly provide `process`, `require` and the SVGR loader. Vite works only with ES modules.
>
> **Common wrong answer:** "Vite is faster because it uses esbuild for everything." The dev-server speed comes mainly from serving native ESM without bundling.
>
> **Follow-ups:** "Why still bundle in production?" → Thousands of module requests with deep import chains are slow, even over HTTP/2.
>
> **Learn it:** _No vault lesson yet._

### Q4 · medium · What runs in a good frontend CI pipeline? #level/mid

> [!success]- Answer
> **Short answer:** Install from the lockfile → lint and format check → typecheck → unit and integration tests → build → bundle-size check → deploy a preview → E2E against the preview → deploy, with source maps uploaded to error tracking. Run cheap checks first and in parallel, cache dependencies and build outputs, and make the required checks block merges.
>
> **Why:** CI is the real quality bar, because local hooks can be skipped. Failing fast keeps feedback under about 10 minutes.
>
> ```yaml
> # .gitlab-ci.yml (sketch)
> stages: [check, test, build, e2e, deploy]
> default: { image: node:22, cache: { key: { files: [pnpm-lock.yaml] }, paths: [.pnpm-store] } }
> install: &install
>   before_script: [corepack enable, pnpm install --frozen-lockfile]
> lint:      { stage: check, <<: *install, script: [pnpm lint, pnpm typecheck] }
> unit:      { stage: test,  <<: *install, script: [pnpm test --coverage] }
> build:     { stage: build, <<: *install, script: [pnpm build, pnpm size-limit], artifacts: { paths: [dist/] } }
> e2e:       { stage: e2e, image: mcr.microsoft.com/playwright, script: [pnpm e2e] }
> deploy:    { stage: deploy, script: [./deploy.sh], rules: [{ if: '$CI_COMMIT_BRANCH == "main"' }] }
> ```
>
> Add-ons: Lighthouse CI budgets, a11y checks, dependency audit, commit-message lint, and caching per affected project in monorepos.
>
> **Example: a GitHub Actions pipeline with parallel jobs**
>
> ```yaml
> # .github/workflows/ci.yml
> name: ci
> on: { pull_request: {}, push: { branches: [main] } }
> concurrency: { group: ci-${{ github.ref }}, cancel-in-progress: true }  # new push cancels old run
> jobs:
>   check:                                  # lint + types: ~1 min
>     runs-on: ubuntu-latest
>     steps:
>       - uses: actions/checkout@v4
>       - uses: actions/setup-node@v4
>         with: { node-version: 22, cache: npm }
>       - run: npm ci
>       - run: npm run lint && npx tsc --noEmit
>   test:                                   # runs in parallel with check
>     runs-on: ubuntu-latest
>     steps: [ { uses: actions/checkout@v4 }, { uses: actions/setup-node@v4, with: { node-version: 22, cache: npm } },
>              { run: npm ci }, { run: npx vitest run --coverage } ]
>   e2e:
>     needs: [check, test]                  # only if the cheap checks passed
>     runs-on: ubuntu-latest
>     steps:
>       - uses: actions/checkout@v4
>       - uses: actions/setup-node@v4
>         with: { node-version: 22, cache: npm }
>       - run: npm ci && npx playwright install --with-deps chromium
>       - run: npm run build && npx playwright test
>       - if: failure()
>         uses: actions/upload-artifact@v4
>         with: { name: playwright-report, path: playwright-report/ }
> ```
>
> On the PR you see three checks: `check` and `test` run side by side, and `e2e` waits for both. When E2E fails, the Playwright HTML report (with traces) is attached to the run.
>
> **Common wrong answer:** Running only `npm test` and calling it CI.
>
> **Follow-ups:** "Where do pre-commit hooks fit?" → Fast local feedback (lint-staged). CI still re-runs everything.
>
> **Learn it:** [[Code Quality CI]] · [[Code Quality Git Hooks]]

### Q5 · medium · Which Git commands save you in a bad moment? #level/mid

> [!success]- Answer
> **Short answer:** `git reflog` to find "lost" commits after a bad reset or rebase. `git bisect` to binary-search for the commit that broke something. `git revert` to undo on shared history. `git cherry-pick` to move a fix between branches. `git stash` to park work. `git worktree` to check out a second branch next to the first, for example a hotfix in the middle of a feature.
>
> **Why:**
>
> ```bash
> git reflog                          # every position HEAD has been in
> git reset --hard HEAD@{3}           # go back to before the bad rebase (careful: discards changes)
>
> git bisect start; git bisect bad; git bisect good v1.4.0
> git bisect run pnpm test -- cart    # automate: exit code decides good/bad
> git bisect reset
>
> git revert <sha>                    # new commit that undoes <sha>; safe on main
> git cherry-pick <sha>               # apply a fix onto release branch
> git worktree add ../hotfix main     # second checkout, no stash juggling
> git restore --staged file.ts        # unstage; git restore file.ts discards edits
> ```
>
> Rules: on pushed or shared history use `revert`, not `reset`. Before something risky, make a backup branch (`git branch backup-before-rebase`). Commits stay recoverable through the reflog until they're garbage-collected (by default reflog entries expire after weeks to months).
>
> **Example: "the cart total is wrong since last week": finding the commit with bisect**
>
> ```bash
> $ git bisect start HEAD v2.3.0          # bad = now, good = last release
> Bisecting: 37 revisions left to test after this (roughly 5 steps)
> $ git bisect run pnpm vitest run src/cart/total.test.ts
> running  'pnpm' 'vitest' 'run' 'src/cart/total.test.ts'
> ...                                     # git checks out ~5 commits by itself
> 4e1d2a7c0f... is the first bad commit
> commit 4e1d2a7c0f...
>     refactor(cart): move totals into a selector
> bisect found first bad commit
> $ git bisect reset                      # back to where you started
>
> # The fix lands on main; production runs release/2.4, so carry it over:
> $ git switch release/2.4
> $ git cherry-pick 8c91e02
> [release/2.4 b77d0e3] fix(cart): include shipping in selector total
> ```
>
> Write a test that reproduces the bug first. Then `bisect run` searches 37 commits in about 5 steps (log₂ 37), and you get the exact commit that caused it.
>
> **Common wrong answer:** "Delete the folder and clone again."
>
> **Follow-ups:** "Committed a secret?" → Rotate the secret first. Then rewrite history (`git filter-repo`) and coordinate a force-push. Remember that forks and caches may still have it.
>
> **Learn it:** [[Git Undoing Things]] · [[Git Stash Worktrees and Bisect]] · [[Git History]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Git and CI-CD Basics]] · [[Front-end Interview - Git and CI-CD Senior]] · [[Front-end Interview - Git and CI-CD Expert]]

> [!lesson-nav] Front-end Interview · 46 of 63
> [[Front-end Interview - Git and CI-CD Basics|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Git and CI-CD Senior|Next → Git and CI-CD Senior]]
