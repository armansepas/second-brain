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

# JavaScript Proxy and Reflect

> [!abstract] Job feed
> A diagnostics view wants to record which fields a ranking rule reads. Intercept access without editing every rule.

## Design and behavior

**Is a proxy with an empty handler identical to its target?** Most operations forward to the target. The proxy still has a distinct identity.

A proxy routes operations to handler methods called traps. get reads, set writes, has handles in, ownKeys lists keys and deleteProperty handles deletion. apply and construct intercept calls and construction on suitable targets. Reflect offers matching operations with explicit arguments.

Use a proxy when the interface genuinely needs transparent interception. An explicit function is easier to test when there is only one operation. Proxy.revocable lets an owner invalidate a temporary view.[^lab]

### Why pass the receiver to Reflect.get? #level/mid

The receiver becomes this for an accessor. Passing it through preserves nested interception.[^lab]

```mermaid
flowchart LR
  A["Property read"] --> B["Trap"] --> C["Forward"]
```
*Property read → Trap → Forward in the example below.*[^lab]

Use `src/proxy.mjs` for this isolated job-feed exercise. Run `node src/proxy.mjs`.

```js
import assert from "node:assert/strict"
const seen = new Set()
const job = {title:"JS",get label(){return this.title}}
const view = new Proxy(job,{
  get(target,key,receiver){
    seen.add(key)
    return Reflect.get(target,key,receiver) // keep getter on the proxy
  }
})
assert.equal(view.label,"JS")
assert.deepEqual([...seen],["label","title"])
```

### What can break #level/senior

**Can a trap lie about every field?** Proxy invariants protect the target. Returning a different value for a fixed non-writable, non-configurable own data property throws TypeError.[^lab]

**Why can a proxy break a private getter?** Private fields belong to the branded target. A getter running with the proxy as receiver can fail the private check. Explicit adapters can preserve the intended receiver.[^lab]

### Try it before reading the answer

Forward with target[key] instead. Which access disappears?

> [!example]- One way to check your solution
> The getter runs with the target as this, so its nested title read bypasses the proxy.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- Is a proxy with an empty handler identical to its target?
> Most operations forward to the target. The proxy still has a distinct identity.

> [!question]- Can a trap lie about every field?
> Proxy invariants protect the target. Returning a different value for a fixed non-writable, non-configurable own data property throws TypeError.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Property Descriptors and Symbols]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN metaprogramming, Proxy traps and Reflect. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 23 of 62
> [[JavaScript Property Descriptors and Symbols|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Internationalization|Next → Internationalization]]
