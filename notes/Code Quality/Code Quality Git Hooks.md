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
aliases: [Husky, lint-staged, pre-commit hook, husky init, .husky]
tags: [code-quality, tooling, git, husky, lint-staged]
---

# Code Quality Git Hooks

> [!abstract] In one breath
> **Husky** (v9) makes Git run scripts from a committed `.husky/` folder. **lint-staged** (v17) is the script you run in `pre-commit`: it passes *only the staged files* to Biome or Oxlint, adds their fixes to the commit, and rolls everything back if a check fails.

## The story

Editors catch most problems, but not every teammate has the extension on, and the leaked `console.log` came from a quick fix committed from the terminal.
The job board wants every commit checked automatically. It must be fast (only the files in this commit), auto-fix formatting, and never lose half-finished work that isn't staged.

## The picture

```mermaid
sequenceDiagram
  participant Git as git commit
  participant H as Husky (.husky/_/pre-commit)
  participant LS as lint-staged
  participant T as biome check --write / tsc
  Git->>H: run pre-commit
  H->>LS: .husky/pre-commit → "lint-staged"
  LS->>LS: back up state in a git stash
  LS->>LS: hide unstaged parts of partially staged files
  LS->>T: staged files matching each glob
  alt every task passes
    T-->>LS: exit 0 (files maybe reformatted)
    LS->>Git: stage the fixes, restore hidden changes
    Git->>Git: commit-msg hook, then commit
  else a task fails
    T-->>LS: exit 1 + diagnostics
    LS->>Git: revert to original state, abort commit
  end
```
*lint-staged wraps your tools in a safety net: back up, run, stage fixes, or roll back.*[^1][^2]

## How it works

### 1. Git hooks in one paragraph
A **Git hook** is a script Git runs at a fixed moment: `pre-commit` before the commit is made, `commit-msg` after you've typed the message, `pre-push` before a push.[^4] Hooks normally live in `.git/hooks/`, which isn't committed, so nobody shares them. Husky fixes that.

### 2. Husky v9: hooks in a committed folder
**Pattern**
```bash
pnpm add -w -D -E husky@9.1.7
pnpm exec husky init     # creates .husky/pre-commit and adds "prepare": "husky"
```
`husky init` "creates a `pre-commit` script in `.husky/` and updates the `prepare` script in `package.json`".[^3] The `prepare` script runs after every `pnpm install`, so a fresh clone gets the hooks without anyone thinking about it.

What Husky actually does (read from the 9.1.7 files):
- sets `git config core.hooksPath .husky/_`, the Git feature it's built on;[^3]
- fills `.husky/_/` with tiny wrappers (git-ignored by a `*` in `.husky/_/.gitignore`);
- each wrapper sources `.husky/_/h`, which adds `node_modules/.bin` to `PATH` and runs *your* `.husky/<hook>` with `sh -e`.

So a hook file is a plain POSIX shell script. No shebang, no `chmod +x`, and `lint-staged` works without `npx`.

**In the job board:**
```sh
# .husky/pre-commit   (replaces the "pnpm test" that init wrote)
lint-staged
```

### 3. lint-staged: run tools on staged files only
lint-staged "will run arbitrary shell tasks with a list of staged files as an argument, filtered by a specified glob pattern".[^2] With `git add a.ts b.ts`, the task `biome check --write` runs as `biome check --write /abs/a.ts /abs/b.ts`. It always passes *absolute* paths.[^2]

Config can live in `package.json` (`"lint-staged": {…}`), `.lintstagedrc*`, or `lint-staged.config.js`.[^2]

**Pattern:** glob → command, or glob → array of commands.
| Value | Runs |
|---|---|
| `"*.ts": "cmd"` | one command |
| `"*.ts": ["a", "b"]` | `a`, then `b` if `a` passed (in order) |
| `"*.ts": [ ["a", "b"] ]` | `a` and `b` in parallel |
| `"*.ts": () => "tsc --noEmit"` | a function: **no** file list appended |
[^2]

A glob with no `/` matches the file's base name anywhere: `"*.ts"` matches `apps/api/src/jobs.ts`.[^2]

**In the job board** (`lint-staged.config.js`, Biome version):
```js
import { defineConfig } from "lint-staged/config"; // typed config

export default defineConfig({
  // TS: format + lint + safe fixes, THEN type-check the whole project
  "*.{ts,tsx}": [
    "biome check --write --no-errors-on-unmatched",
    () => "tsc -p tsconfig.json --noEmit", // function = no file args, so tsconfig is used
  ],
  // everything else Biome understands
  "*.{js,jsx,json,jsonc,css}": "biome check --write --no-errors-on-unmatched",
});
```
Why each piece:
- `--write`: formatting and safe fixes land in the commit ("Lint-staged will automatically add any modifications to the commit as long as there are no errors").[^2] Never `--unsafe` here ([[Code Quality Biome Linting]]).
- `--no-errors-on-unmatched`: stops Biome failing when none of the passed files are ones it processes.[^4]
- `tsc` as a function: given file names, `tsc` ignores `tsconfig.json`, so you get errors like "Cannot use JSX unless the '--jsx' flag is provided". The function form avoids that.[^2]
- Two globs that don't overlap, so two writers never touch the same file at once.

> [!example]- The Oxc version of `lint-staged.config.js`
> ```js
> import { defineConfig } from "lint-staged/config";
>
> const code = "*.{js,jsx,ts,tsx,mjs,cjs}";
> export default defineConfig({
>   // lint first (safe fixes), then format: one array = in order, no race
>   [code]: ["oxlint --fix", "oxfmt --no-error-on-unmatched-pattern"],
>   // every other file Oxfmt understands (json, md, yaml, css…)
>   [`!(${code})`]: "oxfmt --no-error-on-unmatched-pattern",
> });
> ```
> The Oxc docs show `"*.{js,…}": "pnpm run lint"` and `"*": "oxfmt --no-error-on-unmatched-pattern"` as two entries. Those globs overlap, and both can edit `.ts` files, which is the race lint-staged warns about. The negated glob above keeps them apart.[^2][^5]

### 4. What a failing commit looks like
Real run: `apps/api/src/jobs.ts` staged with a `console.log` and messy formatting.
```text
✖ biome check --write --no-errors-on-unmatched
↓ tsc -p tsconfig.json --noEmit
✖ Failed to run tasks for staged files!
⋯ Reverting to original state because of errors…
✔ Done reverting to original state!
apps/api/src/jobs.ts:2:3 lint/suspicious/noConsole  FIXABLE
  × Don't use console.
husky - pre-commit script failed (code 1)
```
The `tsc` step was skipped (`↓`) because the array stops at the first failure. Even the formatting Biome had applied was rolled back: the file went back to exactly what you staged.

### 5. Partially staged files are safe
**Partially staged** means a file has both staged and unstaged changes (`git status` shows `MM`). By default lint-staged hides the unstaged part, runs the tasks, then puts it back.[^2]
Real run: the staged part of `jobs.ts` got formatted and committed; an unstaged `// WIP` block below it stayed in the working tree, unformatted and uncommitted.

## Gotchas

> [!warning] Hooks don't run in GUIs (command not found)
> "GUIs, launched outside a terminal, don't initialize the version manager, leaving `PATH` without the Node install path." Put your nvm/fnm setup in `~/.config/husky/init.sh`, which Husky sources before every hook.[^3]

> [!warning] `prepare` breaks production installs
> If you install without devDependencies, `"prepare": "husky"` fails because Husky isn't there. Use `"prepare": "husky || true"`, or set `HUSKY=0` on CI and in Docker.[^3]

> [!warning] "Prevented an empty git commit!"
> If formatting makes the staged change identical to `HEAD` (you only re-indented), lint-staged aborts: "when tasks undo all staged changes, lint-staged will exit with an error". Use `--allow-empty` only if you mean it.[^2]

> [!warning] Overlapping globs that both write
> `"*": "prettier --write"` plus `"*.ts": "eslint --fix"` can edit the same file at the same time. Use non-overlapping globs, or one array per glob.[^2]

> [!warning] Hooks are optional, by design
> `git commit -n` / `--no-verify`, or `HUSKY=0 git commit`, skips them.[^3] That's fine for a WIP commit; the real gate is [[Code Quality CI]].

## Check yourself

> [!question]- Why does the `tsc` task use `() => "tsc -p tsconfig.json --noEmit"` instead of a string?
> A string gets the staged file names appended, and `tsc` ignores `tsconfig.json` when given files. The function form returns a complete command with no files added.

> [!question]- Biome reformatted a file, then the lint step failed. What's in the working tree?
> Your original staged content. lint-staged reverts to its stash backup on any error, so fixes from the failed run are discarded.

> [!ai] Verified (2026-11-29, husky 9.1.7, lint-staged 17.6.3, Biome 2.6.9, oxlint 1.95.0, oxfmt 0.80.0, TypeScript 7.0.2, git 2.56.1, pnpm 11.25.0)
> In a scratch job-board repo: `husky init` wrote `.husky/pre-commit` (`pnpm test`, mode 644) and `"prepare": "husky"`; `core.hooksPath` became `.husky/_`; the wrapper files are as described. Both `lint-staged.config.js` files type-check with `tsc --checkJs`. Real commits: the `noConsole` failure and rollback above; a `TS2322` type error blocked by the `tsc` task; the partially-staged `MM` file kept its WIP block; "Prevented an empty git commit!" after a format-only change. With the Oxc config, Oxlint's type-aware `no-floating-promises` fired on the staged files. `--no-verify` and `HUSKY=0` both skipped the hooks.

## Related

[[Code Quality Commit Messages]] · [[Code Quality CI]] · [[Code Quality Biome Setup]] · [[Code Quality Oxlint]] · [[Code Quality Oxfmt]]

[^1]: [[src 2026-11-29 code-quality docs]]: lint-staged README (How does lint-staged's stashing work?)
[^2]: [[src 2026-11-29 code-quality docs]]: lint-staged README (Configuration, Task concurrency, Filtering files, JS configuration files, Reformatting the code, `--allow-empty`, tsc FAQ)
[^3]: [[src 2026-11-29 code-quality docs]]: Husky index, get-started, how-to
[^4]: [[src 2026-11-29 code-quality docs]]: Biome recipes/git-hooks (Husky, lint-staged)
[^5]: [[src 2026-11-29 code-quality docs]]: Oxlint CI (Git hooks) and Oxfmt CI (Pre-commit hook)

> [!lesson-nav] Code Quality · 8 of 10
> [[Code Quality Editor Setup|← Previous]] · [[_Code Quality|Topic map]] · [[Code Quality Commit Messages|Next → Commit Messages]]
