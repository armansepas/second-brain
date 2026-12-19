---
type: concept
status: draft
sources: ["[[src 2026-11-30 git docs]]"]
created: 2026-11-30
updated: 2026-11-30
verified:
review_after: 2028-11-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [working tree, index, staging area, git add, git status, git diff --staged, .gitignore, .gitattributes, git rm --cached]
tags: [git, version-control]
---

# Git Three Areas

> [!abstract] In one breath
> Every file has up to three versions: the **working tree** (what you edit), the **index** (the next commit, as you've staged it) and **`HEAD`** (the last commit). `git add` copies working tree → index, `git commit` turns the index into a commit, and `git status` / `git diff` compare the pairs.

## The story

You're adding startup logging to `apps/api/server.ts`, plus a new `apps/api/config.ts`. You stage `server.ts`, then edit it again.
Now `git status` shows `MM`. Which version gets committed? And why did `.env.local` still show up as modified after you added `.env.*` to `.gitignore`?

## The picture

```mermaid
flowchart LR
  WT["Working tree"] -- "git add" --> IX["Index (staging area)"]
  IX -- "git commit" --> H["HEAD (last commit)"]
  IX -- "git restore file" --> WT
  H -- "git restore --staged file" --> IX
  WT -. "git diff" .- IX
  IX -. "git diff --staged" .- H
  WT -. "git diff HEAD" .- H
```
*Solid arrows copy content. Dotted lines are the three `git diff` comparisons.*[^1][^2]

Pro Git's names for them: HEAD = "Last commit snapshot, next parent", Index = "Proposed next commit snapshot", Working Directory = "Sandbox".[^3]

## How it works

### 1. The index is the next commit
"The index, also known as the "staging area", is a list of files and the contents of each file, stored as a blob."[^1] It's flat (paths, not folders), and `git commit` converts it into trees.[^1]
```sh
$ git ls-files --stage apps/api     # mode, blob ID, stage number (0 = normal), path
100644 0f39fa2c77a7eb55af9ce87106070022da01fe73 0	apps/api/server.ts
```
The stage number is `0` normally, and `1`–`3` during a merge conflict ([[Git Merge Conflicts]]).[^1]

### 2. Read `git status --short`
Two columns: **left = index vs HEAD**, **right = working tree vs index**.

**In the job board** (real output):
```sh
$ git status --short           # edited server.ts, created config.ts
 M apps/api/server.ts          # changed, not staged
?? apps/api/config.ts          # untracked: Git has never seen it
$ git add apps/api/server.ts
$ git status --short
M  apps/api/server.ts          # staged
?? apps/api/config.ts
$ # edit server.ts again
$ git status --short
MM apps/api/server.ts          # staged version AND a newer unstaged edit
```
`MM` means a commit *now* would take the staged version, not the file on disk. `git add` snapshots content at that moment.

### 3. The three diffs
```sh
$ git diff                    # working tree vs index: what you could still add
-console.log("api up")
+console.log("api up on", 3000)
$ git diff --staged           # index vs HEAD: what will be committed
+console.log("api up")
$ git diff HEAD --stat        # working tree vs HEAD: everything since the last commit
 apps/api/server.ts | 1 +
```
`--staged` is a synonym of `--cached`.[^2]

### 4. Moving content back
| You want to… | Command |
|---|---|
| unstage, keep the edit | `git restore --staged apps/api/server.ts` |
| throw away an unstaged edit | `git restore apps/api/server.ts` (gone for good) |
| stage only some hunks | `git add -p` (2.54 shows each hunk's status and lets you revisit a file)[^4] |
| commit every tracked change | `git commit -a` (skips untracked files) |

"By default, if `--staged` is given, the contents are restored from `HEAD`, otherwise from the index."[^5] More in [[Git Undoing Things]].

## `.gitignore`: keep untracked files untracked

"A `gitignore` file specifies intentionally untracked files that Git should ignore. Files already tracked by Git are not affected".[^6]

**In the job board:** `job-board/.gitignore` at the repo root, so it covers every app and package.
```gitignore
# directories only (trailing /), at any depth
node_modules/
.next/
# secrets stay local, but the template is committed (! re-includes)
.env
.env.*
!.env.example
*.log
```
```sh
$ git check-ignore -v .env debug.log apps/web/.next/b.js .env.example   # which rule matched?
.gitignore:5:.env	.env
.gitignore:8:*.log	debug.log
.gitignore:3:.next/	apps/web/.next/b.js
.gitignore:7:!.env.example	.env.example   # -v also shows negations; without -v it exits 1 (not ignored)
```

> [!warning] Ignoring a file you already committed does nothing
> `.env.local` was committed by mistake, so `.env.*` doesn't hide its changes (`git status` still showed ` M .env.local`). Fix: `git rm --cached .env.local` (removes it from the index, keeps it on disk), then commit.[^6] The secret is still in history: rotate it.

> [!warning] Comments must be on their own line
> `.env   # secrets` is a pattern for a file literally named `.env   # secrets`, so `.env` stays visible (tested). A line *starting* with `#` is a comment; there are no trailing comments.[^6]

> [!warning] You can't re-include a file inside an ignored folder
> With `dist/` + `!dist/keep.txt`, `keep.txt` stays ignored: "It is not possible to re-include a file if a parent directory of that file is excluded."[^6] Write `dist/*` + `!dist/keep.txt` instead (tested: it then shows as untracked).

Other ignore files: `.git/info/exclude` (this clone only) and `core.excludesFile` (all your repos, e.g. `.DS_Store`).[^6]

## `.gitattributes`: per-path behaviour

Each line is "pattern attr1 attr2 ...".[^7] Commit it at the root.

```gitattributes
# Git decides text vs binary and normalizes line endings
* text=auto
# scripts must stay LF even on Windows checkouts
*.sh text eol=lf
# binary = -diff -merge -text
*.png binary
# no noisy lockfile diffs; GitHub also collapses it
pnpm-lock.yaml -diff linguist-generated
```
- `text=auto`: "Git decides by itself whether the file is text or binary."[^7]
- `binary` "is equivalent to: [attr]binary -diff -merge -text".[^7]

> [!ai] Added context, not from a source
> `linguist-generated` isn't a Git attribute. Git stores it and ignores it, and GitHub's Linguist reads it to collapse the file in pull request diffs.

```sh
$ git check-attr -a pnpm-lock.yaml logo.png
pnpm-lock.yaml: diff: unset
pnpm-lock.yaml: text: auto
pnpm-lock.yaml: linguist-generated: set
logo.png: binary: set
logo.png: diff: unset
logo.png: merge: unset
logo.png: text: unset
$ git diff pnpm-lock.yaml
Binary files a/pnpm-lock.yaml and b/pnpm-lock.yaml differ   # -diff in action
```

## Check yourself

> [!question]- `git status --short` shows `MM file`. What happens on `git commit`?
> The staged (index) version is committed. The newer working-tree edit stays uncommitted.

> [!question]- `git diff` prints nothing but `git status` says changes are staged. Why?
> `git diff` compares working tree to index, and they match. Use `git diff --staged` to see what's staged.

> [!question]- You add `secrets.json` to `.gitignore` but it still shows as modified. Why, and what's the fix?
> It's tracked, and ignore rules only affect untracked files. `git rm --cached secrets.json`, commit, and rotate the secret.

> [!ai] Verified (2026-11-30, git 2.56.1)
> Every `status --short`, `diff`, `ls-files --stage`, `check-ignore -v`, `check-attr -a` and binary-diff output above is real, from a scripted scratch repo. The tracked `.env.local` trap and the `dist/` vs `dist/*` re-include case were tested.

## Related

[[Git Object Model]] · [[Git Undoing Things]] · [[Git History]] · [[_Code Quality|Code Quality]] (lint-staged runs on exactly the staged files: [[Code Quality Git Hooks]])

[^1]: [[src 2026-11-30 git docs]]: gitdatamodel(7), The index
[^2]: [[src 2026-11-30 git docs]]: git-diff(1), Description
[^3]: [[src 2026-11-30 git docs]]: Pro Git ch7, Reset Demystified (The Three Trees)
[^4]: [[src 2026-11-30 git docs]]: release notes 2.54.0
[^5]: [[src 2026-11-30 git docs]]: git-restore(1)
[^6]: [[src 2026-11-30 git docs]]: gitignore(5), Description, Pattern format and Notes
[^7]: [[src 2026-11-30 git docs]]: gitattributes(5)

> [!lesson-nav] Git · 4 of 13
> [[Git Refs and HEAD|← Previous]] · [[_Git|Topic map]] · [[Git History|Next → History]]
