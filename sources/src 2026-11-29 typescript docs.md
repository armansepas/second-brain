---
type: source
status: draft
sources: []
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [TypeScript docs, TypeScript handbook]
tags: [typescript, language]
---

# TypeScript docs

## Origin

- **What:** the official TypeScript Handbook, reference pages, TSConfig reference pages and release notes, taken as raw markdown from the docs repo, plus the TypeScript 7.0 and 7.1 Beta announcement posts.
- **Site:** https://www.typescriptlang.org/docs/
- **Repo path:** `microsoft/TypeScript-Website` (branch `v2`, commit `bfee36f956`, 2026-11-25) → `packages/documentation/copy/en/` (`handbook-v2/`, `reference/`, `release-notes/`, `modules-reference/`, `project-config/`) and `packages/tsconfig-reference/copy/en/options/`
- **Pages taken:** handbook *Basics, Everyday Types, Narrowing, More on Functions, Object Types, Modules*, *Type Manipulation* (*Generics, Keyof, Typeof, Indexed Access, Conditional, Mapped, Template Literal Types*), reference *Utility Types, Type Inference*, modules guide *Choosing Compiler Options*, *tsconfig.json*, release notes 3.4, 4.9, 5.0, 5.5, 5.9, 6.0, about 30 TSConfig option pages (`strict` family, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `rewriteRelativeImportExtensions`, `module`, `moduleResolution`, `rootDir`, `types`…) and `scripts/tsconfigRules.ts` (the list of the `strict` family).
- **Release posts:** "Announcing TypeScript 7.0", Daniel Rosenwasser, 2026-07-08, https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/ · "Announcing TypeScript 7.1 Beta", Daniel Rosenwasser, 2026-10-20, https://devblogs.microsoft.com/typescript/announcing-typescript-7-1-beta/
- **Author:** Microsoft TypeScript team and docs contributors
- **Version at capture:** `typescript` **7.0.2** on npm `latest` (published 2026-07-08). `beta` = 7.1.0-beta (2026-10-20), `next` = nightly 7.1.0-dev. Last 6.x: 6.0.3 (2026-04-16).
- **Docs lag:** the website repo has release notes up to **6.0** only. What's new in 7.0 comes from the announcement post.
- **Raw copy:** `raw/2026-11-29 typescript-docs/` (safe to delete; the quotes below hold the key claims)

## Summary

TypeScript is JavaScript plus a static type system that is checked by `tsc` and then erased. Types are structural, unions are narrowed by ordinary control flow, and generics, utility, mapped and conditional types build new types from old ones.
TypeScript 7.0 (2026-07) is a native port written in Go, usually 8–12x faster on full builds, with the same type-checking as 6.0. It ships 6.0's new defaults (`strict` on, `module: esnext`, `types: []`, `rootDir: ./`) and turns 6.0's deprecations into hard errors.
7.0 has no programmatic API. Tools that need one (typescript-eslint, Vue, Svelte, Astro) run side by side with `@typescript/typescript6` until 7.1 ships a new API.

## Key quotes

**TypeScript 7 (announcement post)**
- "Today we are proud to announce the availability of TypeScript 7, a 10x faster native port of TypeScript!"
- "The mission was a native port of TypeScript built in Go that could make the most of modern hardware."
- "TypeScript 7 brings native code speed, shared memory multithreading, and a number of new optimizations that typically yield speedups between 8x and 12x on full builds."
- "TypeScript 7.0 is made to be compatible with TypeScript 6.0's type-checking and command-line behavior."
- "TypeScript 7.0 adopts 6.0's new defaults, and provides hard errors in the face of any flags and constructs deprecated in TypeScript 6.0."
- "`strict` is true by default." · "`module` defaults to `esnext`." · "`rootDir` now defaults to `./`, and inner source directories must be explicitly set." · "`types` now defaults to `[]`, and the old behavior can be restored by setting it to `["*"]`." · "`noUncheckedSideEffectImports` is true by default."
- "`target: es5` is no longer supported." · "`baseUrl` is no longer supported" · "`moduleResolution: node/node10` are no longer supported, with `nodenext` and `bundler` being recommended instead."
- "While TypeScript 7.0 is here, it does not ship with an API. We expect TypeScript 7.1 to ship with a new (and different) API"
- "we've published a new compatibility package, `@typescript/typescript6`. This package provides an executable named `tsc6`"
- "The default number of type-checking workers is 4, but it can be configured with the new `--checkers` flag."
- "workflows that use Vue, MDX, Astro, Svelte, and others will likely not yet be able to leverage TypeScript 7."

**TypeScript 7.1 Beta (announcement post)**
- "TypeScript 7.1 ships a new API that allows building powerful tools and utilities using our syntactic and semantic analyses."
- "TypeScript 7.1 now supports `es2026` as a stable `--target` and `--lib` option."

**TypeScript 6.0 (release notes)**
- "TypeScript 6.0 arrives as a significant transition release, designed to prepare developers for TypeScript 7.0, the upcoming native port of the TypeScript compiler."
- "**many projects will need to do at least one of the following**: Set the `"types"` array in tsconfig, typically to `"types": ["node"]`. … Set `"rootDir": "./src"` if you were previously relying on this being inferred"
- "The new default `target` is the most recent supported ECMAScript spec version (effectively a floating target)."

**Handbook: everyday types**
- "Almost all features of an `interface` are available in `type`, the key distinction is that a type cannot be re-opened to add new properties vs an interface which is always extendable."
- "If you would like a heuristic, use `interface` until you need to use features from `type`."
- "Using interfaces with `extends` can often be more performant for the compiler than type aliases with intersections"
- "TypeScript is only concerned with the _structure_ of the value we passed … that's why we call TypeScript a _structurally typed_ type system."
- "Note that aliases are _only_ aliases - you cannot use type aliases to create different/distinct "versions" of the same type."
- "TypeScript will only allow an operation if it is valid for _every_ member of the union."
- "Because type assertions are removed at compile-time, there is no runtime checking associated with a type assertion."
- "The `as const` suffix acts like `const` but for the type system, ensuring that all properties are assigned the literal type instead of a more general version like `string` or `number`."

**Handbook: narrowing**
- "the process of refining types to more specific types than declared is called _narrowing_."
- "When every type in a union contains a common property with literal types, TypeScript considers that to be a _discriminated union_, and can narrow out the members of the union."
- "The `never` type is assignable to every type; however, no type is assignable to `never` (except `never` itself)."
- "A predicate takes the form `parameterName is Type`, where `parameterName` must be the name of a parameter from the current function signature."
- "TypeScript 4.9 makes the `in` operator a little bit more powerful when narrowing types that *don't* list the property at all. Instead of leaving them as-is, the language will intersect their types with `Record<"property-key-being-checked", unknown>`." (release notes 4.9)

**Handbook: functions and tuples** (used by [[TypeScript Scenario - Type-Safe Analytics Events]])
- "we can't invoke it with a value that might be a string _or_ an array, because TypeScript can only resolve a function call to a single overload" (More on Functions, Writing Good Overloads)
- "Always prefer parameters with union types instead of overloads when possible" (More on Functions)
- "Tuples types can be used in rest parameters and arguments" (Object Types, Tuple Types)
- "The indexing type is itself a type, so we can use unions, `keyof`, or other types entirely" (Indexed Access Types)

**Handbook: generics, inference, type manipulation**
- "being able to create a component that can work over a variety of types rather than a single one."
- "Instead of working with any and all types, we'd like to constrain this function to work with any and all types that *also* have the `.length` property."
- "Contextual typing occurs when the type of an expression is implied by its location." (Type Inference)
- "A mapped type is a generic type which uses a union of `PropertyKey`s (frequently created via a `keyof`) to iterate through keys to create a type"
- "In TypeScript 4.1 and onwards, you can re-map keys in mapped types with an `as` clause in a mapped type"
- "When the type on the left of the `extends` is assignable to the one on the right, then you'll get the type in the first branch"
- "Conditional types provide us with a way to infer from types we compare against in the true branch using the `infer` keyword."
- "When conditional types act on a generic type, they become _distributive_ when given a union type."

**Release notes: `satisfies`, `as const`, `const` type parameters**
- "The new `satisfies` operator lets us validate that the type of an expression matches some type, without changing the resulting type of that expression." (4.9)
- `const` assertions: "no literal types in that expression should be widened … object literals get `readonly` properties … array literals become `readonly` tuples" (3.4)
- "In TypeScript 5.0, you can now add a `const` modifier to a type parameter declaration to cause `const`-like inference to be the default" (5.0)
- "Note that the `const` modifier doesn't *reject* mutable values, and doesn't require immutable constraints." (5.0)

**Modules and TSConfig**
- "In TypeScript, just as in ECMAScript 2015, any file containing a top-level `import` or `export` is considered a module." (Modules)
- "Together these allow a non-TypeScript transpiler like Babel, swc or esbuild to know what imports can be safely removed." (Modules, `import type`)
- "A single tsconfig.json can only represent a single environment" (Choosing Compiler Options)
- "Turning this on is equivalent to enabling all of the _strict mode family_ options" · "Future versions of TypeScript may introduce additional stricter checking under this flag, so upgrades of TypeScript might result in new type errors in your program." (`strict`)
- "Turning on `noUncheckedIndexedAccess` will add `undefined` to any un-declared field in the type." (`noUncheckedIndexedAccess`)
- "it must be possible to easily *erase* any TypeScript-specific syntax from a file, leaving behind a valid JavaScript file." (`erasableSyntaxOnly`)
- "Rewrite `.ts`, `.tsx`, `.mts`, and `.cts` file extensions in relative import paths to their JavaScript equivalent in output files." (`rewriteRelativeImportExtensions`)
- The `strict` family, from `tsconfigRules.ts`: `alwaysStrict`, `strictNullChecks`, `strictBindCallApply`, `strictBuiltinIteratorReturn`, `strictFunctionTypes`, `strictPropertyInitialization`, `noImplicitAny`, `noImplicitThis`, `useUnknownInCatchVariables`.

## Notes created

[[_TypeScript|TypeScript]] (entry) · [[TypeScript Overview]] · [[TypeScript Types and Interfaces]] · [[TypeScript Unions and Narrowing]] · [[TypeScript Inference and Literal Types]] · [[TypeScript satisfies and as const]] · [[TypeScript Generics]] · [[TypeScript Utility Types]] · [[TypeScript Mapped and Conditional Types]] · [[TypeScript Modules]] · [[TypeScript tsconfig and Strict Options]]

## Not captured yet (still on typescriptlang.org)

classes and decorators · enums · declaration files (`.d.ts`) and DefinitelyTyped · project references · function overloads · template literal types in depth · variance annotations · the TypeScript 7.1 API · JSDoc in JavaScript files
