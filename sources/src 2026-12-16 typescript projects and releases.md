---
type: source
status: draft
sources: []
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-01-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [typescript, enriched, source]
---

# TypeScript Projects and Releases

> [!abstract] Microsoft TypeScript · captured 2026-12-16
> Stable compiler 7.0.2 and preview 7.1.1-rc. The earlier [[src 2026-11-29 typescript docs]] used 7.0.2 with 7.1 beta. Stable is unchanged. The release candidate supersedes the beta for preview testing.

[TypeScript Website at 901a3821](https://github.com/microsoft/TypeScript-Website/tree/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en) by Microsoft and contributors. The complete English documentation and option sources are in `raw/2026-12-16 typescript-enrich/`. The site’s handbook release notes stop at 6.0. Use the release announcements below for 7.x behavior.

## Handbook evidence

- [Modules](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/handbook-v2/Modules.md) · “Which is an import statement which can _only_ import types:”
- [Type Declarations](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/handbook-v2/Type%20Declarations.md) · “TypeScript includes declaration files for all of the standardized built-in APIs available in JavaScript runtimes.”
- [Type Declarations](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/handbook-v2/Type%20Declarations.md) · “The vast majority of commonly-used libraries have declaration files available on DefinitelyTyped.”
- [Declaration Merging](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/reference/Declaration%20Merging.md) · “2. Default exports also cannot be augmented, only named exports (since you need to augment an export by its exported name, and `default` is a reserved word - see #14080 for details)”
- [Declaration Merging](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/reference/Declaration%20Merging.md) · “1. You can't declare new top-level declarations in the augmentation -- just patches to existing declarations.”
- [Project References](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/project-config/Project%20References.md) · “Referenced projects must have the new `composite` setting enabled.”
- [Project References](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/project-config/Project%20References.md) · “- Build out-of-date projects in the correct order”
- [JSDoc Reference](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/javascript/JSDoc%20Reference.md) · “* @template {{ serious(): string }} Seriousalizable - must have a serious method”
- [JSDoc Reference](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/javascript/JSDoc%20Reference.md) · “/** @satisfies {WelcomeMessage} */”
- [Creating DTS files From JS](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/javascript/Creating%20DTS%20files%20From%20JS.md) · “With TypeScript 3.7,”
- [Type Checking JavaScript Files](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/javascript/Type%20Checking%20JavaScript%20Files.md) · “Since there is no way to specify optionality on parameters in pre-ES2015 JavaScript, all function parameters in `.js` file are considered optional.”
- [Reference](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/modules-reference/Reference.md) · “Note that the presence of `"exports"` prevents any subpaths not explicitly listed or matched by a pattern in `"exports"` from being resolved.”
- [Reference](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/modules-reference/Reference.md) · “A `node_modules` package or directory module may specify a `"typesVersions"` field in its package.json to redirect TypeScript’s resolution process according to the TypeScript compiler version, and for `node_modules` packages, according to the subpath being resolved. This allows package authors to include new TypeScript syntax in…”
- [Reference](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/modules-reference/Reference.md) · “7. Does the path `./index.v3.d.ts` have a recognized TypeScript file extension? **Yes, so don’t use extension substitution.**”
- [strict](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/tsconfig-reference/copy/en/options/strict.md) · “The `strict` flag enables a wide range of type checking behavior that results in stronger guarantees of program correctness.”
- [exactOptionalPropertyTypes](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/tsconfig-reference/copy/en/options/exactOptionalPropertyTypes.md) · “Without this flag enabled, there are three values which you can set `colorThemeOverride` to be: "dark", "light" and `undefined`.”
- [noUncheckedIndexedAccess](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/tsconfig-reference/copy/en/options/noUncheckedIndexedAccess.md) · “Turning on `noUncheckedIndexedAccess` will add `undefined` to any un-declared field in the type.”
- [erasableSyntaxOnly](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/tsconfig-reference/copy/en/options/erasableSyntaxOnly.md) · “however, only TypeScript-specific syntax that does not have runtime semantics are supported under this mode.”
- [verbatimModuleSyntax](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/tsconfig-reference/copy/en/options/verbatimModuleSyntax.md) · “But if `Car` is only declared as a `type` alias or `interface`, then the JavaScript file shouldn't export `Car` at all.”
- [paths](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/tsconfig-reference/copy/en/options/paths.md) · “Note that this feature does not change how import paths are emitted by `tsc`, so `paths` should only be used to inform TypeScript that another tool has this mapping and will use it at runtime or when bundling.”
- [allowJs](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/tsconfig-reference/copy/en/options/allowJs.md) · “Allow JavaScript files to be imported inside your project, instead of just `.ts` and `.tsx` files. For example, this JS file:”
- [checkJs](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/tsconfig-reference/copy/en/options/checkJs.md) · “You will not get any errors. However, if you turn on `checkJs` then you will get error messages from the JavaScript file.”
- [composite](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/tsconfig-reference/copy/en/options/composite.md) · “- `declaration` defaults to `true`”
- [isolatedDeclarations](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/tsconfig-reference/copy/en/options/isolatedDeclarations.md) · “Require sufficient annotation on exports so other tools can trivially generate declaration files.”

## Compiler releases

[TypeScript 7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/) · Daniel Rosenwasser · 2026-07-08

> This behavior can be configured with the new --builders flag, which controls the number of parallel project reference builders that can run at once when running under --build.

> You may find that increasing this number can further speed up builds on larger codebases where typical machines have more CPU cores, but will typically come at the cost of increased memory usage.

[TypeScript 7.1 Beta](https://devblogs.microsoft.com/typescript/announcing-typescript-7-1-beta/) · Daniel Rosenwasser · 2026-10-20

> Today we’re excited to announce the beta release of TypeScript 7.1!

[TypeScript 7.1 RC](https://devblogs.microsoft.com/typescript/announcing-typescript-7-1-rc/) · Daniel Rosenwasser · 2026-12-04

> TypeScript 7.1 now supports es2026 as a stable --target and --lib option.

> A snapshot is a version of all the projects and programs at a point in time.

> Beyond even better speed and memory usage, the release candidate improved upon functionality in the API, gave more powerful features and defaults for content mapper packages, and introduced a new --disableDynamicImportExtensionRewriting.

> Additionally, an experimental WebAssembly package has been published which makes it easier for TypeScript 7.1 to run in the browser and within WASI runtimes.

On 2026-12-16 the [npm registry](https://registry.npmjs.org/typescript/dist-tags) reported `latest` as 7.0.2 and `rc` as 7.1.1-rc. Both installed binaries reported these versions.

## Preview compatibility

[7.1 RC announcement](https://devblogs.microsoft.com/typescript/announcing-typescript-7-1-rc/) · 2026-12-04

> Only default imports can be written with import source.

> That said, make sure you don’t mix and match objects derived from one snapshot’s program, project, or checker.

> Stronger Checks When Using Distributive Type Parameters

The ES2026 library list includes `Math.sumPrecise()`, `Iterator.concat()` and `Array.fromAsync()`. The announcement labels WebAssembly support experimental. The [content mapper guide](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/content-mappers/Introduction.md) describes the plugin boundary.
