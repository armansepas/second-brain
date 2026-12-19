---
type: concept
status: draft
sources: ["[[src 2026-12-16 typescript projects and releases]]", "[[src 2026-12-16 typescript language and compiler]]", "[[src 2026-11-29 typescript docs]]"]
created: 2026-11-29
updated: 2026-12-16
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [tsconfig.json, strict mode, noUncheckedIndexedAccess, exactOptionalPropertyTypes, TypeScript 6 defaults]
tags: [enriched, typescript, language, config]
---

# TypeScript tsconfig and Strict Options

> [!abstract] In one breath
> `tsconfig.json` tells `tsc` which files to check and how strictly. `"strict": true` turns on a family of nine checks and is **the default since TypeScript 6.0**. Add `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` on top for a job board that can't read `undefined` by accident.

## The story

The job board has three TypeScript projects: `apps/web`, `apps/api` and `packages/validators` (see [[_Job Board|Job Board]]).
If each has its own hand-tuned settings, a bug caught in `web` (reading `job.tags[0]` on a job with no tags) slips through in `api`.
So the strictness lives once in `packages/config/tsconfig.base.json`, and each app only adds what its environment needs.

## The picture

```mermaid
flowchart TD
  BASE["packages/config/tsconfig.base.json<br/>strict + extra checks"] -->|"extends"| WEB["apps/web/tsconfig.json<br/>+ bundler, dom, jsx"]
  BASE -->|"extends"| API["apps/api/tsconfig.json<br/>+ nodenext, types: node"]
  BASE -->|"extends"| VAL["packages/validators/tsconfig.json<br/>+ declaration output"]
```
*One base for strictness, one small file per environment. A tsconfig "can only represent a single environment".*[^1]

## How it works

### 1. The `strict` family
"Turning this on is equivalent to enabling all of the *strict mode family* options."[^2] You can still switch single ones off.

| Flag | Catches | Real error (tsc 7.0.2) |
|---|---|---|
| `noImplicitAny` | parameters with no type and nothing to infer from | `TS7006: Parameter 'a' implicitly has an 'any' type.` |
| `strictNullChecks` | using a value that may be `null`/`undefined` | `TS2322: Type 'null' is not assignable to type 'string'.` |
| `useUnknownInCatchVariables` | treating a caught error as anything | `TS18046: 'e' is of type 'unknown'.` |
| `strictFunctionTypes` | passing a function whose parameter types don't fit | |
| `strictBindCallApply` | wrong arguments to `bind`/`call`/`apply` | |
| `strictPropertyInitialization` | class fields declared but never set in the constructor | |
| `noImplicitThis` | `this` typed as `any` | |
| `strictBuiltinIteratorReturn` | built-in iterators' return type is `undefined`, not `any` | |
| `alwaysStrict` | emits `"use strict"` (always on in 7.0, can't be set to false) | |
[^2][^3]

> [!warning] `strict` grows over time
> "Future versions of TypeScript may introduce additional stricter checking under this flag, so upgrades of TypeScript might result in new type errors in your program."[^2]

### 2. Two checks beyond `strict`
Neither is part of `strict`, but `tsc --init` (7.0.2) turns both on.

**`noUncheckedIndexedAccess`**: indexing an array or a record may give `undefined`, so the type says so.[^4]
```ts
function firstTag(job: Job): string {
  return job.tags[0]
  // TS2322: Type 'string | undefined' is not assignable to type 'string'.
}
// fix: handle the empty case
const tag = job.tags[0]
if (tag === undefined) return "untagged"
return tag
```

**`exactOptionalPropertyTypes`**: `website?: string` means "may be missing", not "may be `undefined`".[^5]
```ts
const acme: Company = { id: "c1", name: "Acme", slug: "acme", website: undefined }
// TS2375: Type '…' is not assignable to type 'Company' with 'exactOptionalPropertyTypes: true'.
```
It requires `strictNullChecks` (TS5052 otherwise).

Other useful style checks: `noImplicitReturns` (*TS7030: Not all code paths return a value*), `noFallthroughCasesInSwitch`, `noImplicitOverride`.[^6]

### 3. TypeScript 6.0/7.0 defaults (as of 2026-11)
With an empty `tsconfig.json`, tsc 7.0.2 already reports TS7006, TS2322 and TS18046: strict is on.[^7]

| Option | Default since 6.0 | Why, per the release notes |
|---|---|---|
| `strict` | `true` | "most new projects want `strict` mode enabled" (old default: `false`) |
| `module` | `esnext` | "ESM is now the dominant module format" |
| `target` | newest stable ES version (`es2025` in 6.0, a floating target) | runtimes are evergreen; `es5` is gone |
| `types` | `[]`: no `@types/*` loaded unless listed | loading every `node_modules/@types` package was slow; builds got 20–50% faster |
| `rootDir` | the tsconfig's folder (`./`) | it used to be inferred from the input files |
| `noUncheckedSideEffectImports` | `true` | catches typos in `import "./styles.css"`-style imports |
| `libReplacement` | `false` | performance |
[^7][^8]

The two that break most upgrades: add `"types": ["node"]` (or whatever globals you use), and `"rootDir": "./src"`.[^8]

> [!tip] Pin `target` in a shared base
> A floating default changes when you upgrade TypeScript. Setting `"target": "es2025"` explicitly keeps output stable until you choose to move.

### 4. What `tsc --init` writes (7.0.2)
> [!example]- The real generated `tsconfig.json`, comments trimmed
> ```jsonc
> {
>   "compilerOptions": {
>     "module": "nodenext",
>     "target": "esnext",
>     "types": [],
>     "sourceMap": true,
>     "declaration": true,
>     "declarationMap": true,
>     "noUncheckedIndexedAccess": true,
>     "exactOptionalPropertyTypes": true,
>     "strict": true,
>     "jsx": "react-jsx",
>     "verbatimModuleSyntax": true,
>     "isolatedModules": true,
>     "noUncheckedSideEffectImports": true,
>     "moduleDetection": "force",
>     "skipLibCheck": true
>   }
> }
> ```
> It also leaves commented-out hints: `rootDir`, `outDir`, `"types": ["node"]`, `noUnusedLocals`, `noImplicitReturns` and others.

### 5. In the job board: one base, small app configs

> [!example]- `packages/config/tsconfig.base.json`: strictness shared by every project
> ```jsonc
> {
>   "compilerOptions": {
>     "target": "es2025",                  // pinned, see the tip above
>     "strict": true,                      // explicit, even though it's the default now
>     "noUncheckedIndexedAccess": true,    // tags[0] may be undefined
>     "exactOptionalPropertyTypes": true,  // website?: missing ≠ undefined
>     "noImplicitReturns": true,
>     "noFallthroughCasesInSwitch": true,
>     "noImplicitOverride": true,
>     "verbatimModuleSyntax": true,        // see TypeScript Modules
>     "isolatedModules": true,             // each file compiles alone (bundlers, Node)
>     "moduleDetection": "force",          // every file is a module
>     "skipLibCheck": true                 // don't type-check node_modules .d.ts files
>   }
> }
> ```

> [!example]- `apps/web/tsconfig.json`: the bundler app
> ```jsonc
> {
>   "extends": "../../packages/config/tsconfig.base.json",
>   "compilerOptions": {
>     "module": "esnext",
>     "moduleResolution": "bundler",       // Next.js resolves imports
>     "lib": ["es2025", "dom"],            // dom includes dom.iterable since 6.0
>     "jsx": "react-jsx",
>     "noEmit": true,                      // tsc only checks; Next.js builds
>     "allowImportingTsExtensions": true
>   },
>   "include": ["src"]
> }
> ```
> The `apps/api` config is in [[TypeScript Modules]].

## Gotchas

> [!warning] Switching `strict` on late is expensive
> Every implicit `any` and unchecked `null` becomes an error at once. Start strict, or turn flags on one by one (`noImplicitAny` first, then `strictNullChecks`).

> [!warning] `skipLibCheck` hides errors in your own `.d.ts` files too
> It skips all declaration files, not only `node_modules`. Fine for apps, but worth knowing when you publish types.

> [!ai] Added context, not from a source
> The two gotchas above and the "pin `target`" tip are common practice, not quotes from the docs. The real Next.js tsconfig may differ: check the project configuration directly.

## Model absent keys and missing lookups

A patch may omit a title, while a dictionary lookup can miss an id. These are different sources of missing data.[^dec16]

exactOptionalPropertyTypes separates omitted fields from explicit undefined on writes. Reading the optional property can still produce undefined. noUncheckedIndexedAccess adds the possibility of a miss for undeclared indexed keys.[^dec16]

**Try it** · Create the files below at the indicated paths in one empty scratch folder. Predict the result before running it.

**`main.ts`**

```ts
type Patch = { title?: string | null };
const titles: Record<string,string> = { j1:"QA" };
function edit(id: string, patch: Patch) {
  // Absence preserves the old value. Null clears it.
  return "title" in patch ? patch.title : titles[id];
}
console.log(edit("j1",{}), edit("j1",{title:null}), edit("gone",{}));
```

> [!example]- tsconfig.json
> ```json
> {
>   "compilerOptions": {
>     "target": "es2022",
>     "module": "nodenext",
>     "strict": true,
>     "outDir": "dist",
>     "rootDir": ".",
>     "noUncheckedIndexedAccess": true,
>     "exactOptionalPropertyTypes": true
>   },
>   "include": [
>     "*.ts",
>     "*.tsx",
>     "*.js"
>   ]
> }
> ```

Run `tsc -p . && node dist/main.js` from the scratch folder.

**Result** · The three results are QA, null and undefined. Passing title explicitly as undefined is a type error here. The compiler settings encode the distinction before serialization.[^dec16]

#level/senior Enable both explicitly alongside strict. For patches, specify whether null means clear and absence means preserve. A truthiness check can discard the empty string. Narrow the result of a lookup once and carry that local value through the branch.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `QA null undefined`.
> Explicitly setting title to undefined produced TS2379.

Continue with [[TypeScript Project References]].

## Check yourself

> [!question]- Name three checks that `strict` turns on.
> Any three of: `noImplicitAny`, `strictNullChecks`, `strictFunctionTypes`, `strictBindCallApply`, `strictPropertyInitialization`, `noImplicitThis`, `useUnknownInCatchVariables`, `strictBuiltinIteratorReturn`, `alwaysStrict`.

> [!question]- What does `noUncheckedIndexedAccess` change about `job.tags[0]`?
> Its type becomes `string | undefined`, so you must handle the empty array.

> [!question]- You upgrade to TypeScript 7 and suddenly `process` is unknown. Why?
> `types` now defaults to `[]`, so `@types/node` isn't loaded. Add `"types": ["node"]`.

> [!ai] Verified (2026-11-29, typescript 7.0.2)
> Every error code in this note (TS7006, TS2322, TS18046, TS2375, TS5052, TS7030) was produced by tsc 7.0.2. The empty-config strict-by-default check, the `tsc --init` output, and the base + `apps/web` configs (with `extends`) were all run for real. `strict: false` still works in 7.0.2.

## Related

[[TypeScript Modules]] · [[TypeScript Overview]] · [[TypeScript Unions and Narrowing]] · Turborepo · [[_Code Quality|Code Quality]]

[^1]: [[src 2026-11-29 typescript docs]]: modules guide Choosing Compiler Options
[^2]: [[src 2026-11-29 typescript docs]]: TSConfig `strict`; the strict family list in `tsconfigRules.ts`
[^3]: [[src 2026-11-29 typescript docs]]: TSConfig pages for each strict flag; Announcing TypeScript 7.0 (`alwaysStrict`)
[^4]: [[src 2026-11-29 typescript docs]]: TSConfig `noUncheckedIndexedAccess`
[^5]: [[src 2026-11-29 typescript docs]]: TSConfig `exactOptionalPropertyTypes`
[^6]: [[src 2026-11-29 typescript docs]]: TSConfig `noImplicitReturns`, `noFallthroughCasesInSwitch`, `noImplicitOverride`
[^7]: [[src 2026-11-29 typescript docs]]: Announcing TypeScript 7.0 (Updates Since 5.x, and New Behaviors from 6.0)
[^8]: [[src 2026-11-29 typescript docs]]: release notes 6.0 (Simple Default Changes; `rootDir` now defaults to `.`; `types` now defaults to `[]`)

[^dec16]: [[src 2026-12-16 typescript projects and releases]] · [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 22 of 30
> [[TypeScript Modules|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Declaration Files|Next → Declaration Files]]
