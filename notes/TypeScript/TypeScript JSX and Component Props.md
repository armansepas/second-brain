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

# TypeScript JSX and Component Props

> [!abstract] Job Board
> A job card expects a title. The checker needs to know which attributes are allowed and the runtime needs a function to turn JSX into a value.[^dec16]

## Separate prop checks from rendering

Use a .tsx file. An uppercase name resolves to a value such as a function component. A lowercase tag is checked against JSX.IntrinsicElements. This fixture uses a tiny classic factory named h so the call can run without a UI library.[^dec16]

#level/mid **Try it** · Create the files below at the indicated paths in one empty scratch folder. Predict the result before running it.

**`main.tsx`**

```tsx
// The factory calls our component with the supplied props.
type Props = { title: string };
function h(component: (props: Props) => string, props: Props) {
  return component(props);
}
function JobCard(props: Props) { return props.title.toUpperCase(); }
console.log(<JobCard title="QA" />);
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
>     "jsx": "react",
>     "jsxFactory": "h"
>   },
>   "include": [
>     "*.ts",
>     "*.tsx",
>     "*.js"
>   ]
> }
> ```

Run `tsc -p . && node dist/main.js` from the scratch folder.

**Result** · The emitted factory call prints QA. Removing title fails the props check. This example only implements function components with one props object.[^dec16]

#level/senior In preserve mode another tool transforms the markup. Classic emit calls the configured factory. Automatic react-jsx emit imports helpers from a runtime entry point. A declaration can make checking succeed while a missing runtime still breaks execution. In TSX use as for assertions because angle brackets compete with JSX syntax.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `QA`.
> Removing the required title prop produced TS2741.

## Check yourself

> [!question]- Why is JobCard resolved differently from a lowercase tag?
> Uppercase selects a value-based component. Lowercase selects an intrinsic element.

> [!question]- Why is an angle-bracket assertion ambiguous in TSX?
> The parser reserves that syntax for markup. Use an as assertion when an assertion is justified.

## Related

[[TypeScript Functions and Overloads]] · [[_TypeScript|TypeScript learning path]]

[^dec16]: [[src 2026-12-16 typescript projects and releases]] · [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 20 of 30
> [[TypeScript Enums and Namespaces|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Modules|Next → Modules]]
