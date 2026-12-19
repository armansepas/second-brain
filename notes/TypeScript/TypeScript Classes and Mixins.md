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

# TypeScript Classes and Mixins

> [!abstract] Job Board
> A card has a title and can be saved. A class supplies the constructor and instance behavior. A mixin takes a constructor and returns a subclass with another capability.[^dec16]

## Compose a saved job

An implements clause checks the resulting instance shape without adding methods or typing an unannotated method parameter. Extend a base when there is one shared identity. A constrained mixin can require a particular base capability and reuse it across several classes.[^dec16]

#level/mid **Try it** · Predict the result, then run `job.ts` using the [[_TypeScript#Run the examples|scratch commands]].

```ts
// Build a new class and keep state per instance.
class Card {
  title: string;
  constructor(title: string) { this.title = title; }
}
type Constructor = new (...args: any[]) => Card;
function Saveable<T extends Constructor>(Base: T) {
  return class extends Base {
    #saved = false;
    save() { this.#saved = true; }
    get saved() { return this.#saved; }
  };
}
const SavedCard = Saveable(Card);
const first = new SavedCard("QA");
first.save();
console.log(first.saved, new SavedCard("TS").saved);
```

**Result** · Only the first instance changes. The constructor constraint describes a class that can construct a Card. The argument list stays open for subclasses with other parameters.[^dec16]

#level/senior The TypeScript private modifier restricts checked access. JavaScript # fields also enforce privacy at runtime. Mixins built with class expressions can use # fields where TypeScript private and protected mixin members are restricted. When several mixins depend on order, explicit delegation can make control flow easier to trace.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `true false`.

## Check yourself

> [!question]- What does a mixin return in this pattern?
> A new subclass extending the supplied constructor with additional instance behavior.

> [!question]- When would you replace stacked mixins with explicit delegates?
> When behavior depends on subtle application order or hidden dependencies. Named collaborators make calls and ownership easier to test.

## Related

[[TypeScript Compatibility and Variance]] · [[_TypeScript|TypeScript learning path]]

[^dec16]: [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 17 of 30
> [[TypeScript Type Tests|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Decorators|Next → Decorators]]
