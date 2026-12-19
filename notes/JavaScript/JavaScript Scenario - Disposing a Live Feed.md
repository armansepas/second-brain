---
type: scenario
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
level: senior
uses: ["[[JavaScript Scope and Closures]]", "[[JavaScript Memory and Resource Lifetimes]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, scenario]
---

# JavaScript Scenario - Disposing a Live Feed

> [!abstract] Your task
> Repeated navigation multiplies event handlers. Closing one panel must leave its neighbor subscribed.

## Clarify the contract

Who owns cleanup? Each panel owns its own subscriptions, including callbacks registered during setup.

Try it in `src/dispose.mjs` before opening the solution. Run `node src/dispose.mjs`. Write a failing assertion first.

## Options #level/mid

Named callbacks support individual removal. A shared AbortController per panel can release a group of signal-aware registrations together.[^1]

## Build and test #level/senior

Create a controller on mount and expose an idempotent disposer. Exercise two mounts and repeated disposal.[^1]

> [!example]- Compare your implementation
> ```js
> import assert from "node:assert/strict"
> const bus=new EventTarget()
> let updates=0
> function mount() {
>   const owner=new AbortController()
>   bus.addEventListener("refresh",()=>updates++,{signal:owner.signal})
>   return ()=>owner.abort()
> }
> const a=mount(),b=mount()
> a();a()
> bus.dispatchEvent(new Event("refresh"))
> assert.equal(updates,1)
> b()
> bus.dispatchEvent(new Event("refresh"))
> assert.equal(updates,1)
> ```

## Code review

One process-wide controller would detach unrelated panels. Timers and other resources without signal support still need explicit release.

## Say it in 30 seconds

Each panel owns its own subscriptions, including callbacks registered during setup. Create a controller on mount and expose an idempotent disposer. Exercise two mounts and repeated disposal.

## Check yourself

> [!question]- Why does event cleanup fail to prove a panel is collectible?
> A cache, timer or pending continuation may still reference it. Assert listener behavior separately from a retaining-path inspection.

> [!question]- Which assumption would change your design?
> Named callbacks support individual removal. A shared AbortController per panel can release a group of signal-aware registrations together.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Related

[[JavaScript Scope and Closures]] · [[JavaScript Memory and Resource Lifetimes]] · [[_JavaScript|JavaScript]]

[^1]: [[JavaScript Scope and Closures]] and [[JavaScript Memory and Resource Lifetimes]] for the underlying behavior. [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript algorithms]] · [[src 2026-12-15 javascript libraries]].

> [!lesson-nav] JavaScript · 61 of 62
> [[JavaScript Scenario - Expiring an Interview Deadline|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Capstone - Searchable Job Feed|Next → Capstone - Searchable Job Feed]]
