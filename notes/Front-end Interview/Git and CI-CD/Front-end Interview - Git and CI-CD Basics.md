---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[Git Branching and Merging]]", "[[Git Rebase]]", "[[Git Remotes]]", "[[Git Workflows and Commit Messages]]"]
questions: 2
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [junior]
aliases: []
tags: [interview, front-end-interview, git-and-ci-cd]
---

# Front-end Interview - Git and CI-CD Basics

> [!abstract] What this covers
> Git basics every one of the five postings asks for ("mastery of Git and collaborative workflows" at Azki, "proficiency with Git and team development workflows" at Tapsell) ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q1 · easy · `git merge` vs `git rebase`?

> [!success]- Answer
> **Short answer:** `merge` joins two histories and adds a merge commit, so the history stays exactly as it happened. `rebase` replays your commits on top of another base, which gives a linear history but creates **new commits** with new hashes. Rebase your own local or feature branch freely. Don't rebase shared branches without agreement, and push with `--force-with-lease` after rebasing.
>
> **Why:**
>
> ```bash
> # update a feature branch with main
> git switch feature
> git fetch origin
> git rebase origin/main        # linear: your commits now sit after main's
> # conflicts? fix, then
> git add <files> && git rebase --continue
> git push --force-with-lease   # refuses if someone else pushed meanwhile
>
> # alternative: keep history as-is
> git merge origin/main
> ```
>
> Teams often combine the two: rebase locally to tidy up, then **squash-merge** PRs into main so there's one commit per PR. `git rebase -i` lets you reorder, squash and reword commits before review, but it's interactive, so not for scripted environments. `git pull --rebase` avoids pointless merge commits when updating.
>
> **Example: a real rebase with a conflict, start to finish**
>
> ```bash
> $ git switch feat/coupon && git fetch origin
> $ git rebase origin/main
> Auto-merging src/cart/CartDrawer.tsx
> CONFLICT (content): Merge conflict in src/cart/CartDrawer.tsx
> error: could not apply 9b7e4d2... feat(cart): add coupon field
> hint: Resolve all conflicts manually, mark them as resolved with
> hint: "git add/rm <conflicted_files>", then run "git rebase --continue".
>
> # fix the <<<<<<< ======= >>>>>>> markers in the editor, then
> $ git add src/cart/CartDrawer.tsx && git rebase --continue
> Successfully rebased and updated refs/heads/feat/coupon.
>
> $ git push
>  ! [rejected]        feat/coupon -> feat/coupon (non-fast-forward)
> $ git push --force-with-lease
>  + 1a2b3c4...5d6e7f8 feat/coupon -> feat/coupon (forced update)
>
> # if a teammate had pushed to the branch meanwhile:
>  ! [rejected]        feat/coupon -> feat/coupon (stale info)
> ```
>
> A normal push is rejected after a rebase because the commits have new hashes. `--force-with-lease` refuses (`stale info`) if the remote has commits you haven't seen, so you don't wipe out someone else's work.
>
> **Common wrong answer:** "Rebase is dangerous, never use it." It's safe on branches only you work on. The danger is rewriting history others have already pulled.
>
> **Follow-ups:** "`--force` vs `--force-with-lease`?" → The lease version fails if the remote moved since you last fetched, so you don't wipe out a teammate's push.
>
> **Learn it:** [[Git Branching and Merging]] · [[Git Rebase]] · [[Git Remotes]]

### Q2 · easy · Describe a branching workflow you've used.

> [!success]- Answer
> **Short answer:** Most product teams use **trunk-based development** with short-lived feature branches: a PR into `main`, required review and CI checks, squash-merge, and **feature flags** for unfinished work so `main` is always deployable. **GitFlow** (develop, release and hotfix branches) suits products with versioned releases, like mobile apps or SDKs. Say which one you used and *why it fit*.
>
> **Why:** The interviewer wants to hear about the trade-offs and your habits, not a diagram:
> - Short branches (merged within a day or two) mean fewer conflicts and faster feedback.
> - Conventional commit messages (`feat(cart): …`) enable automated changelogs.
> - Protected `main`: required checks (lint, typecheck, test, build) and at least one approval.
> - Preview deploys per PR for design and product review.
> - Hotfix path: branch from main (or the release tag), fix, deploy and cherry-pick if needed.
>
> ```text
> main ──●────●────●────●──  (always deployable, tagged releases)
>         \  /      \  /
>          f1        f2      (1–2 day feature branches, squash-merged)
> ```
>
> **Example: one week of trunk-based work, including a hotfix**
>
> ```bash
> $ git log --oneline -4 main
> a1c3f9e feat(checkout): coupon field behind flag (#412)
> 7d2e8b1 fix(cart): keep quantity when an item is re-added (#409)
> c40f6aa chore(deps): bump next to 15.3.2 (#407)
> e9b1d70 feat(search): recent searches (#401)        # one squashed commit per PR
>
> # Production (tag v2.4.0) has a price-rounding bug, main has unreleased work:
> $ git switch -c hotfix/price-rounding v2.4.0
> $ git commit -am "fix(price): round to whole rials"
> $ git tag v2.4.1 && git push origin hotfix/price-rounding v2.4.1  # tag triggers deploy
> $ git switch main && git cherry-pick hotfix/price-rounding        # keep main fixed too
>
> // The coupon UI is merged but switched off in production:
> {flags.isEnabled("checkout-coupon") && <CouponField />}
> ```
>
> Say it like this in the interview: "We merged to main daily, kept unfinished work behind flags, and hotfixed from the release tag so we didn't ship half-finished main."
>
> **Common wrong answer:** Describing GitFlow as "the standard" for a web app that deploys several times a day.
>
> **Follow-ups:** "How do you ship half-finished features?" → Behind a feature flag, merged dark.
>
> **Learn it:** [[Git Workflows and Commit Messages]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Git and CI-CD Intermediate]] · [[Front-end Interview - Git and CI-CD Senior]] · [[Front-end Interview - Git and CI-CD Expert]]

> [!lesson-nav] Front-end Interview · 45 of 63
> [[Front-end Interview - Security and Auth Expert|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Git and CI-CD Intermediate|Next → Git and CI-CD Intermediate]]
