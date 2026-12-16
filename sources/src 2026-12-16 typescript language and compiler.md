---
type: source
status: draft
sources: []
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [typescript, enriched, source]
---

# TypeScript Language and Compiler

> [!abstract] Microsoft TypeScript · captured 2026-12-16
> Stable compiler 7.0.2 and preview 7.1.1-rc. The earlier [[src 2026-11-29 typescript docs]] used 7.0.2 with 7.1 beta. Stable is unchanged. The release candidate supersedes the beta for preview testing.

[TypeScript Website at 901a3821](https://github.com/microsoft/TypeScript-Website/tree/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en) by Microsoft and contributors. The complete English documentation and option sources are in `raw/2026-12-16 typescript-enrich/`. The site’s handbook release notes stop at 6.0. Use [[src 2026-12-16 typescript projects and releases#Compiler releases|the release announcements]] for 7.x behavior.

## Handbook evidence

- [Basics](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/handbook-v2/Basics.md) · “Most TypeScript-specific code gets erased away, and likewise, here our type annotations were completely erased.”
- [Everyday Types](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/handbook-v2/Everyday%20Types.md) · “Like a type annotation, type assertions are removed by the compiler and won't affect the runtime behavior of your code.”
- [Object Types](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/handbook-v2/Object%20Types.md) · “Object literals get special treatment and undergo _excess property checking_ when assigning them to other variables, or passing them as arguments.”
- [Object Types](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/handbook-v2/Object%20Types.md) · “This is also important given that array literals with `const` assertions will be inferred with `readonly` tuple types.”
- [Object Types](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/handbook-v2/Object%20Types.md) · “While it won't change any behavior at runtime, a property marked as `readonly` can't be written to during type-checking.”
- [More on Functions](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/handbook-v2/More%20on%20Functions.md) · “For example, these functions have errors because the implementation signature doesn't match the overloads in a correct way:”
- [More on Functions](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/handbook-v2/More%20on%20Functions.md) · “What people usually intend when writing `index?` as an optional parameter is that they want both of these calls to be legal:”
- [More on Functions](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/handbook-v2/More%20on%20Functions.md) · “This is similar to the `any` type, but is safer because it's not legal to do anything with an `unknown` value:”
- [Narrowing](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/handbook-v2/Narrowing.md) · “To define a user-defined type guard, we simply need to define a function whose return type is a _type predicate_:”
- [Narrowing](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/handbook-v2/Narrowing.md) · “In those cases, TypeScript will use a `never` type to represent a state which shouldn't exist.”
- [Type Inference](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/reference/Type%20Inference.md) · “This is known as "contextual typing". Contextual typing occurs when the type of an expression is implied by its location. For example:”
- [Generics](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/handbook-v2/Type%20Manipulation/Generics.md) · “However, variance annotations are allowed to be stricter (e.g. `in out` is valid if the actual variance is covariant).”
- [Generics](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/handbook-v2/Type%20Manipulation/Generics.md) · “- If a default type is specified and inference cannot choose a candidate, the default type is inferred.”
- [Type Compatibility](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/reference/Type%20Compatibility.md) · “TypeScript's structural type system was designed based on how JavaScript code is typically written.”
- [Type Compatibility](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/reference/Type%20Compatibility.md) · “This is unsound because a caller might end up being given a function that takes a more specialized type, but invokes the function with a less specialized type.”
- [Conditional Types](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/handbook-v2/Type%20Manipulation/Conditional%20Types.md) · “When conditional types act on a generic type, they become _distributive_ when given a union type.”
- [Conditional Types](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/handbook-v2/Type%20Manipulation/Conditional%20Types.md) · “To avoid that behavior, you can surround each side of the `extends` keyword with square brackets.”
- [Mapped Types](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/handbook-v2/Type%20Manipulation/Mapped%20Types.md) · “You can remove or add these modifiers by prefixing with `-` or `+`. If you don't add a prefix, then `+` is assumed.”
- [Mapped Types](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/handbook-v2/Type%20Manipulation/Mapped%20Types.md) · “In TypeScript 4.1 and onwards, you can re-map keys in mapped types with an `as` clause in a mapped type:”
- [Utility Types](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/reference/Utility%20Types.md) · “For overloaded functions, this will be the parameters of the _last_ signature; see Inferring Within Conditional Types.”
- [Utility Types](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/reference/Utility%20Types.md) · “Blocks inferences to the contained type. Other than blocking inferences, `NoInfer<Type>` is”
- [Template Literal Types](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/handbook-v2/Type%20Manipulation/Template%20Literal%20Types.md) · “For each interpolated position in the template literal, the unions are cross multiplied:”
- [Template Literal Types](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/handbook-v2/Type%20Manipulation/Template%20Literal%20Types.md) · “We generally recommend that people use ahead-of-time generation for large string unions, but this is useful in smaller cases.”
- [Classes](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/handbook-v2/Classes.md) · “Because `private` members aren't visible to derived classes, a derived class can't increase their visibility:”
- [Classes](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/handbook-v2/Classes.md) · “It's important to understand that an `implements` clause is only a check that the class can be treated as the interface type.”
- [Mixins](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/reference/Mixins.md) · “The class expression pattern creates singletons, so they can't be mapped at the type system to support different variable types.”
- [Enums](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/reference/Enums.md) · “Enums are real objects that exist at runtime.”
- [Namespaces and Modules](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/reference/Namespaces%20and%20Modules.md) · “Just like all global namespace pollution, it can be hard to identify component dependencies, especially in a large application.”
- [JSX](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/reference/JSX.md) · “> Note: You can also specify a catch-all string indexer on `JSX.IntrinsicElements` as follows:”
- [JSX](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/reference/JSX.md) · “Since the above syntax cannot be used in `.tsx` files, an alternate type assertion operator should be used: `as`.”
- [TypeScript 2.6](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/release-notes/TypeScript%202.6.md) · “Methods are excluded specifically to ensure generic classes and interfaces (such as `Array<T>`) continue to mostly relate covariantly.”
- [TypeScript 3.7](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/release-notes/TypeScript%203.7.md) · “For that reason, TypeScript 3.7 introduces a new concept called "assertion signatures" which model these assertion functions.”
- [TypeScript 3.9](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/release-notes/TypeScript%203.9.md) · “Unused '@ts-expect-error' directive.”
- [TypeScript 4.1](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/release-notes/TypeScript%204.1.md) · “But apart from being computationally intensive, these types can hit an internal recursion depth limit on sufficiently-complex inputs.”
- [TypeScript 4.9](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/release-notes/TypeScript%204.9.md) · “The new `satisfies` operator lets us validate that the type of an expression matches some type, without changing the resulting type of that expression.”
- [TypeScript 5.0](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/release-notes/TypeScript%205.0.md) · “This new decorators proposal is not compatible with `--emitDecoratorMetadata`, and it does not allow decorating parameters.”
- [TypeScript 5.0](https://github.com/microsoft/TypeScript-Website/blob/901a3821bed47ea8f2e5eaa749f3f4f381a05f42/packages/documentation/copy/en/release-notes/TypeScript%205.0.md) · “Note that the `const` modifier doesn't *reject* mutable values, and doesn't require immutable constraints.”
