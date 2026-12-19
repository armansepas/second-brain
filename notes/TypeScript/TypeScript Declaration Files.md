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

# TypeScript Declaration Files

> [!abstract] Job Board
> An older hiring widget ships plain JavaScript. Its declaration describes how to call it without reimplementing the widget.[^dec16]

## Describe an existing JavaScript module

A .d.ts file supplies type information and emits no runtime implementation. Look for bundled declarations first, then matching community @types packages from DefinitelyTyped. If neither exists, write a narrow declaration for the part you actually use.[^dec16]

#level/mid **Try it** · Create the files below at the indicated paths in one empty scratch folder. Predict the result before running it.

**`main.ts`**

```ts
// The package exists independently of the ambient declaration.
import { count } from "job-count";
console.log(count(["j1","j2"]));
```

**`widget.d.ts`**

```ts
declare module "job-count" {
  export function count(ids: readonly string[]): number;
}
```

**`node_modules/job-count/index.js`**

```js
exports.count = ids => ids.length;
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

**Result** · The program prints 2. The runtime loads a real CommonJS implementation. If it returns text instead, the declaration can still pass checking.[^dec16]

#level/senior A top-level ambient module in a script can describe an untyped package. Adding a top-level import may change the file into a module and turn the declaration into augmentation. An empty declare module silences errors by admitting any. Verify real exports and return values with a consumer test.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `2`.

## Check yourself

> [!question]- Where should you look before writing a local declaration?
> Check the package’s bundled declarations and matching community @types packages first.

> [!question]- Can adding an import to a declaration file change its meaning?
> Yes. A script declaring a new ambient module can become a module augmenting an existing one.

## Related

[[TypeScript Package Exports]] · [[_TypeScript|TypeScript learning path]]

[^dec16]: [[src 2026-12-16 typescript projects and releases]] · [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 23 of 30
> [[TypeScript tsconfig and Strict Options|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Module Augmentation|Next → Module Augmentation]]
