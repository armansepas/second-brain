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

# TypeScript Recursive Types

> [!abstract] Job Board
> A feed groups jobs inside folders of arbitrary depth. A recursive data type points back to itself, while a recursive conditional repeatedly transforms an input type.[^dec16]

## Stop at the domain boundary

A leaf gives the recursion a stopping case. For nested readonly arrays, infer the element and recurse until the value stops matching an array. Use a smaller input on every step.[^dec16]

```mermaid
flowchart LR
  A["Pages"] --> B["One page"] --> C["Job"]
  C --> D["Stop at the first non-array type"]
```
*Each inference step strips one array layer from the type.*[^dec16]

#level/mid **Try it** · Predict the result, then run `job.ts` using the [[_TypeScript#Run the examples|scratch commands]].

```ts
// Unwrap array layers but keep the job itself.
type Leaf<T> = T extends readonly (infer U)[] ? Leaf<U> : T;
const pages = [ [{id:"j1"}], [{id:"j2"}] ] as const;
type Job = Leaf<typeof pages>;
function label(job: Job) { return job.id; }
console.log(label(pages[0][0]));
```

**Result** · The leaf retains a union of literal job records. Flattening a type leaves the nested runtime array unchanged.[^dec16]

#level/senior The checker has an instantiation depth limit. A recursive type cannot enforce that a runtime graph is acyclic. For untrusted graphs track visited identities or impose a traversal limit. For a public type transformation specify which objects count as leaves before descending.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `j1`.

## Check yourself

> [!question]- Why test readonly arrays in the condition?
> Const tuples satisfy the readonly shape. A mutable-array constraint can miss those inputs.

> [!question]- Can a recursive tree type guarantee a traversal terminates?
> No. Runtime references can form cycles. Track visited identities or enforce a depth budget for untrusted graphs.

## Related

[[TypeScript Template Literal Types]] · [[_TypeScript|TypeScript learning path]]

[^dec16]: [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 15 of 30
> [[TypeScript Template Literal Types|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Type Tests|Next → Type Tests]]
