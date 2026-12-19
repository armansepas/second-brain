---
type: concept
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-11-29 javascript docs]]"]
created: 2026-11-29
updated: 2026-12-15
verified:
review_after: 2028-11-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid, senior]
aliases: [this, this binding, bind call apply, arrow functions and this, lost this]
tags: [enriched, javascript, language]
---

# JavaScript this Keyword

> [!abstract] In one breath
> `this` is a hidden parameter set by **how a function is called**, not where it was written: `obj.method()` makes `this` be `obj`, and a bare `fn()` makes it `undefined` in modules. **Arrow functions** have no `this` of their own; they use the one around them. Most `this` bugs are a method passed somewhere as a plain function.

## The story

Each job card in the feed has a **Save** button. You wire it up with `button.addEventListener("click", savedJobs.add)`.
Clicking throws `Cannot read properties of undefined` or quietly writes to the button element. `savedJobs.add` was handed over as a bare function, and the caller (the DOM) decides what `this` is.

## The picture

```mermaid
flowchart TD
  CALL["How is the function called?"] --> AR{"arrow function?"}
  AR -->|"yes"| OUT["this = the this of the code around it<br/>(bind/call can't change it)"]
  AR -->|"no"| NEW{"new Fn()?"}
  NEW -->|"yes"| INST["this = the new object"]
  NEW -->|"no"| EXP{"fn.call(x) / fn.apply(x)<br/>or a bind(x) copy?"}
  EXP -->|"yes"| X["this = x"]
  EXP -->|"no"| DOT{"obj.fn()?"}
  DOT -->|"yes"| OBJ["this = obj"]
  DOT -->|"no, bare fn()"| UND["this = undefined (strict / modules)<br/>globalThis (sloppy scripts)"]
```
*Decide `this` at the call site, top to bottom. Classes and modules are always strict, so the last box is `undefined` in modern code.*[^1]

## How it works

### 1. Method call: `this` is the thing before the dot
"The value of `this` in JavaScript depends on how a function is invoked (runtime binding), not how it is defined."[^1]
```js
const savedJobs = {
  ids: [],
  add(id) { this.ids.push(id); return this.ids.length },
}
savedJobs.add("j1")          // 1: this === savedJobs

const add = savedJobs.add    // detached: just a function now
add("j2")                    // TypeError: Cannot read properties of undefined (reading 'ids')
```
In a module, a bare call gets `this === undefined`. In an old non-module script it would be `globalThis`, which hides the bug until much later.[^1]

### 2. Fixing it: `bind`, `call`, or an arrow
| Fix | What it does | Use when |
|---|---|---|
| `fn.bind(obj)` | returns a new function with `this` locked to `obj` | handing a method to someone else |
| `fn.call(obj, a, b)` | calls once with `this = obj` | rare, mostly in library code |
| `(e) => obj.add(e)` | an arrow wrapper that calls it as a method | the everyday fix in UI code |

**In the job feed:**
```js
saveButton.addEventListener("click", () => savedJobs.add(job.id))   // a method call again, so `this` is right
saveButton.addEventListener("click", savedJobs.add.bind(savedJobs)) // also works, but it receives the Event, not an id
```
A plain `function` used as a DOM listener gets `this` set to the element the listener is on (the same as `event.currentTarget`).[^1]

### 3. Arrow functions borrow `this`
Arrows have no `this` binding of their own, so they use the surrounding one. `bind()`, `call()` and `apply()` can't change it.[^1]
That's what you want for callbacks *inside* a method:
```js
// fetchOk(): any function that returns a promise, e.g. a POST to /saved-jobs
const feed = {
  saved: [],
  saveLater(id) {
    return fetchOk().then(() => { this.saved.push(id) })   // arrow: `this` is still `feed`
  },
  saveLaterBroken(id) {
    return fetchOk().then(function () { this.saved.push(id) })  // TypeError: this is undefined
  },
}
```
And it's what you **don't** want for a method itself:
```js
const o = { name: "feed", get: () => this }   // `this` is the module's this: undefined
o.get()                                        // undefined, not o
```

### 4. Class fields with arrows: a bound method per instance
```js
class SavedJobs {
  #ids = new Set()
  toggle = (id) => {                  // arrow in a field: `this` is the instance, forever
    this.#ids.has(id) ? this.#ids.delete(id) : this.#ids.add(id)
    return this.#ids.size
  }
  add(id) { this.#ids.add(id) }       // normal method: shared on the prototype
}
const { toggle, add } = new SavedJobs()
toggle("j1")   // 1: works detached
add("j2")      // TypeError: Cannot read properties of undefined (reading '#ids')
```
The trade-off: every instance gets its own copy of `toggle`, while `add` exists once on the prototype. Use arrow fields for methods you pass as callbacks.

## Gotchas

> [!warning] Top-level `this` differs by file type
> In an ES module it's `undefined`. In a classic browser script it's `globalThis` (`window`). In a Node CommonJS file it's `module.exports`.[^1]

> [!warning] Array callbacks lose `this` too
> `jobs.filter(this.matches)` calls `matches` bare. Use `jobs.filter((j) => this.matches(j))`, or pass the optional `thisArg`: `jobs.filter(fn, this)`.[^1]

## Review exercise

A job counter works as a method but fails when passed to a scheduler. Decide who owns the receiver.[^lab]

**What determines this in a normal method call?** The call expression supplies the receiver. Extracting the function loses that relationship.

Use call for positional arguments, apply for a list and bind when the function must travel. An arrow inside a method can read the enclosing receiver.[^lab]

### Can call redirect a bound callback? #level/mid

Calling a bound method with call uses the original bound receiver. Bound arguments precede new arguments.[^lab]

```mermaid
flowchart LR
  A["Method"] --> B["Bind once"] --> C["Callback"]
```
*Method → Bind once → Callback in the example below.*[^lab]

Use `src/receiver.mjs` for this isolated job-feed exercise. Run `node src/receiver.mjs`.

```js
import assert from "node:assert/strict"
const stats = { count:0, add(n=1){ this.count+=n } }
const increment = stats.add.bind(stats,2)
increment.call({count:50}) // the original binding wins
assert.equal(stats.count,2)
stats.add.apply(stats,[3])
assert.equal(stats.count,5)
```

### What can break #level/senior

**Why can binding during cleanup leak listeners?** Each bind creates a new wrapper. Passing another wrapper to removeEventListener leaves the original registration active.[^lab]

**Does new respect a bound receiver?** When the target is constructible, construction supplies the new instance as receiver. Bound arguments still apply and binding cannot make an arrow constructible.[^lab]

### Try it before reading the answer

Bind the increment twice and compare identities.

> [!example]- One way to check your solution
> The two wrappers differ. Keep one wrapper if you will unregister it.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- `const f = obj.method; f()`. What is `this` inside, in a module?
> `undefined`. The call has no dot, and modules are strict.

> [!question]- Why does an arrow callback inside a method "just work"?
> It has no own `this`, so it uses the method's `this`, which is the object.

> [!question]- Why not write every method as an arrow?
> Object-literal arrow "methods" don't get the object as `this`, and arrow class fields make a new function per instance.

> [!ai] Verified (2026-11-29, Node 24.22.3 and 26.13.1)
> Every result shown, including all three `TypeError` messages, was produced by running the snippets as ES modules. Listener `this` was checked with Node's `EventTarget`, which follows the same rule as the DOM.

## Related

[[JavaScript Scope and Closures]] · [[JavaScript Prototypes and Classes]] · [[JavaScript Promises and Async Await]] · [[_Web Platform|Web Platform]] (DOM events)

[^1]: [[src 2026-11-29 javascript docs]]: MDN, this (function context, callbacks, arrow functions, class context, global context, bind, DOM event handlers)

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN Function bind, call, apply and arrow functions. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 4 of 62
> [[JavaScript Scope and Closures|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Prototypes and Classes|Next → Prototypes and Classes]]
