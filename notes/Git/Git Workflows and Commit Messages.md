---
type: concept
status: draft
sources: ["[[src 2026-11-30 git docs]]"]
created: 2026-11-30
updated: 2026-11-30
verified:
review_after: 2027-05-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [trunk-based development, GitHub flow, branching strategy, commit message, short-lived branches, GitFlow]
tags: [git, version-control, workflow]
---

# Git Workflows and Commit Messages

> [!abstract] In one breath
> A **workflow** is a team agreement about which branches exist and how work reaches `main`. For a product like the job board, use **trunk-based development** in its **GitHub flow** shape: one `main`, short-lived branches (a day or two), a pull request each, merge, delete. Commits should be small and logical, with a short title and a body that explains *why*.

## The story

The job board team is three people. Last month a "dev" branch drifted for three weeks, and merging it into `main` took a whole day of conflicts.
You want one rule that keeps `main` always releasable, and a commit history that `git bisect` and `git blame` can actually use.

## The picture

```mermaid
gitGraph
  commit id: "main"
  branch feat/salary-filter
  commit id: "validators"
  commit id: "api"
  checkout main
  merge feat/salary-filter id: "PR #12"
  branch fix/readme
  commit id: "readme"
  checkout main
  merge fix/readme id: "PR #13"
  commit id: "release" tag: "v1.0.0"
```
*Every change is a short branch off `main`, merged back by pull request within days. Releases are tags on `main`.*[^1][^2]

## How it works

### 1. Trunk-based development
"A source-control branching model, where developers collaborate on code in a single branch called 'trunk' … and resist any pressure to create other long-lived development branches".[^1] For Git, the trunk is `main`.[^1]
- With a PR workflow, branches must be short-lived: "the branch should only last a couple of days. Any longer than two days, and there is a risk of the branch becoming a long-lived feature branch".[^1]
- Unfinished features hide behind **feature flags**, or big changes go in step by step behind an abstraction (**branch by abstraction**), so `main` stays shippable.[^1]
- The site's position: "You should do Trunk-Based Development instead of GitFlow and other branching models that feature multiple long-running branches".[^1]

### 2. GitHub flow: trunk-based with pull requests
GitHub (*no topic yet*) describes its flow as "a lightweight, branch-based workflow."[^2] The steps, with the commands under them:

| Step[^2] | In the job board |
|---|---|
| Create a branch | `git switch -c feat/salary-filter` (short, descriptive name) |
| Make changes, commit and push | small commits; `git push -u origin feat/salary-filter` |
| Create a pull request | describe what and why; CI runs |
| Address review comments | more commits, or `rebase -i` + `--force-with-lease` ([[Git Rebase]]) |
| Merge your pull request | merge commit, squash or rebase, as the repo allows |
| Delete your branch | `git push origin --delete …`; locally `git fetch --prune` |

"Make a separate branch for each set of unrelated changes."[^2]

### 3. Long-lived integration branches (when you need them)
Git itself uses `maint`, `master`, `next` and `seen`, where topics "graduate" from experimental to stable.[^3] That suits a project that maintains several releases at once. A single deployed web app rarely needs it.

| Model | Long-lived branches | Fits |
|---|---|---|
| Trunk-based / GitHub flow | `main` only | continuously deployed apps like the job board |
| Trunk + release branches | `main` + `release/1.x` (the site's "Branch for release" pattern)[^1] | versioned software that still patches old releases |
| gitworkflows-style graduation | `maint`, `master`, `next`, `seen` | large projects with many parallel topics[^3] |

## Commits worth reading

### 1. Small and logical
"you should try to split your changes into small logical steps, and commit each of them. They should be consistent, working independently of any later commits, pass the test suite".[^3]
GitHub says the same: "Ideally, each commit contains an isolated, complete change", so you can revert one without the other.[^2] Small commits are also what makes [[Git Stash Worktrees and Bisect|bisect]] land on a useful answer.

### 2. The message shape Git expects
"begin the commit message with a single short (no more than 50 characters) line summarizing the change, followed by a blank line and then a more thorough description."[^4] The title is what `--oneline`, `shortlog` and email patches use.

Git's own contributor rules add:[^5]
- "The goal of your log message is to convey the _why_ behind your change".
- The body "explains the problem the change tries to solve" and "justifies the way the change solves the problem".
- "Describe your changes in imperative mood": "add salaryMin", not "added salaryMin".
- Prefix the title with an area (`area: …`); in the job board that area is the workspace.

**In the job board:**
```text
fix(api): keep jobs that pay exactly the minimum salary

The salary filter used "> min", so a job with salaryMin == 50000 was
dropped from a search for 50000+. Bisect pointed at 114eae3, a refactor
that changed ">=" to ">" by accident.

Use ">=" again and add a test for the boundary value.
```
The `type(scope): subject` format is **Conventional Commits**, enforced with commitlint in a Git hook: see [[Code Quality Commit Messages]] and [[Code Quality Git Hooks]].

> [!tip] Hide a commit's noise from blame
> List pure-formatting commits (like a Biome reformat) in a file, "one unabbreviated object name per line", and point `blame.ignoreRevsFile` at it, so `git blame` skips them.[^6]

## Check yourself

> [!question]- What makes a branch "long-lived" in trunk-based terms?
> Lasting more than a couple of days. Then it drifts from `main` and merges get painful.

> [!question]- What should a commit body explain that the diff can't?
> Why: the problem, why this solution, and alternatives you rejected.

> [!question]- How does `main` stay releasable when a feature takes two weeks?
> Merge small pieces behind a feature flag (or branch by abstraction), instead of one long branch.

> [!ai] Verified (2026-11-30)
> Nothing here is a command sequence to run except the ones already verified in [[Git Remotes]] and [[Git Rebase]]. The workflow claims come from trunkbaseddevelopment.com, GitHub's "GitHub flow" page and gitworkflows(7); the message rules from git-commit(1) and Git's SubmittingPatches. `blame.ignoreRevsFile` was checked against the 2.56.1 config docs.

## Related

[[Git Branching and Merging]] · [[Git Remotes]] · [[Git Rebase]] · [[_Code Quality|Code Quality]]

[^1]: [[src 2026-11-30 git docs]]: trunkbaseddevelopment.com, Introduction and Short-Lived Feature Branches
[^2]: [[src 2026-11-30 git docs]]: GitHub docs, GitHub flow
[^3]: [[src 2026-11-30 git docs]]: gitworkflows(7), Separate changes and Managing branches (Graduation)
[^4]: [[src 2026-11-30 git docs]]: git-commit(1), Discussion
[^5]: [[src 2026-11-30 git docs]]: Git SubmittingPatches, Describe your changes well
[^6]: [[src 2026-11-30 git docs]]: config `blame.ignoreRevsFile`

> [!lesson-nav] Git · 12 of 13
> [[Git Stash Worktrees and Bisect|← Previous]] · [[_Git|Topic map]] · [[Git SSH Authentication|Next → SSH Authentication]]
