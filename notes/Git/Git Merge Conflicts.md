---
type: howto
status: draft
sources: ["[[src 2026-11-30 git docs]]"]
created: 2026-11-30
updated: 2026-11-30
verified:
review_after: 2027-05-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [merge conflict, conflict markers, ours and theirs, zdiff3, diff3, git add --resolved, AUTO_MERGE, git merge --abort]
tags: [git, version-control]
---

# Git Merge Conflicts

> [!abstract] In one breath
> A conflict happens when both sides changed **the same lines** since the merge base. Git stages everything that merged cleanly, writes markers into the conflicted files and keeps all three versions in the index (stages 1, 2, 3). You either resolve (edit, `git add`, `--continue`) or back out (`--abort`).

## The story

On `main`, Sam added `currency` to the job schema. On `feat/salary-range` you replaced `salary` with `salaryMin` and `salaryMax`. Both edited the same lines of `packages/validators/job.ts`.
`git merge feat/salary-range` stops with "CONFLICT (content)". Here's how to read it and get out safely.

## The picture

```mermaid
flowchart TD
  M["git merge / rebase / cherry-pick / revert / pull"] --> Q{"Same lines changed<br/>on both sides?"}
  Q -- "no" --> OK["merged and staged"]
  Q -- "yes" --> C["file gets markers<br/>index keeps stages 1, 2, 3"]
  C --> D{"What now?"}
  D -- "resolve" --> E["edit file → git add (or git add --resolved)<br/>→ git merge --continue"]
  D -- "back out" --> A["git merge --abort<br/>(branch back to how it was)"]
  D -- "rebase only" --> S["git rebase --skip<br/>(drop this commit)"]
```
*Every merging command uses the same machinery, so the way out is always the same.*[^1]

## How it works

### 1. What a conflict is
"if both sides edited overlapping lines of the same file … Git will not try to guess how to combine those changes. This is called a "merge conflict"."[^1]

**In the job board** (real output):
```sh
$ git merge feat/salary-range
Auto-merging packages/validators/job.ts
CONFLICT (content): Merge conflict in packages/validators/job.ts
Automatic merge failed; fix conflicts and then commit the result.
$ git status
You have unmerged paths.
  (fix conflicts and run "git commit")
  (use "git merge --abort" to abort the merge)
Unmerged paths:
  (use "git add <file>..." to mark resolution)
	both modified:   packages/validators/job.ts
```
`git status` always names the right `--continue` / `--abort` for whatever is in progress.[^1]

### 2. Read the markers: ours, then theirs
```ts
// packages/validators/job.ts during the conflict
export const Job = {
  title: "string",
<<<<<<< HEAD
  salary: "number",        // "ours": the branch you're on (main)
  currency: "string",
=======
  salaryMin: "number",     // "theirs": the branch being merged
  salaryMax: "number",
>>>>>>> feat/salary-range
}
```
""ours" is the current `HEAD` commit, and "theirs" is the other side being merged."[^1]

> [!warning] During a rebase, ours and theirs flip
> Rebase replays *your* commits onto the other branch, so `HEAD` ("ours") is the branch you're rebasing **onto** and "theirs" is your own commit. It "can seem "upside down"".[^1] Real: rebasing `feat/salary-range` onto `main` put main's `salary`/`currency` under `<<<<<<< HEAD` and your commit under `>>>>>>> d078139 (feat(validators): split salary into a range)`.

### 3. See the base with `zdiff3`
The default style hides the original. `diff3` adds it after `|||||||`, and `zdiff3` does the same but trims lines both sides agree on.[^2]
```sh
git config --global merge.conflictStyle zdiff3      # once, for every repo
```
Same conflict, real output:
```ts
<<<<<<< HEAD
  salary: "number",
  currency: "string",
||||||| 05e81f9            // the merge base: there was only "salary"
  salary: "number",
=======
  salaryMin: "number",
  salaryMax: "number",
>>>>>>> feat/salary-range
```
Now the story is readable: main *added* `currency`, the branch *replaced* `salary`. So the resolution keeps both intents.

### 4. The three versions live in the index
```sh
$ git ls-files --stage packages/validators/job.ts
100644 7c67bf3… 1	packages/validators/job.ts    # stage 1: base
100644 71da961… 2	packages/validators/job.ts    # stage 2: ours (HEAD)
100644 7ec9ac6… 3	packages/validators/job.ts    # stage 3: theirs (MERGE_HEAD)
$ git show :1:packages/validators/job.ts         # print the base version
```
"`git show :1:filename` shows the common ancestor, `git show :2:filename` shows the `HEAD` version, and `git show :3:filename` shows the `MERGE_HEAD` version."[^3] Staging the file collapses these into stage 0.

### 5. Resolve and continue
Edit the file to what it *should* be:
```ts
export const Job = {
  title: "string",
  salaryMin: "number",   // the branch's split...
  salaryMax: "number",
  currency: "string",    // ...plus main's new field
}
```
Then check and stage (real output):
```sh
$ git diff AUTO_MERGE           # what YOU changed vs Git's attempt (markers removed, lines kept)
-<<<<<<< HEAD
-  salary: "number",
-  currency: "string",
-||||||| 05e81f9
-  salary: "number",
-=======
   salaryMin: "number",
   salaryMax: "number",
->>>>>>> feat/salary-range
+  currency: "string",
$ git diff --check              # prints leftover markers; silent = none
$ git add --resolved            # new in 2.56: stage only the conflicted paths, refuse if markers remain
$ git merge --continue          # same as "git commit" during a merge
[main 626849d] Merge branch 'feat/salary-range'
```
`git add --resolved` stages "unmerged paths … where no conflict markers remain", and "any path with leftover conflict markers causes the command to refuse to stage any files".[^4] Run too early, it said `fatal: the following paths still have conflict markers: packages/validators/job.ts`.
An unrelated untracked `NOTES.md` stayed unstaged, which is the point: `git add .` would have swept it into the merge commit.

### 6. Back out
`git merge --abort` returns the branch to its state before the merge.[^3] For rebase, use `git rebase --abort`, or `git rebase --skip` to drop just the commit that conflicts.[^1]

## Gotchas

> [!warning] Clean merge ≠ correct code
> If one side renames a function and the other adds a call to the old name, the merge is textually clean and still broken: a "semantic merge conflict".[^1] Run the tests after every merge.

> [!tip] Tools
> `git mergetool` opens a configured side-by-side tool. `git log --merge -p <file>` lists the commits on both sides that touched the file.[^3]

> [!tip] Coming next (Git 2.98, in development)
> `git status` will suggest `git merge --continue` instead of `git commit` when you're done.[^5] In 2.56.1 it still says `run "git commit"`.

## Check yourself

> [!question]- During `git rebase main`, the conflict shows `<<<<<<< HEAD`. Whose code is in the top half?
> `main`'s (plus your already-replayed commits). In a rebase, "ours" is the branch you're rebasing onto.

> [!question]- How do you see the file as it was at the merge base?
> `git show :1:<path>`, or set `merge.conflictStyle=zdiff3` to see it inside the markers.

> [!question]- Why prefer `git add --resolved` over `git add .` after a conflict?
> It stages only the conflicted paths, and refuses if any still have markers, so you can't commit a half-resolved file or sweep in unrelated changes.

> [!ai] Verified (2026-11-30, git 2.56.1)
> The whole session was scripted in a scratch repo: the CONFLICT and `git status` text, both marker styles, `ls-files --stage` stages 1–3, `show :1:`, `diff AUTO_MERGE`, `diff --check`, `add --resolved` refusing then succeeding (leaving the untracked file alone), and `merge --continue` are real output. The ours/theirs flip was reproduced with `git rebase main` (markers shown above). `gitmergeconflicts(7)` comes from the master docs (2.98 in development), which isn't in 2.56.1; its advice matches the 2.56.1 git-merge(1) page.

## Related

[[Git Branching and Merging]] · [[Git Rebase]] · [[Git Three Areas]] (the index)

[^1]: [[src 2026-11-30 git docs]]: gitmergeconflicts(7) (master docs)
[^2]: [[src 2026-11-30 git docs]]: config `merge.conflictStyle`
[^3]: [[src 2026-11-30 git docs]]: git-merge(1), How to resolve conflicts
[^4]: [[src 2026-11-30 git docs]]: git-add(1), `--resolved`
[^5]: [[src 2026-11-30 git docs]]: release notes 2.98.0 (in development)

> [!lesson-nav] Git · 7 of 13
> [[Git Branching and Merging|← Previous]] · [[_Git|Topic map]] · [[Git Rebase|Next → Rebase]]
