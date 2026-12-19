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

# TypeScript Assertion Functions

> [!abstract] Job Board
> A route can omit the job id. The detail loader needs a usable string before calling any methods.[^dec16]

## Require a usable identifier

A predicate returns a boolean for branching. A function with an asserts signature promises that every normal return establishes its condition. Throw on failure when execution cannot continue.[^dec16]

#level/mid **Try it** · Predict the result, then run `job.ts` using the [[_TypeScript#Run the examples|scratch commands]].

```ts
// A declaration makes the assertion signature explicit.
function requireId(x: unknown): asserts x is string {
  if (typeof x !== "string" || !x.trim()) throw new Error("bad id");
}
function path(id: unknown) {
  requireId(id);
  return "/jobs/" + id.trim();
}
console.log(path(" j1 "));
try { path(" "); } catch { console.log("rejected"); }
```

**Result** · The first call produces /jobs/j1. A blank string takes the error path. The type string alone still cannot express the nonblank rule.[^dec16]

#level/senior The compiler trusts the signature even if the implementation forgets a branch. Test missing, empty, wrong-type and valid inputs. Use asserts condition for a general invariant and asserts x is T to narrow one parameter. Reserve the latter for a check that really establishes T.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `/jobs/j1 · rejected`.
> Removing the assertion made the trim call fail with TS18046.

## Check yourself

> [!question]- When is a boolean predicate a better fit?
> Use one when both valid and invalid inputs have useful branches and neither should throw.

> [!question]- Does asserting string prove that a job id is nonblank to every caller?
> The runtime check can enforce it locally, but the resulting string type also admits empty text elsewhere.

## Related

[[TypeScript Unknown Input and Validation]] · [[_TypeScript|TypeScript learning path]]

[^dec16]: [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 6 of 30
> [[TypeScript Unknown Input and Validation|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Functions and Overloads|Next → Functions and Overloads]]
