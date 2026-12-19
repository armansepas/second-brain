---
type: concept
status: draft
sources: ["[[src 2026-12-16 typescript projects and releases]]", "[[src 2026-12-16 typescript language and compiler]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [typescript, enriched, concept]
---

# TypeScript Project References

> [!abstract] Job Board
> The API and web client share a job model. A project reference records a build dependency so the compiler can check one project against the declarations of another.[^dec16]

## Build a dependency before its consumer

Use composite on referenced projects. Include every implementation file and keep emitted declarations in a known output directory. A solution config with files set to an empty list can point to leaf projects without compiling everything twice.[^dec16]

```mermaid
flowchart LR
  A["Solution"] -->|references| B["App"] -->|references| C["Model"]
  C -->|emits| D["job.d.ts"] -->|consumed by| B
```
*The app points to the model but build order starts with the dependency.*[^dec16]

#level/mid **Try it** · Create the files below at the indicated paths in one empty scratch folder. Predict the result before running it.

**`tsconfig.json`**

```json
{"files":[],"references":[{"path":"./app"}]}
```

**`model/tsconfig.json`**

```json
{"compilerOptions":{"strict":true,"composite":true,"rootDir":".","outDir":"dist","module":"nodenext","target":"es2022"},"include":["job.ts"]}
```

**`model/job.ts`**

```ts
export type Job = { id: string };
```

**`app/tsconfig.json`**

```json
{"compilerOptions":{"strict":true,"composite":true,"rootDir":".","outDir":"dist","module":"nodenext","target":"es2022"},"references":[{"path":"../model"}],"include":["main.ts"]}
```

**`app/main.ts`**

```ts
// Consume the model through its declaration output.
import type { Job } from "../model/dist/job.js";
const job: Job = {id:"j1"};
console.log(job.id);
```

Run `tsc --build --builders 2 --force && node app/dist/main.js` from the scratch folder.

**Result** · The build creates model/dist/job.d.ts before checking the app and prints j1. A type-only import leaves no runtime path in the emitted app. In a real package use its public entry point.[^dec16]

#level/senior Build mode orders dependencies and reuses up-to-date outputs. Run a dry verbose build to inspect work and a forced build to reproduce from scratch. TypeScript 7’s experimental builders setting limits parallel project builds. More workers can increase memory use and cannot remove a dependency edge.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `j1`.

## Check yourself

> [!question]- Which compiler option must a referenced project enable?
> composite. It makes inputs and declaration output predictable for downstream builds.

> [!question]- What is the downside of increasing both checkers and builders?
> Several projects can each run multiple checkers. Memory demand can multiply. Measure clean and incremental builds under the actual limit.

## Related

[[TypeScript Modules]] · [[_TypeScript|TypeScript learning path]]

[^dec16]: [[src 2026-12-16 typescript projects and releases]] · [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 27 of 30
> [[TypeScript Package Exports|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Scenario - Type-Safe Analytics Events|Next → Scenario - Type-Safe Analytics Events]]
