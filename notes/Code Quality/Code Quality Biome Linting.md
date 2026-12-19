---
type: concept
status: draft
sources: ["[[src 2026-11-29 code-quality docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [Biome rules, Biome severity, biome-ignore, Biome domains, safe vs unsafe fixes]
tags: [code-quality, tooling, biome, linting]
---

# Code Quality Biome Linting

> [!abstract] In one breath
> Biome rules live in **groups** (`suspicious`, `correctness`, `style`…), start from a **preset** (`recommended` by default), and each one has a **severity** that decides whether the CLI fails. Fixes are **safe** (applied by `--write`) or **unsafe** (need `--unsafe`), and `biome-ignore` comments silence one spot, with a reason.

## The story

The job board's root config turned on two rules: `noConsole` (the leaked applicant emails) and `noFloatingPromises` (the lost employer notification).
Now the team has questions. Why is one shown as `×` and the other as `!`? Why didn't `--write` fix the `==`? How do you allow the one `console.info` in `apps/api/src/server.ts`?

## The picture

```mermaid
flowchart TD
  D["diagnostic"] --> S{"severity"}
  S -- "error ×" --> F["CLI exits 1<br/>(blocks hook / CI)"]
  S -- "warn !" --> W{"--error-on-warnings?"}
  W -- yes --> F
  W -- no --> OK["exit 0"]
  S -- "info i" --> OK
  D --> X{"fix kind"}
  X -- safe --> A["applied by --write<br/>and fix-on-save"]
  X -- unsafe --> U["only with --write --unsafe<br/>or one click in the editor"]
```
*Severity controls the exit code; fix kind controls what `--write` may change.*[^1]

## How it works

### 1. Rules, groups, presets
Rule names say what they do: `use*` rules enforce something and `no*` rules deny something.[^1] Each belongs to a group:

| Group | Catches |
|---|---|
| `correctness` | code that is "guaranteed to be incorrect or useless" |
| `suspicious` | code "likely to be incorrect or useless" (`noConsole`, `noDoubleEquals`) |
| `style` | consistency; warnings by default |
| `complexity`, `performance`, `security`, `a11y` | what the names say |
| `nursery` | new rules, opt-in only, "not subject to semantic version" |
[^1]

The baseline is `linter.rules.preset`: `"recommended"` (default), `"all"` or `"none"`. Group and rule settings override it.[^2]

> [!warning] `recommended: true` is deprecated (as of 2.6.9)
> `linter.rules.recommended` "is deprecated and will be removed in the next major version. Use `linter.rules.preset` instead, or run `biome migrate`". Older blog posts and configs still show `"recommended": true`.[^2]

### 2. Turn a rule on, off, or up

**Pattern:** a rule value is a level string, or an object with `level`, `options` and `fix`.
```jsonc
"rules": {
  "suspicious": { "noConsole": "error" },                     // level only
  "style": { "useNamingConvention": {                          // object form
    "level": "warn", "options": { "strictCase": false } } },
  "a11y": "off"                                                // a whole group
}
```
Levels: `"off"`, `"on"` (the rule's default severity), `"info"`, `"warn"`, `"error"`.[^2]

| Severity | Exit code | Use it for |
|---|---|---|
| `error` | always fails | rules that must block a commit and a merge |
| `warn` | fails only with `--error-on-warnings` | "fine while you work, not fine to merge" |
| `info` | never fails, even with `--error-on-warnings` | hints |
[^1]

**In the job board:** `noConsole` is `error` at the root and `warn` in `apps/web` ([[Code Quality Biome Setup]]). The CI job runs with `--error-on-warnings`, so a stray `console.log` in the web app doesn't block a local commit but does block the merge ([[Code Quality CI]]).

### 3. Domains: rules switched on by your dependencies
A **domain** groups rules by technology. The 2.6.9 list includes `react`, `next`, `tailwind`, `tanstackQuery`, `drizzle`, `turborepo`, `test`, `project` and `types`, which covers most of the job board's stack. Biome enables a domain's recommended rules "when it detects certain dependencies in the nearest `package.json`", e.g. `mocha` turns on `test`.[^1]
```json
{ "linter": { "domains": { "test": "recommended", "types": "none" } } }
```
The `project` and `types` domains start the **Scanner**, which indexes the whole project (and `.d.ts` files in `node_modules`) to build a module graph and infer types. The docs measured ~2k files going from ~800 ms to ~2 s.[^1]

**In the job board:** `noFloatingPromises` is a `types`-domain rule, so enabling it turns on the Scanner. That's the price of catching the lost notification:
```text
apps/api/src/applications.ts:11:5 lint/nursery/noFloatingPromises  FIXABLE
  × A "floating" Promise was found, meaning it is not properly handled and could lead to ignored errors or unexpected behavior.
  i Unsafe fix: Add await operator.
```

### 4. Safe vs unsafe fixes
"Safe fixes are guaranteed to not change the semantic of your code." "Unsafe fixes may change the semantic of your program."[^1]

**In the job board:** the first draft of `submitApplication`, after `biome check --write --unsafe` (a real run):
```diff
-import { z } from "zod";                       // unused import removed
 import { notifyEmployer, saveApplication } from "./db";
 …
-  const unused = 42;
-  console.log("submitting", input);
-  if (input.status == "submitted") {
+  const _unused = 42;                         // renamed, NOT deleted: the dead code stays
+  if (input.status === "submitted") {          // == → === can change behaviour
     await saveApplication(input);
     notifyEmployer(input.jobId);               // still floating: see the warning below
```
Each unsafe fix was plausible, and each needed a human look. `_unused` hides the dead code instead of removing it. That's why `--unsafe` never runs in hooks.

You can re-label a rule's fix with `"fix": "none" | "safe" | "unsafe"`, for example to let `useConst` apply on save.[^1]

### 5. Suppress one spot, with a reason
**Pattern**
```ts
// biome-ignore lint/<group>/<rule>: <why this is fine here>
```
Variants: `biome-ignore` (next line), `biome-ignore-all` (top of file), `biome-ignore-start` / `biome-ignore-end` (a range).[^3]

**In the job board** (`apps/api/src/server.ts`):
```ts
// biome-ignore lint/suspicious/noConsole: the startup banner is the one log we want
console.info("api listening on :3001");
```
The `: reason` part is required: without it, Biome reports `suppressions/parse` ("Unexpected token, expected one of ':', '(' or whitespace"). The reason is also what a reviewer reads.

> [!tip] Adopting rules on an old codebase
> `biome lint --suppress --reason "suppressed due to migration"` writes a suppression comment at every current violation, so the linter goes green today and you remove them over time.[^1]

### 6. Try a rule without editing config
```bash
pnpm exec biome lint --only=suspicious/noConsole      # run just this rule (or group)
pnpm exec biome lint --skip=style                     # everything except a group
pnpm exec biome explain noFloatingPromises            # docs, group, default severity, domain
```
[^1]

## Gotchas

> [!warning] Nursery rules need explicit opt-in
> Nursery rules "require explicit opt-in via configuration on stable versions because they may still have bugs or performance problems", even if marked recommended. `noFloatingPromises` is nursery in 2.6.9, with default severity `info`, so set `"error"` yourself.[^1][^4]

> [!warning] The `types`-domain rule went quiet during `--write`
> In my runs (2.6.9), `biome check --write` fixed the file and its summary did **not** list `noFloatingPromises`; a plain `biome check` right after reported it again. Always finish with a read-only `biome check` (CI does this for you).

> [!warning] `warn` doesn't fail the hook
> A `warn` exits 0, so the pre-commit hook lets it through. If warnings must never merge, run CI with `--error-on-warnings`.[^1]

## Check yourself

> [!question]- You set `"noShoutyConstants": "on"`. What severity do you get?
> The rule's own default severity (for that rule, info). `"on"` means "enable with the default".

> [!question]- Why does enabling `noFloatingPromises` slow Biome down?
> It's in the `types` domain, which starts the Scanner to build a module graph and infer types across the project.

> [!ai] Verified (2026-11-29, Biome 2.6.9)
> Real diagnostics from a scratch job-board repo: `noConsole` (`×` at the root, `!` in `apps/web`), `noDoubleEquals`, `noUnusedImports`, `noUnusedVariables`, `nursery/noFloatingPromises`. The `--write --unsafe` diff is real. `biome ci` exited 0 with one warning and exited 1 with `--error-on-warnings`. The `biome-ignore` comment silenced `noConsole` in `server.ts`; the same comment without `: reason` gave the `suppressions/parse` error quoted above. The "quiet during `--write`" behaviour reproduced twice.

## Related

[[Code Quality Biome Setup]] · [[Code Quality Oxlint]] · [[Code Quality CI]] · [[_TypeScript|TypeScript]]

[^1]: [[src 2026-11-29 code-quality docs]]: Biome linter (Rules, Configure the linter, Domains, Groups, FAQ)
[^2]: [[src 2026-11-29 code-quality docs]]: Biome reference/configuration (`linter.rules.preset`, `[group].[rule]`)
[^3]: [[src 2026-11-29 code-quality docs]]: Biome analyzer/suppressions
[^4]: [[src 2026-11-29 code-quality docs]]: Biome rule page `noFloatingPromises`

> [!lesson-nav] Code Quality · 4 of 10
> [[Code Quality Biome Setup|← Previous]] · [[_Code Quality|Topic map]] · [[Code Quality Oxlint|Next → Oxlint]]
