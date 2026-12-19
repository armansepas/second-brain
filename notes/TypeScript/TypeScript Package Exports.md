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

# TypeScript Package Exports

> [!abstract] Job Board
> A package works in its own source tree but a consumer cannot import a formatter. The package export map controls which paths are public to a resolver that honors it.[^dec16]

## Test the installed consumer

Provide a root entry and explicit subpaths. Put the types condition before the default runtime target. Match the module format of the declaration and implementation. A package marked type module treats its .js entry as ESM.[^dec16]

```mermaid
flowchart LR
  A["Import job-label"] --> B["Root export"]
  B -->|types| C["index.d.ts"]
  B -->|default| D["index.js"]
```
*The declaration and runtime entry must describe the same API.*[^dec16]

#level/mid **Try it** · Create the files below at the indicated paths in one empty scratch folder. Predict the result before running it.

**`package.json`**

```json
{"type":"module"}
```

**`node_modules/job-label/package.json`**

```json
{"name":"job-label","type":"module","exports":{".":{"types":"./index.d.ts","default":"./index.js"}}}
```

**`node_modules/job-label/index.d.ts`**

```ts
export declare function label(id: string): string;
```

**`node_modules/job-label/index.js`**

```js
// The actual implementation is needed at runtime.
export const label = id => "job/" + id;
```

**`main.ts`**

```ts
import { label } from "job-label";
console.log(label("j1"));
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

**Result** · The checker reads index.d.ts and the runtime executes index.js. An import of job-label/index.js is outside the declared public surface.[^dec16]

#level/senior Check the consumer in a clean directory. A path into a private file may exist on disk and still be blocked by exports. Conditional import and require branches can need separate declarations, for example .d.mts and .d.cts. A monorepo alias can hide broken package metadata.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `job/j1`.
> Changing the import to `job-label/index.js` failed with TS2307.

## Check yourself

> [!question]- Which two files does this consumer exercise?
> The declaration supplies the type contract and the JavaScript file supplies the executable behavior.

> [!question]- Why might a dual package ship two declaration files?
> Import and require can resolve to different module formats or shapes. Provide declarations matching each runtime branch.

## Related

[[TypeScript Declaration Files]] · [[_TypeScript|TypeScript learning path]]

[^dec16]: [[src 2026-12-16 typescript projects and releases]] · [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 26 of 30
> [[TypeScript Migrating JavaScript with JSDoc|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Project References|Next → Project References]]
