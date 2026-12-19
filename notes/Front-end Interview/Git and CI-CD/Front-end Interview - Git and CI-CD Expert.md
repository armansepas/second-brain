---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[Project Architectures Monorepo vs Polyrepo]]", "[[System Design Observability]]"]
questions: 2
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [senior]
aliases: []
tags: [interview, front-end-interview, git-and-ci-cd]
---

# Front-end Interview - Git and CI-CD Expert

> [!abstract] What this covers
> Keeping CI fast in a monorepo (SnappBox mentions Nx build pipelines) and releasing safely with flags, canaries and rollbacks (Azki mentions feature flags and CI/CD) ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q8 · expert · How do you speed up CI for a big monorepo? #level/senior

> [!success]- Answer
> **Short answer:** Do less work, then do it in parallel. Run **only affected projects** (from the dependency graph and the PR diff), share a **remote cache** so a task already done anywhere is never redone, cache package-manager downloads, **split** test suites across machines, and run E2E only for apps that changed. Measure the pipeline's critical path and attack the slowest step first.
>
> **Why:** In a monorepo, CI time grows with repo size unless the work is limited to what changed.
>
> ```bash
> # Nx: only what this PR touched, 3 tasks in parallel, using remote cache
> npx nx affected -t lint test build --base=origin/main --head=HEAD --parallel=3
> # Turbo
> npx turbo run lint test build --filter=...[origin/main] --cache-dir=.turbo
> # Playwright sharding across 4 CI jobs
> npx playwright test --shard=${CI_NODE_INDEX}/${CI_NODE_TOTAL}
> ```
>
> Other techniques: declare cache inputs correctly (env vars, config files) so cache hits are trustworthy; save the store with a lockfile-hash key (`pnpm store`); prebuilt Docker images with browsers installed; typecheck with project references (incremental `tsc -b`); skip work for docs-only changes; and a nightly full run as a safety net in case affected detection misses something.
>
> **Example: affected builds in GitHub Actions, and the shallow-clone bug**
>
> ```yaml
> jobs:
>   ci:
>     runs-on: ubuntu-latest
>     steps:
>       - uses: actions/checkout@v4
>         with: { fetch-depth: 0 }          # ✗ default depth 1 → Nx can't find the base commit
>       - uses: nrwl/nx-set-shas@v4         # sets NX_BASE / NX_HEAD from the last green main run
>       - uses: pnpm/action-setup@v4
>       - uses: actions/setup-node@v4
>         with: { node-version: 22, cache: pnpm }
>       - run: pnpm install --frozen-lockfile
>       - run: pnpm nx affected -t lint test build --parallel=3
>         env: { NX_CLOUD_ACCESS_TOKEN: "${{ secrets.NX_CLOUD_ACCESS_TOKEN }}" }
>
> # Typical log on a PR that touched packages/ui:
> #  NX   Running targets lint, test, build for 4 projects (ui + the 3 apps that use it)
> #  NX   Successfully ran targets lint, test, build for 4 projects
> #       Nx read the output from the cache instead of running the command for 7 out of 12 tasks.
> ```
>
> With the default shallow clone, the base commit isn't there, so `affected` fails or falls back to building everything. `nx-set-shas` compares against the last successful `main` build, not just the previous commit.
>
> **Common wrong answer:** "Buy bigger runners." That helps a little, but caching and affected-only builds are worth orders of magnitude more.
>
> **Follow-ups:** "Cache poisoning risk?" → Only trusted branches write to the remote cache, and PRs from forks only read.
>
> **Learn it:** [[Project Architectures Monorepo vs Polyrepo]]

### Q9 · expert · How do you release safely? #level/senior

> [!success]- Answer
> **Short answer:** Separate **deploy** from **release**. Deploy often, with immutable versioned assets. Turn features on with **flags** for a percentage of users (canary). Watch error rate and Web Vitals for that group, with automatic rollback triggers. Keep the previous build ready so rollback is instant. Upload source maps so production errors are readable.
>
> **Why:** Frontend releases reach every user immediately and can't be "patched on one server". Safety comes from limiting the blast radius and from fast detection.
>
> Ingredients:
> - **Immutable assets:** hashed filenames, cached forever, with the HTML pointing at the current version. Keep old chunks for a while so open tabs don't hit 404s on lazy-loaded chunks after a deploy, and handle `ChunkLoadError` with a reload prompt.
> - **Canary / progressive rollout:** route 5% of traffic to the new version (load-balancer weights or flags), compare its error rate and Web Vitals against the baseline, then expand.
> - **Feature flags:** kill switches for risky features, evaluated on the server to avoid flicker, and old flags removed on a schedule.
> - **Observability:** Sentry release tracking, RUM dashboards per version, alerts.
> - **Rollback:** a one-click redeploy of the previous image or tag. Database or API changes must be backward-compatible (expand → migrate → contract) so a frontend rollback doesn't break.
> - **Release notes and versions:** tags plus generated changelogs.
>
> **Example: surviving a deploy while users have the old version open**
>
> ```ts
> // ✗ Bug after every deploy (Sentry):
> //   TypeError: Failed to fetch dynamically imported module:
> //   https://shop.example.ir/assets/Checkout-3f2a1c9b.js
> // The open tab still runs the old JS, and the old chunk was deleted.
>
> // ✓ Fix 1 (Vite): reload once when a lazy chunk fails to load
> window.addEventListener("vite:preloadError", (event) => {
>   if (sessionStorage.getItem("reloaded-for-chunk")) return; // avoid a reload loop
>   sessionStorage.setItem("reloaded-for-chunk", "1");
>   event.preventDefault();
>   window.location.reload();
> });
>
> // ✓ Fix 2 (deploy): keep the previous release's /assets for a few days,
> //   and tag errors with the release so the canary is comparable
> //   npx @sentry/cli sourcemaps inject ./dist
> //   npx @sentry/cli sourcemaps upload --release="$GIT_SHA" ./dist
> Sentry.init({ dsn, release: import.meta.env.VITE_GIT_SHA });
> ```
>
> Each fix covers a different failure: keeping old assets stops the 404s, and the one-time reload moves users still on the old version to the new one. With release tags you can compare the canary's error rate to the previous version on one Sentry chart.
>
> **Common wrong answer:** "We test thoroughly, so we don't need rollbacks."
>
> **Follow-ups:** "Users are stuck on an old SPA version?" → Version-check polling or a service worker update prompt, and a minimum supported version for the API.
>
> **Learn it:** [[System Design Observability]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Git and CI-CD Basics]] · [[Front-end Interview - Git and CI-CD Intermediate]] · [[Front-end Interview - Git and CI-CD Senior]]

> [!lesson-nav] Front-end Interview · 48 of 63
> [[Front-end Interview - Git and CI-CD Senior|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Architecture Basics|Next → Architecture Basics]]
