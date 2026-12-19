---
type: concept
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, concept]
---

# JavaScript Search Trees and Tries

> [!abstract] Job feed
> Suggest titles as the user types. Share common prefixes in a trie and keep a terminal flag so a word may also start another word.

## Design and behavior

**What does a trie edge represent?** Each edge consumes the next symbol of a key. All descendants share the path prefix.

A binary search tree stores ordered keys with smaller keys on the left and greater ones on the right under a distinct-key policy. Search follows a single path of height h. Balancing controls h. Sorted insertion can turn a plain tree into a chain.

A trie consumes a key one symbol at a time. Each traversed edge extends the represented prefix by one code point. Induction on prefix length proves that the reached subtree contains exactly the completions. A missing edge proves there is no match. Expected O(p) lookup for p symbols plus subtree traversal and output costs, assuming typical Map access.[^lab]

### Why can an ordinary search tree take linear time? #level/mid

Sorted inserts into an unbalanced tree can create a single chain. Search time depends on height.[^lab]

```mermaid
flowchart LR
  A["Prefix"] --> B["Follow edges"] --> C["Completions"]
```
*Prefix → Follow edges → Completions in the example below.*[^lab]

Use `src/trie.mjs` for this isolated job-feed exercise. Run `node src/trie.mjs`.

> [!example]- Full implementation and assertions
> ```js
> import assert from "node:assert/strict"
> class Trie {
>   /** @type {Map<string,Trie>} */ children=new Map()
>   end=false
>   add(word="") {
>     /** @type {Trie} */ let cur=this
>     for (const ch of word)
>       cur=cur.children.getOrInsertComputed(ch,()=>new Trie())
>     cur.end=true
>   }
>   /** @returns {string[]} */
>   suggest(prefix="") {
>     /** @type {Trie|undefined} */ let node=this
>     for (const ch of prefix) node=node?.children.get(ch)
>     if (!node) return []
>     /** @param {Trie} n @param {string} s @returns {string[]} */
>     function walk(n,s) {
>       const out=n.end?[s]:[]
>       for (const [ch,child] of n.children) out.push(...walk(child,s+ch))
>       return out
>     }
>     return walk(node,prefix)
>   }
> }
> const t=new Trie()
> for (const word of ["go","golang","js"]) t.add(word)
> assert.deepEqual(t.suggest("go"),["go","golang"])
> assert.deepEqual(t.suggest("x"),[])
> ```

### What can break #level/senior

**Does finding the prefix finish autocomplete?** The matching subtree can contain the entire dictionary. Limit traversal or cache ranked suggestions for frequently used prefixes.[^lab]

**Why avoid recursive trie autocomplete that spreads child results into an array?** Recursive traversal consumes stack depth, copies intermediate arrays and spreads children into function arguments. Stream results with an explicit stack and stop at the display limit.[^lab]

### Try it before reading the answer

Remove the terminal flag and insert go and golang.

> [!example]- One way to check your solution
> The path to go is shared. Without a terminal marker you cannot tell whether go is a complete word or only a prefix.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- What does a trie edge represent?
> Each edge consumes the next symbol of a key. All descendants share the path prefix.

> [!question]- Does finding the prefix finish autocomplete?
> The matching subtree can contain the entire dictionary. Limit traversal or cache ranked suggestions for frequently used prefixes.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Heaps and Top K]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript algorithms]] — Algorithms · MIT 6.006 lectures 6–7 and NIST trie via [[Programming Fundamentals Trees, Heaps and Tries]]. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 40 of 62
> [[JavaScript Heaps and Top K|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Graph Traversal and Shortest Paths|Next → Graph Traversal and Shortest Paths]]
