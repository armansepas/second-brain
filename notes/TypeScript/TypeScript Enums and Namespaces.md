---
type: concept
status: draft
sources: ["[[src 2026-12-16 typescript projects and releases]]", "[[src 2026-12-16 typescript projects and releases]]", "[[src 2026-12-16 typescript language and compiler]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [typescript, enriched, concept]
---

# TypeScript Enums and Namespaces

> [!abstract] Job Board
> Job statuses appear both in stored data and in a dropdown. A union describes legal strings at compile time. A normal enum also supplies a runtime object.[^dec16]

## Choose a runtime representation

Numeric enum members normally receive reverse mappings from values to names. String members keep readable values and lack that reverse mapping. A namespace can group runtime functions alongside related declarations. Prefer module exports for file boundaries.[^dec16]

#level/mid **Try it** · Predict the result, then run `job.ts` using the [[_TypeScript#Run the examples|scratch commands]].

```ts
// Compare reverse lookup with a string-valued status.
enum Step { Draft, Open }
enum State { Open = "open", Closed = "closed" }
namespace Badge {
  export function label(s: State) { return s.toUpperCase(); }
}
const states = { Open: "open", Closed: "closed" } as const;
type Status = typeof states[keyof typeof states];
const value: Status = states.Open;
console.log(Step[1], Badge.label(State.Open), value);
```

**Result** · The output is Open OPEN open. Compile with normal emit. For an erasure-only environment keep the object and move label into an exported function.[^dec16]

#level/senior Under erasableSyntaxOnly a regular enum and a namespace with executable members require changes. An as const object plus an indexed value union keeps a runtime lookup in ordinary JavaScript. Avoid publishing ambient const enums when clients could inline values from a different version.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `Open OPEN open`.
> Enabling `--erasableSyntaxOnly` raised TS1294 on both enums and the namespace.

## Check yourself

> [!question]- What does a numeric enum reverse map return?
> The corresponding member name for a numeric value. String enum members lack that automatic reverse map.

> [!question]- What is a version risk of published ambient const enums?
> A consumer may inline a value from one release and run against another with different member values.

## Related

[[TypeScript Modules]] · [[_TypeScript|TypeScript learning path]]

[^dec16]: [[src 2026-12-16 typescript projects and releases]] · [[src 2026-12-16 typescript projects and releases]] · [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 19 of 30
> [[TypeScript Decorators|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript JSX and Component Props|Next → JSX and Component Props]]
