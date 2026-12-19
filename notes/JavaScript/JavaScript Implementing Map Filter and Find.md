---
type: concept
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, concept]
---

# JavaScript Implementing Map Filter and Find

> [!abstract] Job feed
> A team replaces a pipeline with one loop and changes the outcome on sparse inputs. Implement three traversal policies side by side.

## Design and behavior

**Where should a mapped value be written?** Write at the same source index. Appending each result would compact the input when holes exist.

First define a deliberately narrow contract. Use ordinary numeric arrays and pure callbacks. Skip absent positions for map and filter. For find, read every position until the predicate succeeds, including absent ones. The implementations snapshot the upper bound, so appended values do not extend the pass.

Map preserves input indices. Filter writes a dense prefix of survivors. Find exits as soon as the first matching position is reached. Each performs at most n callbacks with constant-time indexed access. Map and filter can allocate O(n) output slots. Find keeps constant extra state.

Native methods also support an optional thisArg and pass the source as a third callback argument. Generic array-like inputs, species constructors, callback validation and observable property operations require more work than this exercise. Compare with [[JavaScript Implementing Array Methods]] for reduce.[^lab]

### What separates find from a full filter pass? #level/mid

find stops at the first match and returns that value. filter finishes the traversal and builds a collection of all matches.[^lab]

```mermaid
flowchart LR
  A["Input indices"] --> B["Callback"] --> C["Output positions"]
```
*Input indices → Callback → Output positions in the example below.*[^lab]

Use `src/traverse.mjs` for this isolated job-feed exercise. Run `node src/traverse.mjs`.

> [!example]- Full implementation and assertions
> ```js
> import assert from "node:assert/strict"
> /** @param {number[]} xs @param {(x:number,i:number)=>number} fn */
> function project(xs,fn) {
>   const result=Array(xs.length)
>   for(let i=0,n=xs.length;i<n;i++)
>     if(i in xs) result[i]=fn(xs[i],i) // keep holes
>   return result
> }
> /** @param {number[]} xs @param {(x:number,i:number)=>boolean} test */
> function select(xs,test) {
>   const out=[]
>   for(let i=0,n=xs.length;i<n;i++)
>     if(i in xs && test(xs[i],i)) out.push(xs[i])
>   return out
> }
> /** @param {number[]} xs @param {(x:number|undefined,i:number)=>boolean} test */
> function firstMatch(xs,test) {
>   for(let i=0,n=xs.length;i<n;i++) {
>     const value=xs[i]
>     if(test(value,i)) return value
>   }
>   return undefined
> }
> const sparse=Array(4)
> sparse[1]=3; sparse[3]=0
> assert.deepEqual(project(sparse,x=>x*2),sparse.map(x=>x*2))
> assert.deepEqual(select(sparse,x=>x>=0),[3,0])
> let visits=0
> assert.equal(firstMatch(sparse,x=>{visits++;return x===3}),3)
> assert.equal(visits,2)
> ```

### What can break #level/senior

**Why can a missing position matter to a predicate?** find reads every position until a match. An absent property can produce undefined and satisfy the predicate. Check findIndex if the matching index matters.[^lab]

**Can you fuse map followed by filter without changing observable behavior?** Fusion interleaves callbacks that originally ran in separate passes. Side effects, index expectations and inspection of the intermediate array can change the result. Establish purity and the callback contract first.[^lab]

### Try it before reading the answer

Make select robust to a predicate that changes xs[i] during the callback.

> [!example]- One way to check your solution
> Read the visited value once before calling test. Push that saved value on success. Native filter uses the value it read before the callback.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- Where should a mapped value be written?
> Write at the same source index. Appending each result would compact the input when holes exist.

> [!question]- Why can a missing position matter to a predicate?
> find reads every position until a match. An absent property can produce undefined and satisfy the predicate. Check findIndex if the matching index matters.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Vitest and Native Testing]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN Array.prototype.map, filter, find and indexed collection semantics. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 16 of 62
> [[JavaScript Array Method Selection|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Implementing Array Methods|Next → Implementing Array Methods]]
