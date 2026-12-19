---
type: concept
status: draft
sources: ["[[src 2026-12-16 typescript projects and releases]]", "[[src 2026-11-29 typescript docs]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-01-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [typescript, enriched, concept]
---

# TypeScript What Is New

> [!abstract] Checked 2026-12-16
> Keep the Job Board lessons on stable **7.0.2**. The November baseline was also 7.0.2. The preview moved from 7.1 beta to **7.1.1-rc**, announced December 4. Run the comparison below before changing the shared configuration.[^1]

## Which compiler accepts the target?

Save one file as `preview.ts`. Run the two checks separately in the same empty folder. They examine identical source code, so a difference before type checking is evidence about compiler options.[^1]

```ts
// No dependency on a new runtime API.
export const status = "open";
```

```sh
# Stable
npx --yes --package typescript@7.0.2 tsc --target es2026 --noEmit preview.ts
# Release candidate
npx --yes --package typescript@7.1.1-rc tsc --target es2026 --noEmit preview.ts
```

> [!ai] Verified on 2026-12-16
> Using the installed binaries, stable returned TS6046 and listed targets through ES2025 plus ESNext. The RC accepted ES2026 and exited successfully. Both commands use noEmit, so this exercise checks compiler support only.

#level/mid The RC adds ES2026 as a named target and library. Declarations include Math.sumPrecise, Iterator.concat and Array.fromAsync. A declaration tells the checker what exists. Verify runtime support independently using [[JavaScript What Is New]]. Keep [[TypeScript tsconfig and Strict Options#Model absent keys and missing lookups|strictness changes]] separate from the target change.[^1]

## What to retest in 7.1

| Change | Job Board check |
|---|---|
| Stronger checks involving distributive parameters | Recheck the mixed and empty cases in [[TypeScript Mapped and Conditional Types#Choose distribution deliberately]] and keep negative cases in [[TypeScript Type Tests]]. |
| Ambient modules can constrain import attributes | For an asset loader, test a missing attribute and a valid import with [[TypeScript Declaration Files]]. Verify the loader accepts the same syntax. |
| Source phase imports | A proposed default-only source import represents a parsed module before evaluation. Confirm host support before shipping it. See [[TypeScript Modules]]. |
| Dynamic import extension rewriting | Compare emitted dynamic specifiers with and without the new `--disableDynamicImportExtensionRewriting` option if the project rewrites relative extensions. Run the artifact in its destination host. |
| Compiler API and content mappers | Evaluate tooling in an isolated branch. A tool that analyzes generated TypeScript needs a way to map diagnostics back to the original source. |

These are preview migration checks based on the RC announcement. The target test above is the one exercised against both versions.[^1]

## Snapshot ownership

#level/senior A snapshot represents the projects and programs at a point in time. A tool can retain the previous snapshot, derive an updated one after editing a job model and compare diagnostics. Keep each checker, program and related objects within their own snapshot. Dispose of snapshots when finished. Browser and WASI execution via the experimental WebAssembly package is a separate compatibility decision.[^1]

## History

- 2026-07-08 · The 7.0 announcement introduced the native compiler and experimental parallelism controls. See [[TypeScript Project References#Build a dependency before its consumer]].[^1]
- 2026-11-29 · [[src 2026-11-29 typescript docs]] recorded 7.0.2 stable alongside the October 20 beta.
- 2026-12-16 · 7.0.2 → 7.0.2 stable. Preview baseline changed to 7.1.1-rc. The new lessons on tuples, overloads, decorators and declarations teach pre-existing concepts.

## Next check

Compare [npm release tags](https://registry.npmjs.org/typescript/dist-tags) and [Microsoft announcements](https://devblogs.microsoft.com/typescript/) with this checkpoint. Review any intervening migration notes, rerun the target comparison and the package consumer, and record changes here before revising [[_TypeScript Interview|interview answers]].

[^1]: [[src 2026-12-16 typescript projects and releases#Compiler releases]] and [[src 2026-12-16 typescript projects and releases#Preview compatibility]].

> [!lesson-nav] TypeScript · 30 of 30
> [[TypeScript Capstone - Job Board Domain and API Client|← Previous]] · [[_TypeScript|Topic map]] · [[_TypeScript Interview|Next → TypeScript Interview]]
