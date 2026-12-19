---
type: howto
status: draft
sources: ["[[src 2026-11-29 code-quality docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior]
aliases: [commitlint, Conventional Commits, commit-msg hook]
tags: [code-quality, tooling, git, commitlint]
---

# Code Quality Commit Messages

> [!abstract] In one breath
> **commitlint** checks each commit message against a convention, usually Conventional Commits (`type(scope): subject`). It runs in Husky's `commit-msg` hook for fast feedback, and in CI over the PR's commits because hooks can be skipped. It's optional: add it when you want readable history or generated changelogs.

## The story

The job board's history reads `wip`, `fix`, `Added stuff`, `asdf`. Nobody can tell which commit touched the API, and a changelog is impossible.
The team agrees on `feat(api): …`, `fix(web): …`, and wants a commit with a bad message to be refused on the spot.

## The picture

```mermaid
flowchart LR
  A["git commit -m '…'"] --> P["pre-commit<br/>lint-staged"]
  P --> M["commit-msg<br/>commitlint --edit $1"]
  M -- "valid" --> C(["commit created"])
  M -- "invalid" --> X(["commit refused<br/>message shown with the broken rules"])
```
*commitlint runs after the code checks, on the message file Git passes to the hook.*[^1]

## How it works

### 1. The convention
**Conventional Commits** shape: `type(scope): subject`. `@commitlint/config-conventional` accepts these types (from its real error message): `build, chore, ci, docs, feat, fix, perf, refactor, revert, style, test`.[^1]

**In the job board:** the scope is the workspace folder.
```text
feat(api): count remote jobs
fix(web): show salary range on job card
ci: add code quality workflow
```

### 2. Install and configure
```bash
pnpm add -w -D -E @commitlint/cli@21.3.0 @commitlint/config-conventional@21.3.0
echo "export default { extends: ['@commitlint/config-conventional'] };" > commitlint.config.js
```
[^2] `export default` works because the job board's root `package.json` has `"type": "module"`.

### 3. The hook
"commitlint runs on the `commit-msg` hook, not on git's `pre-commit` hook."[^1] Git passes the path of the message file as `$1`, and `--edit` tells commitlint to read it.

**Pattern** (from the docs, npm):
```sh
# .husky/commit-msg
npx --no -- commitlint --edit $1
```
**In the job board** (pnpm). Husky already puts `node_modules/.bin` on `PATH`, so `pnpm exec` runs the pinned local copy:
```sh
# .husky/commit-msg
pnpm exec commitlint --edit "$1"
```
The docs' pnpm example uses `pnpm dlx commitlint`, which fetches commitlint from the registry instead of using the installed one.[^1] `pnpm exec` avoids that.

### 4. Real rejections
```text
$ git commit -m "foo: this will fail"
⧗   --- input ---
foo: this will fail
✖   type must be one of [build, chore, ci, docs, feat, fix, perf, refactor, revert, style, test] [type-enum]
✖   found 1 problems, 0 warnings
husky - commit-msg script failed (code 1)

$ git commit -m "Added stuff"
✖   subject may not be empty [subject-empty]
✖   type may not be empty [type-empty]
```
A valid message prints nothing; add `--verbose` to see a success line.[^1]

### 5. Try it without committing
```bash
echo "feat: add new feature" | pnpm exec commitlint --default-config   # no config file needed
pnpm exec commitlint --from HEAD~1 --to HEAD --verbose                 # check the last commit
```
[^1] The same `--from … --to …` range is what CI uses on a pull request ([[Code Quality CI]]).

## Gotchas

> [!warning] Needs Node 22.12+
> `@commitlint/cli` 21.3.0 declares `engines.node >= 22.12.0`, and the docs say "The hook needs Node.js 22.12 or later."[^1]

> [!warning] The hook is easy to skip
> `git commit -n` skips `commit-msg` too. The docs: local linting "can easily be tinkered with. To ensure all commits are linted you'll want to check commits on an automated CI Server too."[^1]

## Check yourself

> [!question]- Why does commitlint go in `commit-msg` and not `pre-commit`?
> In `pre-commit` the message doesn't exist yet. Git writes it to a file and passes that path to `commit-msg` as `$1`.

> [!question]- Is `chore(api): note` valid with config-conventional?
> Yes: `chore` is an allowed type, `api` is the scope, `note` is a non-empty subject.

> [!ai] Verified (2026-11-29, @commitlint/cli 21.3.0, husky 9.1.7, Node 24.22.3)
> In a scratch job-board repo the `.husky/commit-msg` above rejected `foo: this will fail` and `Added stuff` with the exact output shown, and accepted `chore(api): note` and `feat(api): count remote jobs`. `commitlint --from <sha> --to HEAD` flagged the two `--no-verify` commits (`whatever`, `also whatever`).

## Related

[[Code Quality Git Hooks]] · [[Code Quality CI]] · [[Code Quality Overview]]

[^1]: [[src 2026-11-29 code-quality docs]]: commitlint local-setup (Add hook, Test)
[^2]: [[src 2026-11-29 code-quality docs]]: commitlint getting-started

> [!lesson-nav] Code Quality · 9 of 10
> [[Code Quality Git Hooks|← Previous]] · [[_Code Quality|Topic map]] · [[Code Quality CI|Next → CI]]
