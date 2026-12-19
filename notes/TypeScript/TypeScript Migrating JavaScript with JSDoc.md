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

# TypeScript Migrating JavaScript with JSDoc

> [!abstract] Job Board
> The hiring team wants type feedback before renaming every file. Include selected JavaScript with allowJs and check it with checkJs. A file-level ts-check directive can opt individual files into checking.[^dec16]

## Check a JavaScript helper in place

JSDoc param and returns describe inputs and results. A template parameter relates the item type to the return value. Use an import type expression in a comment to reference a shared model without adding a runtime dependency.[^dec16]

#level/mid **Try it** · Create the files below at the indicated paths in one empty scratch folder. Predict the result before running it.

**`main.js`**

```js
// @ts-check
/**
 * @template T
 * @param {readonly T[]} rows
 * @returns {T | undefined}
 */
function first(rows) { return rows[0]; }
exports.first = first;
console.log(first(["QA"])?.toLowerCase(), first([]));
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
>     "exactOptionalPropertyTypes": true,
>     "allowJs": true,
>     "checkJs": true,
>     "declaration": true
>   },
>   "include": [
>     "*.ts",
>     "*.tsx",
>     "*.js"
>   ]
> }
> ```

Run `tsc -p . && node dist/main.js` from the scratch folder.

**Result** · The populated list produces qa and an empty list produces undefined. The emitted declaration preserves the generic result and its missing case.[^dec16]

#level/senior Generate declarations from the checked JavaScript and inspect what a consumer sees. Missing annotations can leak any into a public API. Keep build outputs separate from source. During migration compare emitted declarations and run the same behavior tests after each rename.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `qa undefined`.

## Check yourself

> [!question]- How do you preserve an input item type in a JSDoc helper?
> Introduce a template parameter and reuse it in the array element and return positions.

> [!question]- How would you spot lost type precision in a gradual migration?
> Emit declarations and inspect the consumer contract for any or missing cases. Also run behavior tests across the rename.

## Related

[[TypeScript tsconfig and Strict Options]] · [[_TypeScript|TypeScript learning path]]

[^dec16]: [[src 2026-12-16 typescript projects and releases]] · [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 25 of 30
> [[TypeScript Module Augmentation|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Package Exports|Next → Package Exports]]
