---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[TypeScript Types and Interfaces]]", "[[TypeScript tsconfig and Strict Options]]", "[[TypeScript Modules]]", "[[Project Architectures Monorepo vs Polyrepo]]"]
questions: 3
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [senior]
aliases: []
tags: [interview, front-end-interview, typescript]
---

# Front-end Interview - TypeScript Expert

> [!abstract] What this covers
> Questions that separate a strong senior from someone who just uses TS: branded types, variance, and keeping type-checking fast in a big monorepo (SnappBox and Azki both mention Nx/Turborepo monorepos). See [[src 2026-12-06 jobinja frontend postings]].

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q12 · expert · What are branded types and when do you use them? #level/senior

> [!success]- Answer
> **Short answer:** A branded type adds a fake, compile-time-only tag to a primitive: `type UserId = string & { readonly __brand: 'UserId' }`. Because TS is structural, plain `string` IDs are interchangeable; a brand makes `UserId` and `OrderId` incompatible. You create branded values only through a validating constructor.
>
> **Why:**
>
> ```ts
> declare const brand: unique symbol
> type Brand<T, B extends string> = T & { readonly [brand]: B }
>
> type UserId  = Brand<string, 'UserId'>
> type OrderId = Brand<string, 'OrderId'>
> type Toman   = Brand<number, 'Toman'>
>
> function toUserId(raw: string): UserId {
>   if (!/^u_[a-z0-9]+$/.test(raw)) throw new Error('bad user id')
>   return raw as UserId          // the only place we assert
> }
>
> function getOrder(id: OrderId) { /* ... */ }
> const u = toUserId('u_42')
> // getOrder(u)                  // error: UserId is not OrderId
> ```
>
> Good uses: IDs of different entities, money and units (rial vs toman), sanitized HTML (`SafeHtml`), validated emails. Zod and Valibot have `.brand()` built in. The brand costs nothing at runtime; the value is still a plain string.
>
> **Common wrong answer:** Using a `class UserId` wrapper "for safety". It works but allocates objects and breaks JSON serialization.
>
> **Learn it:** [[TypeScript Types and Interfaces]]

### Q13 · expert · Explain variance and `strictFunctionTypes`. #level/senior

> [!success]- Answer
> **Short answer:** Variance says how subtyping of a type's parts affects the whole. Return types are covariant (a function returning `Dog` can stand in for one returning `Animal`). Parameters should be contravariant (a handler accepting `Animal` can stand in for one accepting `Dog`, not the other way). With `strictFunctionTypes` (part of `strict`), TS checks function-*property* parameters contravariantly, but *method*-syntax parameters stay bivariant for compatibility, which is a known soundness hole.
>
> **Why:**
>
> ```ts
> class Animal { name = '' }
> class Dog extends Animal { bark() {} }
>
> type FnProp = { handle: (a: Dog) => void }     // property syntax: checked strictly
> type Method = { handle(a: Dog): void }         // method syntax: bivariant
>
> const takesAnimal = (a: Animal) => {}
> const takesDog = (d: Dog) => d.bark()
>
> const ok: FnProp = { handle: takesAnimal }     // fine: an Animal handler can take any Dog
>
> type AnimalHandler = { handle: (a: Animal) => void }
> // const unsound: AnimalHandler = { handle: takesDog }  // error with strictFunctionTypes
>
> type AnimalMethod = { handle(a: Animal): void }
> const allowed: AnimalMethod = { handle: takesDog }       // compiles: bivariant method
> // allowed.handle(new Animal()) → runtime crash: bark is not a function
> ```
>
> Arrays are also treated covariantly (`Dog[]` is assignable to `Animal[]`) even though they're mutable, another deliberate trade-off. TS 4.7+ lets you annotate type parameters with `in` / `out` to declare variance explicitly.
>
> **Example:**
>
> ```ts
> type Product = { id: string; price: number };
> type SaleProduct = Product & { discount: number };
> const showDiscount = (p: SaleProduct) => `-${p.discount.toFixed(0)}%`;
>
> type ListProps   = { onSelect: (p: Product) => void };   // property syntax
> type ListPropsM  = { onSelect(p: Product): void };       // method syntax
>
> const a: ListProps  = { onSelect: showDiscount };
> // ✗ error under strictFunctionTypes: a plain Product has no discount
>
> const b: ListPropsM = { onSelect: showDiscount };        // ✓ compiles (bivariant)…
> b.onSelect({ id: 'p1', price: 10 });
> // …and crashes: Cannot read properties of undefined (reading 'toFixed')
>
> const c: { onSelect: (p: SaleProduct) => void } = { onSelect: (p: Product) => log(p.id) };
> // ✓ fine: a handler for any Product can handle a SaleProduct
> ```
>
> Declare callback props with property syntax (`onSelect: (p) => void`) so TypeScript checks parameters safely.
>
> **Common wrong answer:** "TypeScript is fully sound." It intentionally isn't, for ergonomics.
>
> **Follow-ups:** "How do you avoid the method hole in your own APIs?" → Declare callbacks as properties (`onSelect: (item: T) => void`).
>
> **Learn it:** [[TypeScript tsconfig and Strict Options]]

### Q14 · expert · How do you keep type-checking fast in a large monorepo? #level/senior

> [!success]- Answer
> **Short answer:** Split the repo with project references (`composite: true`, `tsc -b`) so packages build incrementally and in dependency order. Turn on `isolatedModules` (or `verbatimModuleSyntax`) so transpilers can work file by file. Avoid deep recursive conditional types and huge unions, prefer `interface extends` over large intersections, add explicit return types on exported functions, and measure with `--extendedDiagnostics` and `--generateTrace`.
>
> **Why:** The checker's cost grows with how much it must re-check and how complex each type relationship is.
>
> ```jsonc
> // packages/ui/tsconfig.json
> {
>   "compilerOptions": {
>     "composite": true,          // enables references + .tsbuildinfo
>     "declaration": true,
>     "incremental": true,
>     "isolatedModules": true,
>     "skipLibCheck": true        // don't re-check node_modules .d.ts
>   },
>   "references": [{ "path": "../tokens" }]
> }
> ```
>
> Other levers:
> - Separate type-checking from building: let Vite, esbuild or SWC transpile, and run `tsc --noEmit` (or `tsc -b`) in CI and the editor.
> - Use Nx or Turborepo to run type-check only on *affected* packages and cache the results.
> - Keep barrel files small; a giant `index.ts` makes the editor load the world.
> - Check the trace for "hot" types, typically from a library (form, router, ORM) that generates huge inferred types.
> - Microsoft is rewriting the compiler in Go (the "TypeScript 7" native preview), which promises large speed-ups; check its status and version before you mention it.
>
> **Example:**
>
> ```bash
> tsc -b                                   # incremental build of the whole graph
> tsc -p apps/web --noEmit --extendedDiagnostics
> #   Check time: 18.4s   Types: 1.9M   Memory: 2.1GB   ← look here first
> tsc -p apps/web --noEmit --generateTrace ./trace
> npx @typescript/analyze-trace ./trace    # lists the slowest files and types
> nx affected -t typecheck                 # only packages touched by this PR
> ```
>
> Measure before guessing. The trace usually points to one huge inferred type from a form, router or ORM library.
>
> **Common wrong answer:** "Just add more RAM to CI." It hides the problem and doesn't help the editor.
>
> **Learn it:** [[TypeScript tsconfig and Strict Options]] · [[TypeScript Modules]] · [[Project Architectures Monorepo vs Polyrepo]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - TypeScript Basics]] · [[Front-end Interview - TypeScript Intermediate]] · [[Front-end Interview - TypeScript Senior]]

> [!lesson-nav] Front-end Interview · 8 of 63
> [[Front-end Interview - TypeScript Senior|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - HTML and CSS Basics|Next → HTML and CSS Basics]]
