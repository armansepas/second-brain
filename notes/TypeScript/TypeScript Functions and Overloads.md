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

# TypeScript Functions and Overloads

> [!abstract] Job Board
> The same lookup accepts a single id or a list. Callers should know whether the result is a string or an array without inspecting it again.[^dec16]

## Connect call shapes to results

An overload signature advertises one supported call. The implementation must handle every advertised shape. For a shared return type prefer one union parameter. A callback parameter marked optional means the caller may omit that argument.[^dec16]

#level/mid **Try it** · Predict the result, then run `job.ts` using the [[_TypeScript#Run the examples|scratch commands]].

```ts
// These public declarations preserve the input and output pairing.
function title(id: string): string;
function title(id: string[]): string[];
function title(id: string | string[]) {
  return typeof id === "string" ? id.toUpperCase() : id.map(x => x.toUpperCase());
}
function link(this: {base: string}, id: string) { return this.base + id; }
console.log(title("qa"), title(["js"]).join(), link.call({base:"/"}, "j1"));
```

**Result** · The three values are QA, JS and /j1. A string-or-array variable matches neither individual overload until narrowed.[^dec16]

#level/senior The implementation signature is hidden from callers. Add a public union overload only if callers actually hold union inputs. A leading this parameter describes the receiver and disappears at runtime. Arrows capture their surrounding receiver, so use a regular function when the call supplies this.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `QA JS /j1`.
> Passing a conditional choice between a string and a string array produced TS2769. Narrow the input first.

## Check yourself

> [!question]- Which part of an overload contains executable code?
> Only the implementation has a body. The preceding signatures describe calls.

> [!question]- Does the TypeScript this parameter consume the first JavaScript argument?
> No. It describes the required receiver and is erased. Supply the receiver through the call form.

## Related

[[TypeScript Tuples and Rest Parameters]] · [[_TypeScript|TypeScript learning path]]

[^dec16]: [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 7 of 30
> [[TypeScript Assertion Functions|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Tuples and Rest Parameters|Next → Tuples and Rest Parameters]]
