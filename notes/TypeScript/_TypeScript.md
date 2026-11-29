---
type: map
status: draft
sources: ["[[src 2026-11-29 typescript docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [TypeScript, TypeScript map, TS]
tags: [typescript, language]
---

# TypeScript

> [!abstract] What this topic is
> TypeScript is JavaScript with a static type system, checked by `tsc` and erased before the code runs (current: **7.0.2**, the native Go compiler, as of 2026-11).
> By the end you can model the job board's data with types and unions, derive new types from old ones, and set up a strict `tsconfig.json` for a bundler app and a Node API.

## The running example

You're typing the core of **the job board** (see [[_Job Board|Job Board]]): `Job`, `Company` and `Application`, the helpers around them (`groupBy`, `getJson`), the derived shapes (new job, job patch, job card, search filters) and the monorepo's shared `tsconfig`.
Each note adds one layer, using the job board's own field names.

## The journey

```mermaid
flowchart LR
  subgraph why["Why"]
    A["TypeScript Overview"]
  end
  subgraph model["Modelling data"]
    B["TypeScript Types and Interfaces"] --> C["TypeScript Unions and Narrowing"]
  end
  subgraph infer["Letting TS infer"]
    D["TypeScript Inference and Literal Types"] --> E["TypeScript satisfies and as const"]
  end
  subgraph derive["Types from types"]
    F["TypeScript Generics"] --> G["TypeScript Utility Types"] --> H["TypeScript Mapped and Conditional Types"]
  end
  subgraph project["The project"]
    I["TypeScript Modules"] --> J["TypeScript tsconfig and Strict Options"]
  end
  A --> B
  C --> D
  E --> F
  H --> I
  class A,B,C,D,E,F,G,H,I,J internal-link
```
*Click a box to open that note. Read left to right; the last group can be read first if you're setting up a project.*

## Reading order

| # | Note | You'll learn | The job board gets… |
|---|---|---|---|
| 1 | [[TypeScript Overview]] | what `tsc` does, erasure, structural typing, what's new in 7.0 | a reason to type `Job` |
| 2 | [[TypeScript Types and Interfaces]] | object types, `type` vs `interface`, `extends` and `&` | `Job`, `Company`, `JobWithCompany` |
| 3 | [[TypeScript Unions and Narrowing]] | unions, type guards, discriminated unions, `never` | the `Application` lifecycle with an exhaustive `switch` |
| 4 | [[TypeScript Inference and Literal Types]] | inference, contextual typing, widening | fewer annotations, in the right places |
| 5 | [[TypeScript satisfies and as const]] | `as const`, `satisfies`, `as`, `const` type parameters | `SENIORITIES` and checked seniority badges |
| 6 | [[TypeScript Generics]] | type parameters, constraints, `keyof` | `groupBy`, `Paginated<T>`, `getJson<T>` |
| 7 | [[TypeScript Utility Types]] | `Partial`, `Pick`, `Omit`, `Record`, `ReturnType`, `NoInfer` | `NewJob`, `JobPatch`, `JobCard` |
| 8 | [[TypeScript Mapped and Conditional Types]] | mapped types, conditional types, `infer`, key remapping | `JobFilters` and filter setters |
| 9 | [[TypeScript Modules]] | `import type`, `verbatimModuleSyntax`, `bundler` vs `nodenext` | working imports in `apps/web` and `apps/api` |
| 10 | [[TypeScript tsconfig and Strict Options]] | the `strict` family, extra checks, 6.0/7.0 defaults | one shared strict base config |

## Practice

| Kind | Note | Trains |
|---|---|---|
| Scenario | [[TypeScript Scenario - Type-Safe Analytics Events]] | Typing ~40 analytics events from one EventMap: a generic track() with keyof and indexed access, a mapped-type AnyEvent discriminated union with exhaustive narrowing, and a Zod schema catalog typed against the map (annotation vs satisfies) |
| Capstone | [[TypeScript Capstone - Job Board Domain and API Client]] | Building the job board's shared packages/validators in 10 story chapters: as const lists, the entities, utility-type DTOs with StrictOmit, an Application discriminated union with assertNever, Result<T, E>, legal status moves, Serialized<T>, a schema-checked API client, and a no-build Node/bundler tsconfig |

## Used by

- [[_Zod|Zod]]: schemas infer TypeScript types (`z.infer`); Zod needs `strict` mode
- [[_TanStack Form|TanStack Form]]: form values are inferred from `defaultValues` (see [[TanStack Form Overview]])

## Related topics

[[_React|React]] · [[_Next.js|Next.js]] · [[_Node Backend|Node Backend]] · [[_Turborepo|Turborepo]] · [[_Code Quality|Code Quality]] · [[_Drizzle ORM|Drizzle ORM]] · [[_Hono|Hono]]

## Not covered yet

- Classes, decorators, `enum` and namespaces (and why `erasableSyntaxOnly` rejects some of them)
- Function overloads, `this` types, assertion functions (`asserts x is T`)
- Declaration files (`.d.ts`), `declare module`, DefinitelyTyped
- Project references and `tsc --build` (and 7.0's `--builders`)
- Template literal types in depth, variance annotations, recursive types
- The TypeScript 7.1 API (in beta as of 2026-11)
- JSDoc types in `.js` files

Source: [[src 2026-11-29 typescript docs]]
