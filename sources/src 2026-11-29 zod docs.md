---
type: source
status: draft
sources: []
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Zod docs]
tags: [zod, validation, typescript]
---

# Zod docs

## Origin

- **What:** the official Zod documentation. Six pages taken as raw MDX from the GitHub repo: intro (`index`), `basics`, `api` ("Defining schemas"), `error-customization`, `error-formatting`, `library-authors`.
- **Site:** https://zod.dev
- **Repo path:** `colinhacks/zod` → `packages/docs/content/` (main branch, last docs commit `43f0ef43ff`, 2026-11-22)
- **Author:** Colin McDonnell (@colinhacks) and Zod contributors
- **Version at capture:** `zod` **4.6.7** (npm, modified 2026-10-12)
- **Raw copy:** `raw/2026-11-29 zod-docs/` (safe to delete; the quotes below hold the key claims)

## Summary

Zod is a TypeScript-first validation library. You define a *schema* once and get both a runtime validator and a static type (`z.infer`).
`.parse` throws a `ZodError` and `.safeParse` returns a result object. Each issue has a `path`, `code` and `message`, and messages are customised with the `error` param.
Objects, arrays, unions, refinements, transforms and pipes compose into larger schemas, and Zod implements Standard Schema, so tools like TanStack Form accept it directly.

## Key quotes

- "Zod is a TypeScript-first validation library. Using Zod, you can define *schemas* you can use to validate data, from a simple `string` to a complex nested object." (index)
- "You must enable `strict` mode in your `tsconfig.json`." (index) · "Zod is tested against *TypeScript v5.5* and later." (index)
- "If it's valid, Zod returns a strongly-typed *deep clone* of the input." (basics)
- "When validation fails, the `.parse()` method will throw a `ZodError` instance with granular information about the validation issues." (basics)
- "To avoid a `try/catch` block, you can use the `.safeParse()` method to get back a plain result object containing either the successfully parsed data or a `ZodError`." (basics)
- "When you only need to know whether an input is acceptable, use `.validate()` … It returns a boolean, never builds an error" (basics)
- "In some cases, the input & output types of a schema can diverge." (basics)
- "By default, unrecognized keys are *stripped* from the parsed result" (api, Objects)
- "The input type of these coerced schemas is `unknown` by default." (api, Coercion)
- "Any truthy value is coerced to `true`, and any falsy value is coerced to `false`." (api, Coercion)
- "Refinement functions should never throw. Instead they should return a falsy value to signal failure." (api, Refinements)
- "By default, refinements don't run if any *non-continuable* issues have already been encountered." (api, Refinements → when)
- "If you use async refinements, you must use the `.parseAsync` method to parse data! Otherwise Zod will throw an error." (api, Refinements)
- "Transforms are a special kind of schema that perform a unidirectional transformation." (api, Transforms)
- "Virtually every Zod API accepts an optional error message." (error-customization)
- "By default, Zod does not include input data in issues. This is to prevent unintentional logging of potentially sensitive input data." (error-customization)
- "the majority of schemas are *flat*—just one level deep. In this case, use `z.flattenError()`" (error-formatting)
- "`z.formatError()` … Deprecated. Use `z.treeifyError()` instead." (error-formatting)
- "[Standard Schema is] a shared interface implemented by most popular validation libraries in the TypeScript ecosystem … including Zod." (library-authors)

## Notes created

[[_Zod|Zod]] (entry) · [[Zod Overview]] · [[Zod Basics]] · [[Zod Primitives and Strings]] · [[Zod Objects and Arrays]] · [[Zod Refinements and Transforms]] · [[Zod Error Messages]]

## Not captured yet (still on zod.dev)

codecs · JSON Schema · metadata · compile · Zod Mini · v4 changelog and migration guide
