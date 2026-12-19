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
aliases: [refs, branch, HEAD, detached HEAD, git tag, annotated tag, lightweight tag, revision syntax, HEAD~1, reftable, ORIG_HEAD]
tags: [git, version-control, internals]
---

# Git Refs and HEAD

> [!abstract] In one breath
> A **ref** is a name that points at an object ID: branches live in `refs/heads/`, tags in `refs/tags/`, remote-tracking branches in `refs/remotes/`. **`HEAD`** usually points at a branch (a *symbolic* ref), and committing moves that branch forward. Point `HEAD` straight at a commit and you're in **detached HEAD**.

## The story

You start the salary filter with `git switch -c feat/salary-filter`. Then you check out the `v0.1.0` tag to reproduce a bug and Git warns you about "detached HEAD".
Is it dangerous? Where did your branch go? Knowing that a branch is a 41-byte file answers both.

## The picture

```mermaid
gitGraph
  commit id: "05dea22 scaffold"
  commit id: "9ebe66a job title" tag: "v0.1.0"
  branch feat/salary-filter
  commit id: "738144b salaryMin"
```
*`main` and the tag both point at `9ebe66a`. `feat/salary-filter` points one commit further, and `HEAD → feat/salary-filter` means the next commit moves that branch.*[^1]

## How it works

### 1. A branch is a file holding a commit ID
"A branch refers to a commit ID. That commit is the latest commit on the branch."[^1] With the default `files` backend it's literally a file:
```sh
$ cat .git/refs/heads/main
9ebe66ab3cbe72b391df85140688f1c9d965d5e4
$ git show-ref                         # every ref and its target
9ebe66ab… refs/heads/main
0bfd9fb8… refs/tags/v0.1.0             # an annotated tag points at a tag object
9ebe66ab… refs/tags/v0.1.0-light       # a lightweight tag points straight at the commit
```
Creating a branch writes one small file. That's why Git branches are cheap and why you should make them freely.

### 2. HEAD: "which branch am I on?"
`HEAD` is either "a symbolic reference to your current branch, for example `ref: refs/heads/main`", or "a direct reference to a commit ID", which is **detached HEAD**.[^1]

```mermaid
stateDiagram-v2
  OnBranch: HEAD → refs/heads/feat/salary-filter
  Detached: HEAD → 9ebe66a (no branch)
  OnBranch --> OnBranch: git commit (branch moves, HEAD follows)
  OnBranch --> Detached: git switch --detach v0.1.0
  Detached --> Detached: git commit (only HEAD moves)
  Detached --> OnBranch: git switch - or git switch -c new-branch
```
*In detached HEAD, new commits hang off `HEAD` alone. Switch away without naming them and only the reflog remembers them.*[^1]

**In the job board** (real output):
```sh
$ git switch -c feat/salary-filter
Switched to a new branch 'feat/salary-filter'
$ cat .git/HEAD
ref: refs/heads/feat/salary-filter
$ git switch --detach v0.1.0
HEAD is now at 9ebe66a feat(validators): add job title
$ cat .git/HEAD
9ebe66ab3cbe72b391df85140688f1c9d965d5e4     # a raw ID: no branch
$ git switch -                                # back to the previous branch
Switched to branch 'feat/salary-filter'
```
`git checkout v0.1.0` does the same and prints the long "You are in 'detached HEAD' state…" advice. `git switch v0.1.0` refuses ("fatal: a branch is expected, got tag 'v0.1.0'") unless you add `--detach`, which is the point of `switch`.

> [!tip] Keep commits made in detached HEAD
> Run `git switch -c fix/old-bug` *before* switching away. The new branch takes over the commits.

### 3. Tags: names that don't move
Branches move when you commit, tags "are usually not changed after they're created".[^1]

| | Lightweight `git tag v1` | Annotated `git tag -a v1 -m "…"` |
|---|---|---|
| What's stored | only a ref to the commit | a tag object (tagger, date, message) plus a ref to it[^1] |
| Use for | private bookmarks | releases (`v1.0.0`): `git describe` and `--follow-tags` use them |

```sh
$ git describe                 # nearest annotated tag + commits since + "g" + short ID
v1.0.0-1-ge5277a4
$ git push --follow-tags       # plain "git push" sends NO tags; this sends annotated ones
 * [new tag]         v1.0.0 -> v1.0.0
$ git push origin v1.0.0-light # any tag, pushed by name
```
`--follow-tags` pushes "annotated tags … that are missing from the remote but are pointing at commit-ish that are reachable from the refs being pushed".[^2] Set `push.followTags=true` to make it the default.

### 4. Remote-tracking branches and special refs

| Ref | What it is |
|---|---|
| `refs/remotes/origin/main` | "the last-known state of a branch in a remote repository", updated by `git fetch`[^1] |
| `ORIG_HEAD` | the old tip, saved by `reset`, `rebase` and `merge` before they move a branch[^3] |
| `MERGE_HEAD`, `FETCH_HEAD` | written by `merge` and `fetch`; usable in `log`/`diff` (pseudorefs)[^1] |
| `refs/stash`, `refs/bisect/*` | created by `git stash` and `git bisect`[^1] |

### 5. Naming any commit: revision syntax
| Syntax | Means | Real (job board) |
|---|---|---|
| `HEAD~1` = `HEAD^` | first parent | `9ebe66a` |
| `HEAD~2` | first parent's first parent | `05dea22` |
| `HEAD^2` | the *second* parent (merges only) | see [[Git Branching and Merging]] |
| `v0.1.0^{commit}` | peel a tag down to its commit | `9ebe66a` (the tag itself is `0bfd9fb`) |
| `HEAD^{tree}` | the commit's root tree | `625af3a` |
| `HEAD@{2}` | where `HEAD` was two moves ago (reflog) | see [[Git Undoing Things]] |
| `main:packages/validators/job.ts` | a file as of a commit | used with `git show` |
| `@{u}` | the current branch's upstream | see [[Git Remotes]] |
| `:/scaffold` | youngest commit whose message matches | `05dea22` |

"'{caret}<n>' means the <n>th parent" and "'<rev>{tilde}3' is equivalent to '<rev>{caret}{caret}{caret}'".[^4]

## Ref storage: `files` vs `reftable`

`files` stores one file per ref plus a `packed-refs` file. **reftable** stores refs in binary tables, opt-in today and the planned Git 3.0 default.[^5]

| Problem with `files` | reftable |
|---|---|
| `Feature` and `feature` clash on macOS/Windows (case-insensitive disks) | names aren't file paths, so no clash[^5] |
| deleting a ref rewrites all of `packed-refs` | tombstones instead[^5] |
| multi-ref updates aren't atomic | atomic[^5] |

Real output from `git init --ref-format=reftable`:
```sh
$ ls .git/reftable
0x000000000001-0x000000000002-3136bc2c.ref  tables.list
$ cat .git/HEAD
ref: refs/heads/.invalid       # a stub so old tools see "a repo"; the real HEAD is in the table
$ git symbolic-ref HEAD
refs/heads/main
$ git repo info references.format
references.format=reftable
```
> [!warning] Don't read ref files directly in scripts
> Under reftable `.git/refs/heads/main` doesn't exist. Use `git rev-parse`, `git show-ref` or `git refs list` (a newer front end to `for-each-ref`, 2.52).[^6] Convert an existing repo with `git refs migrate --ref-format=reftable`.

## Check yourself

> [!question]- You commit twice in detached HEAD, then `git switch main`. Where are the commits?
> Still in the object database, but no branch points at them. `git reflog` shows them; `git branch rescue <id>` keeps them.

> [!question]- Why does `git rev-parse v0.1.0` differ from `git rev-parse v0.1.0^{commit}`?
> `v0.1.0` is annotated, so its ref points at a tag object. `^{commit}` peels through it to the commit.

> [!question]- What is a branch, in one sentence?
> A ref under `refs/heads/` holding a commit ID, which moves forward when you commit while `HEAD` points at it.

> [!ai] Verified (2026-11-30, git 2.56.1)
> All outputs are real from scratch repos: `.git/HEAD` before and after `switch --detach`, the `checkout` advice text, every revision in the table via `git rev-parse --short`, `git describe`, `--follow-tags` pushing only the annotated tag to a local bare remote (plain `git push` printed "Everything up-to-date"), and the reftable directory, stub HEAD and `git repo info` output.

## Related

[[Git Object Model]] · [[Git Branching and Merging]] · [[Git Remotes]] · [[Git Undoing Things]]

[^1]: [[src 2026-11-30 git docs]]: gitdatamodel(7), References
[^2]: [[src 2026-11-30 git docs]]: git-push(1), `--follow-tags`
[^3]: [[src 2026-11-30 git docs]]: git-reset(1) and git-rebase(1) on `ORIG_HEAD`
[^4]: [[src 2026-11-30 git docs]]: gitrevisions(7), Specifying revisions
[^5]: [[src 2026-11-30 git docs]]: BreakingChanges, Git 3.0 (reftable)
[^6]: [[src 2026-11-30 git docs]]: release notes 2.52.0

> [!lesson-nav] Git · 3 of 13
> [[Git Object Model|← Previous]] · [[_Git|Topic map]] · [[Git Three Areas|Next → Three Areas]]
