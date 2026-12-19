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

# TypeScript Module Augmentation

> [!abstract] Job Board
> A plugin adds a label method to an existing job class. The runtime patch and the compiler’s view must agree.[^dec16]

## Keep runtime patches and types together

An augmentation reopens a named export in an existing module. Resolve the module specifier the same way as an import. A matching interface can describe the instance method, while a prototype assignment installs the implementation.[^dec16]

```mermaid
flowchart LR
  A["Merge the interface"] --> B["Checker accepts label"]
  C["Load the plugin"] --> D["Prototype receives label"]
  B --> E["Checked working call"]
  D --> E
```
*The declaration and executable patch serve different consumers.*[^dec16]

#level/mid **Try it** · Create the files below at the indicated paths in one empty scratch folder. Predict the result before running it.

**`package.json`**

```json
{"type":"module"}
```

**`job.ts`**

```ts
export class Job { title = "QA"; }
```

**`plugin.ts`**

```ts
import { Job } from "./job.js";
declare module "./job.js" {
  interface Job { label(): string }
}
// Install what the declaration promises.
Job.prototype.label = function() { return this.title.toLowerCase(); };
```

**`main.ts`**

```ts
import "./plugin.js";
import { Job } from "./job.js";
console.log(new Job().label());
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

**Result** · The plugin installs label before the first call, producing qa. The declaration by itself cannot change the prototype.[^dec16]

#level/senior Augmentation cannot introduce unrelated new top-level exports or target a default export directly. Ensure consumers actually load the patch before calling it. If the feature is optional, an explicit wrapper can avoid promising a method globally to callers who never installed it.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `qa`.

## Check yourself

> [!question]- Why load a plugin through a side-effect import?
> The program must evaluate its setup before callers rely on the augmented methods.

> [!question]- How can an optional plugin create a false global guarantee?
> The augmentation may be visible to all checked files even if a particular entry point never loads the patch. A wrapper can make availability explicit.

## Related

[[TypeScript Declaration Files]] · [[_TypeScript|TypeScript learning path]]

[^dec16]: [[src 2026-12-16 typescript projects and releases]] · [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 24 of 30
> [[TypeScript Declaration Files|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Migrating JavaScript with JSDoc|Next → Migrating JavaScript with JSDoc]]
