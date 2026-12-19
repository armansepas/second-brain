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

# TypeScript Type Tests

> [!abstract] Job Board
> A refactor widens job status to string. All valid callers still work, so ordinary positive tests alone miss the regression.[^dec16]

## Test both sides of the contract

Keep one valid use and one deliberately invalid use next to the API. A ts-expect-error directive requires an error on the following line. An unused directive becomes a diagnostic if the bad call starts compiling.[^dec16]

#level/mid **Try it** · Predict the result, then run `job.ts` using the [[_TypeScript#Run the examples|scratch commands]].

```ts
// A positive assignment also checks the returned literal.
function keep<T extends "open" | "closed">(state: T): T { return state; }
const ok: "open" = keep("open");
if (false) {
  // @ts-expect-error draft is outside this public endpoint
  keep("draft");
}
console.log(ok);
```

**Result** · The valid call prints open. Widening the constraint to string leaves the negative directive unused. The invalid call is unreachable at runtime.[^dec16]

#level/senior An unrelated error on the same line can satisfy the directive. Isolate one reason for failure per line and first inspect the diagnostic without suppression. Keep type-only fixtures out of production execution. Check observable parsing and error behavior separately.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `open`.
> Widening the constraint to string made the directive unused (TS2578).

## Check yourself

> [!question]- Why include an invalid call in a test suite?
> A widened API can keep all valid uses working while accepting invalid inputs.

> [!question]- Why avoid executing negative type tests in the application?
> Suppressing a diagnostic does not remove the invalid call from emitted JavaScript. Use a separate no-emit suite or an unreachable test branch.

## Related

[[TypeScript Generics]] · [[_TypeScript|TypeScript learning path]]

[^dec16]: [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 16 of 30
> [[TypeScript Recursive Types|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Classes and Mixins|Next → Classes and Mixins]]
