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

# TypeScript Tuples and Rest Parameters

> [!abstract] Job Board
> A search takes a query followed by an optional page number. A union array would also allow the number first.[^dec16]

## Keep each argument in its position

A tuple records the type at each position. Labels document roles and optional slots admit shorter calls. A rest parameter can collect a tuple and spreading it restores the original call shape.[^dec16]

#level/mid **Try it** · Predict the result, then run `job.ts` using the [[_TypeScript#Run the examples|scratch commands]].

```ts
// Preserve the caller’s trailing arguments.
type Search = [query: string, page?: number];
function search(...[query,page = 1]: Search) { return query + "/" + page; }
function prefix<T extends readonly unknown[]>(args: T): readonly ["jobs", ...T] {
  return ["jobs", ...args];
}
const input = ["qa", 2] as const;
console.log(search(...input), search("ts"), prefix(input).join("/"));
```

**Result** · The outputs are qa/2, ts/1 and jobs/qa/2. The prefix retains the original literal positions.[^dec16]

#level/senior A variadic tuple can preserve a prefix or suffix when wrapping a function. Accept readonly tuples for inputs that the implementation only reads. Mutable tuples can still be pushed to at runtime, so a length assumption needs care across mutation.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `qa/2 ts/1 jobs/qa/2`.

## Check yourself

> [!question]- Do tuple labels become object keys?
> No. They document positions. Runtime access still uses indexes.

> [!question]- Why prefer a readonly tuple at an input boundary?
> It accepts const tuples and prevents mutation through that reference. It cannot guarantee other aliases never mutate.

## Related

[[TypeScript Functions and Overloads]] · [[_TypeScript|TypeScript learning path]]

[^dec16]: [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 8 of 30
> [[TypeScript Functions and Overloads|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Generics|Next → Generics]]
