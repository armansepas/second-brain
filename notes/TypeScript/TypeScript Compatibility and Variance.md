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

# TypeScript Compatibility and Variance

> [!abstract] Job Board
> A renderer that needs a salary cannot safely handle every job. Assignability asks whether a value satisfies the operations promised by its destination.[^dec16]

## Check the direction of a callback

A producer can return a richer job because its consumer only reads shared fields. A consumer of all jobs can stand in for a consumer of paid jobs. Reversing that substitution could pass an unpaid job into salary formatting.[^dec16]

```mermaid
flowchart LR
  A["Produces Paid"] -->|safe substitution| B["Produces Job"]
  C["Consumes Job"] -->|safe substitution| D["Consumes Paid"]
```
*Producers and function-property consumers accept substitutions in opposite directions.*[^dec16]

#level/mid **Try it** · Predict the result, then run `job.ts` using the [[_TypeScript#Run the examples|scratch commands]].

```ts
// A general renderer accepts the paid subtype.
type Job = { title: string };
type Paid = Job & { salary: number };
type Sink<in T> = { show: (job: T) => string };
const general: Sink<Job> = { show: j => j.title };
const paid: Sink<Paid> = general;
console.log(paid.show({title:"QA", salary:90}));
```

**Result** · QA prints. A paid-only implementation cannot safely serve an unrestricted Sink<Job>. The same reasoning applies to callback parameters registered in a shared event bus.[^dec16]

#level/senior Under strictFunctionTypes, function properties check parameter types contravariantly. Methods retain a bivariant exception. Prefer function properties when rejecting narrow handlers matters. Use in, out or in out annotations only when they match the actual type structure. They affect instantiation comparisons and cannot force unrelated structural comparisons.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `QA`.
> Assigning `paid` back to a variable typed `Sink<Job>` failed with TS2322.

## Check yourself

> [!question]- Can a producer of paid jobs substitute for one producing jobs?
> Yes. Every paid job supplies the requested base shape. This is covariance of the result.

> [!question]- Can an out annotation force arbitrary structurally different types to compare covariantly?
> No. Annotations participate in instantiation comparisons. They must reflect actual use and cannot rewrite structural behavior.

## Related

[[TypeScript Functions and Overloads]] · [[_TypeScript|TypeScript learning path]]

[^dec16]: [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 10 of 30
> [[TypeScript Generics|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript satisfies and as const|Next → satisfies and as const]]
