---
type: concept
status: draft
sources: ["[[src 2026-12-16 typescript language and compiler]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [typescript, enriched, concept]
---

# TypeScript Decorators

> [!abstract] Job Board
> The job service needs a trace when a lookup runs. A method decorator receives the original method and information about its declaration. It can return a replacement.[^dec16]

## Wrap a method without losing its receiver

Keep the receiver, argument tuple and return value generic. Forward the dynamic receiver with call. Decorating a method and invoking the wrapper are separate moments. Log calls inside the replacement.[^dec16]

```mermaid
flowchart LR
  A["Class definition"] --> B["Decorator receives method"] --> C["Replacement installed"]
  C --> D["Instance call"] --> E["Trace"] --> F["Original with receiver"]
```
*Installation runs before any traced instance call.*[^dec16]

#level/mid **Try it** · Predict the result, then run `job.ts` using the [[_TypeScript#Run the examples|scratch commands]].

```ts
// Use standard decorator semantics without experimentalDecorators.
function trace<This, Args extends unknown[], R>(
  original: (this: This, ...args: Args) => R,
  context: ClassMethodDecoratorContext<This, (this: This, ...args: Args) => R>
) {
  return function(this: This, ...args: Args): R {
    console.log(String(context.name));
    return original.call(this, ...args);
  };
}
class Jobs {
  prefix = "job/";
  @trace link(id: string) { return this.prefix + id; }
}
console.log(new Jobs().link("j1"));
```

**Result** · The wrapper prints link and the original returns job/j1. The generic return also preserves a promise when the original method is asynchronous.[^dec16]

#level/senior Stacked decorators apply from the closest declaration outward. Wrapping a transformed method changes which code runs first at invocation. Standard decorators can register initialization work via addInitializer. Legacy experimentalDecorators has different calling conventions. Standard decorators do not support parameter decoration or emitDecoratorMetadata.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `link · job/j1`.

## Check yourself

> [!question]- Where should a per-request log go?
> Inside the returned wrapper so it runs on each call instead of once at class definition.

> [!question]- Can a legacy parameter decorator migrate unchanged to standard decorators?
> No. Standard decorators lack parameter decoration and legacy metadata emit. Reconsider the dependency before changing flags.

## Related

[[TypeScript Classes and Mixins]] · [[_TypeScript|TypeScript learning path]]

[^dec16]: [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 18 of 30
> [[TypeScript Classes and Mixins|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Enums and Namespaces|Next → Enums and Namespaces]]
