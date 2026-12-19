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
aliases: [prototype chain, prototypes, classes, class fields, private fields, "#private", extends super, static blocks, inheritance]
tags: [enriched, javascript, language]
---

# JavaScript Prototypes and Classes

> [!abstract] In one breath
> Every object has a hidden link to another object, its **prototype**. When a property isn't found on the object, JavaScript looks along that **prototype chain**. `class` is clean syntax over the same mechanism, and it adds real **private fields** (`#salaryMax`) and static members.

## The story

The feed turns raw JSON into job objects with behaviour: `job.salaryRange` for the card, `job.matches("react")` for skill search.
Four jobs each need these methods, but you don't want four copies of each function. You also want to hide `salaryMax` behind a formatted getter, so nobody renders a raw `0` as a salary.
A `Job` class gives one shared copy of each method (on the prototype) and truly private fields.

## The picture

```mermaid
flowchart TB
  I["featured<br/>own: id, title, featuredUntil<br/>private: #salaryMax"] -->|"[[Prototype]]"| FP["FeaturedJob.prototype<br/>matches() override"]
  FP -->|"[[Prototype]]"| JP["Job.prototype<br/>matches(), salaryRange getter"]
  JP -->|"[[Prototype]]"| OP["Object.prototype<br/>toString(), hasOwnProperty()…"]
  OP -->|"[[Prototype]]"| N["null<br/>end of the chain"]
```
*`featured.matches("node")` checks the object, then each prototype in turn, and stops at the first hit. `null` ends the chain.*[^1]

## How it works

### 1. The prototype chain
"JavaScript objects are dynamic 'bags' of properties (referred to as own properties). JavaScript objects have a link to a prototype object." A lookup walks the chain "until either a property with a matching name is found or the end of the prototype chain is reached."[^1]

**Pattern**
```js
const proto = { greet() { return "hi " + this.name } }
const o = Object.create(proto)   // o's prototype is proto
o.name = "Ada"
o.greet()                         // "hi Ada": found on proto, `this` is still o
Object.getPrototypeOf(o) === proto   // true
```
An own property with the same name **shadows** the prototype's one. Delete it, and the prototype's version is visible again.[^1]

### 2. A class is a function plus a prototype
"Classes are a template for creating objects. … Classes in JS are built on prototypes but also have some syntax and semantics that are unique to classes."[^2]
```js
typeof Job                                        // "function"
Object.getPrototypeOf(job) === Job.prototype      // true
Object.hasOwn(job, "matches")                     // false: it lives on Job.prototype, once
```
Class-only rules: the body is always **strict mode**, a class must be called with `new` (else `TypeError`), and the name is in the TDZ until its line runs.[^2]

### 3. The job model
**In the job feed** (`src/job.js`: the one place that knows what a job *is*; `api.js` and the UI import it)
```js
export class Job {
  static #count = 0                      // private static: shared by the class
  #salaryMax                             // private field: invisible outside the class body

  constructor({ id, title, seniority, salaryMin, salaryMax, tags = [] }) {
    Object.assign(this, { id, title, seniority, salaryMin, tags })  // public own properties
    this.#salaryMax = salaryMax
    Job.#count += 1
  }

  get salaryRange() {                    // getter: read as job.salaryRange, computed each time
    return this.#salaryMax ? `${this.salaryMin}–${this.#salaryMax}` : "TBD"
  }

  matches(skill) { return this.tags.includes(skill) }   // on Job.prototype

  static fromJSON(raw) { return new Job(raw) }          // on Job itself, not on instances
  static isJob(value) { return #salaryMax in value }   // brand check (ES2022)
}

const job = Job.fromJSON(jobs[0])
job.salaryRange        // "60000–75000"
Object.keys(job)       // ["id", "title", "seniority", "salaryMin", "tags"]: private fields don't show
JSON.stringify(job)    // no salaryMax either
```

### 4. Private means private
`#salaryMax` is not a property name, it's a separate kind of slot.
- Writing `job.#salaryMax` outside the class is a **SyntaxError** at parse time.
- Reading a private field from an object that doesn't have it throws a **TypeError**, instead of returning `undefined`.[^3]
- `#salaryMax in value` asks "was this object built by `Job`?" without throwing. A spread copy `{ ...job }` fails that check.[^3]

| Hide data with… | Truly private? | Notes |
|---|---|---|
| `#field` | yes | class only; the modern choice |
| closure variable | yes | see [[JavaScript Scope and Closures]] |
| `_field` naming | no | a convention anyone can ignore |
| TypeScript `private` | no, at runtime | erased by the compiler, see [[_TypeScript|TypeScript]] |

### 5. Inheritance with `extends` and `super`
```js
export class FeaturedJob extends Job {
  constructor(raw, { until }) {
    super(raw)                            // must run before `this` is touched
    this.featuredUntil = until
  }
  matches(skill) {
    return super.matches(skill) || skill === "featured"   // reuse the parent, then add
  }
}
const featured = new FeaturedJob(jobs[1], { until: "2026-12-31" })
featured instanceof Job                    // true: Job.prototype is on its chain
```
Keep hierarchies shallow. One level (`FeaturedJob extends Job`) is fine; deeper trees get hard to change.

> [!ai] Composition over deep inheritance
> A common guideline, not from MDN: if a "kind" of job differs only in data (`featured: true`), use a field instead of a subclass.

### 6. Before classes
The same `Job`, the old way. You'll still see this in older libraries.
```js
function OldJob(title) { this.title = title }
OldJob.prototype.describe = function () { return `Job: ${this.title}` }
new OldJob("Dev").describe()   // "Job: Dev"
```
"classes do not bring a new inheritance pattern": `class` produces this same structure.[^1]

## Gotchas

> [!warning] Methods lose `this` when passed around
> `onClick={job.matches}` calls it bare. See [[JavaScript this Keyword]].

> [!warning] `structuredClone` and JSON drop the class
> A cloned or parsed job is a plain object with no `matches()` and no private fields. Re-wrap it with `Job.fromJSON(raw)` (see [[JavaScript Collections and Immutability]]).

## Review exercise

A restored job has the expected shape but its methods throw. A prototype and a private field are separate requirements.[^lab]

**Where do ordinary class methods live?** Instance methods are shared through the prototype. Public instance fields are created on each instance.

Use a constructor or a factory to re-establish invariants. Deserialization needs an explicit decision about which fields to accept.[^lab]

### Why does a fake instance pass instanceof? #level/mid

The default check looks for the constructor’s prototype in the chain. Object.create can establish that chain without initialization.[^lab]

```mermaid
flowchart LR
  A["Plain record"] --> B["Construct"] --> C["Branded job"]
```
*Plain record → Construct → Branded job in the example below.*[^lab]

Use `src/brand.mjs` for this isolated job-feed exercise. Run `node src/brand.mjs`.

```js
import assert from "node:assert/strict"
class Listing {
  #score = 1
  static owns(x = {}) { return #score in x }
  read(){ return this.#score }
}
const shell = Object.create(Listing.prototype)
assert.ok(shell instanceof Listing)
assert.equal(Listing.owns(shell),false) // no field initialization
assert.throws(()=>shell.read(),TypeError)
```

### What can break #level/senior

**Can calling a private method on a lookalike work?** Reading a private field requires that class’s brand. A matching public property or prototype alone fails with TypeError.[^lab]

**Can an inherited method read a subclass field with the same private spelling?** Private names are scoped to the declaring class. A base method reads the base field even when a subclass declares its own identically spelled field.[^lab]

### Try it before reading the answer

Compare a new Listing with a structured clone.

> [!example]- One way to check your solution
> The instance passes the private check. The clone has neither the original class prototype nor its private slot.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- Where does `job.matches` live, and why does that matter?
> On `Job.prototype`, once for all jobs. Instances only hold data, which saves memory.

> [!question]- What does `#salaryMax in value` give you that `instanceof Job` doesn't?
> It checks that the object really went through `Job`'s constructor. `instanceof` only checks the prototype chain, which anyone can fake with `Object.create(Job.prototype)`.

> [!question]- What ends every prototype chain?
> `null`. `Object.getPrototypeOf(Object.prototype)` is `null`.

> [!ai] Verified (2026-11-29, Node 24.22.3 and 26.13.1)
> `src/job.js` (the code in section 3) was run against `data/jobs.json`. The chain links, `Object.keys` output, `JSON.stringify` hiding the private field, the brand check on a spread copy and on `Object.create(Job.prototype)`, shadowing, the `new`-less `TypeError` and the class TDZ were all checked with `node:assert`.

## Related

[[JavaScript this Keyword]] · [[JavaScript Scope and Closures]] · [[JavaScript Iterators and Generators]] (making a class iterable) · [[JavaScript Error Handling]] (`extends Error`) · [[TypeScript Types and Interfaces]]

[^1]: [[src 2026-11-29 javascript docs]]: MDN, Inheritance and the prototype chain
[^2]: [[src 2026-11-29 javascript docs]]: MDN, Classes (class body strict mode, TDZ)
[^3]: [[src 2026-11-29 javascript docs]]: MDN, Private elements

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN private elements, inheritance and class fields. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 5 of 62
> [[JavaScript this Keyword|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Modules|Next → Modules]]
