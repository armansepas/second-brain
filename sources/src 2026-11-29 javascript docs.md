---
type: source
status: draft
sources: []
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [JavaScript docs, MDN JavaScript, ECMAScript spec]
tags: [javascript, language]
---

# JavaScript docs

## Origin

- **What:** the core JavaScript references, fetched 2026-11-29:
  - **MDN Web Docs** guides and reference pages, taken as raw markdown from `mdn/content` → `files/en-us/web/javascript/…` and `files/en-us/web/api/…` (main branch, last commit `f57bb8c446`, 2026-11-28). About 60 pages: data structures, equality, closures, `let`, `this`, arrow functions, prototype chain, classes and private elements, modules, execution model, microtask guide, promises, async functions, iterators and generators, `Iterator`, error handling (`try...catch`, `Error`, `cause`, `Error.isError`, `AggregateError`, `using`), `Map`, `Set`, `WeakMap`, `Object.groupBy`, `Map.groupBy`, `getOrInsert`, `toSorted`, `with`, `Object.freeze`, spread, `structuredClone`, `Temporal` (overview, `PlainDate`, `ZonedDateTime`, `Instant`, `Duration`) and the "Representing dates & times" guide.
  - **ECMAScript spec:** <https://tc39.es/ecma262/>, *Draft ECMA-262 / November 24, 2026* (ECMAScript 2027 draft), Introduction section. Ecma's ECMA-262 page names **ECMAScript 2026, 17th edition** as the current standard (page modified 2026-06-30).
  - **TC39:** `tc39/proposals` → `finished-proposals.md` and `README.md` (main, last commit `c688b97e05`, 2026-10-14), and the process document <https://tc39.es/process-document/>.
  - **Node.js docs** for the module systems: `nodejs/node` tag `v26.13.1` → `doc/api/esm.md`, `modules.md`, `packages.md`, `cli.md` (`--unhandled-rejections`).
  - **Browser support:** `@mdn/browser-compat-data` **8.1.11** (2026-11-26), extracted for the newer built-ins.
  - **Releases:** <https://nodejs.org/dist/index.json>: Node **26.13.1** is the current LTS ("Lithium", 2026-11-10); 24.22.3 ("Krypton") is the previous LTS.
- **Authors:** MDN contributors (Mozilla); Ecma TC39 (spec editors and proposal champions); Node.js contributors.
- **Raw copy:** `raw/2026-11-29 javascript-docs/` (safe to delete; the quotes below hold the key claims)

## Summary

JavaScript is a dynamic, weakly typed language standardised as ECMAScript; TC39 ships one edition a year, and ES2026 (17th edition) is current, with Temporal and `using` at stage 4 waiting for ES2027.
Its runtime model is one thread per agent: a call stack plus a job queue, where promise callbacks (microtasks) drain before the next task, and every job runs to completion.
The newest built-ins cover iterator helpers, Set algebra, grouping, copying array methods, `Map.prototype.getOrInsert`, `Error.isError`, and `Temporal` as the replacement for `Date`.

## Key quotes

**Language and editions**
- "ECMAScript 2026, the 17th edition, added Math.sumPrecise …; Iterator.concat for sequencing iterators; Array.fromAsync …; Error.isError for identifying error objects; methods to Map.prototype and WeakMap.prototype for providing a default value to use during retrieval when a key is not already present; methods to Uint8Array for converting to and from Strings of hexadecimal- and base64-encoded binary data; a parameter to JSON.parse revivers …; and JSON.rawJSON …" (ECMA-262 draft, Introduction)
- "ECMAScript 2025, the 16th edition, added a new Iterator global with associated static and prototype methods for working with iterators; added methods to Set.prototype for performing common operations on Sets; added support for importing JSON modules as well as syntax for declaring attributes of imported modules; added the RegExp.escape method …; added the Promise.try method …; and added a new Float16Array TypedArray kind …" (ECMA-262 draft, Introduction)
- "ECMAScript 2024, the 15th edition, … introduced the Promise.withResolvers convenience method for constructing Promises, the Object.groupBy and Map.groupBy methods for aggregating data …" (ECMA-262 draft, Introduction)
- "ECMAScript 2023, the 14th edition, introduced the toSorted, toReversed, with, findLast, and findLastIndex methods on Array.prototype …" (ECMA-262 draft, Introduction)
- "Finished proposals are proposals that have reached stage 4, and are (or soon will be) included in the latest draft of the specification." (tc39 finished-proposals.md). Temporal and Explicit Resource Management are listed there with expected publication year **2027**.
- Stage 4: "The proposed feature is complete and ready to be included in the standard. No further changes will be made to the proposal." (TC39 process document)
- "TC39 intends to submit a specification to the Ecma General Assembly for ratification in July of each year." (TC39 process document)
- "JavaScript execution requires the cooperation of two pieces of software: the **JavaScript engine** and the **host environment**." (MDN, Execution model)

**Values, coercion, equality**
- "JavaScript is a dynamic language with dynamic types. Variables in JavaScript are not directly associated with any particular value type" (MDN, Data structures)
- "JavaScript is also a weakly typed language, which means it allows implicit type conversion when an operation involves mismatched types, instead of throwing type errors." (MDN, Data structures)
- "All types except Object define immutable values represented directly at the lowest level of the language. We refer to values of these types as _primitive values_." (MDN, Data structures)
- "Conceptually, `undefined` indicates the absence of a _value_, while `null` indicates the absence of an _object_" (MDN, Data structures)
- "Double equals (`==`) will perform a type conversion when comparing two things …; Triple equals (`===`) will do the same comparison as double equals … but without type conversion" (MDN, Equality comparisons and sameness)
- "If one of the operands is `null` or `undefined`, the other must also be `null` or `undefined` to return `true`." (MDN, Equality comparisons, loose equality step 2)
- "In most cases, using loose equality is discouraged." (MDN, Equality comparisons)
- "Same-value-zero only differs from strict equality by treating `NaN` as equivalent" (MDN, Equality comparisons)

**Scope, closures, `this`**
- "A **closure** is the combination of a function bundled together (enclosed) with references to its surrounding state (the **lexical environment**)." (MDN, Closures)
- "A variable declared with `let`, `const`, or `class` is said to be in a "temporal dead zone" (TDZ) from the start of the block until code execution reaches the place where the variable is declared and initialized." (MDN, let)
- "The value of `this` in JavaScript depends on how a function is invoked (runtime binding), not how it is defined." (MDN, this)
- "arrow functions do not have their own `this` binding. Therefore, their `this` value cannot be set by `bind()`, `apply()` or `call()` methods" (MDN, this)
- "If the source is loaded as a module …, `this` is always `undefined` at the top level." (MDN, this)

**Prototypes and classes**
- "Each object has an internal link to another object called its _prototype_. That prototype object has a prototype of its own, and so on until an object is reached with `null` as its prototype." (MDN, Inheritance and the prototype chain)
- "classes do not bring a new inheritance pattern." (MDN, Inheritance and the prototype chain)
- "The body of a class is executed in strict mode even without the `"use strict"` directive." (MDN, Classes)
- "If you access a private element from an object that doesn't have the element, a TypeError is thrown" (MDN, Private elements)

**Modules**
- "modules are parsed with a slightly different syntax. Namely, they are automatically in strict mode" (MDN, Modules)
- "The imported values are read-only views of the features that were exported." (MDN, Modules)
- "you can no longer view your HTML using the `file://` protocol" … "module scripts declared in the document without `async` are deferred automatically." (MDN, Using modules on the web)
- "Files with an `.mjs` extension." / "Files with a `.js` extension when the nearest parent `package.json` file contains a top-level `"type"` field with a value of `"module"`." (Node, packages: Determining module system)
- "Writing ES module syntax in "ambiguous" files incurs a performance cost, and therefore it is encouraged that authors be explicit wherever possible." (Node, packages)
- "`require()` only supports loading ECMAScript modules that meet the following requirements: The module is fully synchronous (contains no top-level `await`)" (Node, modules; no longer experimental since v25.4.0)
- "`__filename` and `__dirname` use cases can be replicated via `import.meta.filename` and `import.meta.dirname`." (Node, esm)

**Event loop, promises, async**
- "HTML event loops split jobs into two categories: _tasks_ and _microtasks_. Microtasks have higher priority and the microtask queue is drained first before the task queue is pulled." (MDN, Execution model)
- "Each job is processed completely before any other job is processed." (MDN, Execution model → Run-to-completion)
- "the event loop will keep calling microtasks until there are none left in the queue, even if more keep getting added." (MDN, Microtask guide)
- "A Promise is an object representing the eventual completion or failure of an asynchronous operation." (MDN, Using promises)
- "If one of the promises in the array rejects, `Promise.all()` immediately rejects the returned promise. The other operations continue to run" (MDN, Using promises)
- "it's always better to run promises concurrently so that they don't unnecessarily block each other unless one promise's execution depends on another's result." (MDN, Using promises)
- "Each time when an async function is called, it returns a new Promise which will be resolved with the value returned by the async function, or rejected with an exception uncaught within the async function." (MDN, async function)
- "The **`Promise.try()`** static method takes a callback of any kind (returns or throws, synchronously or asynchronously) and resolves its result to a Promise." (MDN, Promise.try)
- `--unhandled-rejections` default `throw`: "If this hook is not set, raise the unhandled rejection as an uncaught exception. This is the default." (Node, cli)

**Iterators and generators**
- "Iterating over an iterator is said to consume the iterator, because it is generally only possible to do once." (MDN, Iterators and generators)
- "When called, generator functions do not initially execute their code. Instead, they return a special type of iterator, called a **Generator**." (MDN, Iterators and generators)
- "Iterator helper methods are necessary to work with infinite iterators" (MDN, Iterator)
- "The **`Iterator.concat()`** static method creates a new Iterator object from a list of iterable objects." (MDN, Iterator.concat)

**Errors**
- "The code in the `finally` block will always be executed before control flow exits the entire construct." (MDN, try...catch)
- "It is used when catching and re-throwing an error with a more-specific or useful error message in order to still have access to the original error." (MDN, Error: cause)
- "When checking for `Error` instance, `Error.isError()` is preferred over `instanceof` because it works across realms." (MDN, Error.isError)
- "When the variable goes out of scope, the disposer is called. If the scope contains multiple `using` or `await using` declarations, all disposers are run in the reverse order of declaration" (MDN, using)

**Collections and copying**
- "The **`Map`** object holds key-value pairs and remembers the original insertion order of the keys." (MDN, Map)
- "An Object has a prototype, so it contains default keys that could collide with your own keys if you're not careful." (MDN, Map → Objects vs. Maps)
- "these methods don't just accept `Set` objects, but anything that's set-like." (MDN, Set)
- "`WeakMap` allows associating data to objects in a way that doesn't prevent the key objects from being collected" (MDN, WeakMap)
- "This method should be used when group names can be represented by strings. If you need to group elements using a key that is some arbitrary value, use `Map.groupBy()` instead." (MDN, Object.groupBy)
- "The elements in the returned object and the original iterable are the same (not deep copies)." (MDN, Object.groupBy)
- "If the key is not present, it inserts a new entry with the key and a given default value, and returns the inserted value." (MDN, Map.prototype.getOrInsert)
- "The **`toSorted()`** method of Array instances is the copying version of the `sort()` method." (MDN, toSorted)
- "(freeze is shallow)" (MDN, Object.freeze)
- "Spread syntax effectively goes one level deep while copying an array." (MDN, Spread syntax)
- "The **`structuredClone()`** method … creates a deep clone of a value using the structured clone algorithm." (MDN, structuredClone) · "Function objects cannot be duplicated by the structured clone algorithm; attempting to throws a `DataCloneError` exception." · "The prototype chain is not walked or duplicated." (MDN, Structured clone algorithm)

**Temporal**
- "The **`Temporal`** object enables date and time management in various scenarios … It is designed as a full replacement for the Date object." (MDN, Temporal)
- "The `Date` object is now considered legacy and should be avoided in new code." (MDN, Representing dates & times)
- "All `Temporal` objects are immutable" (MDN, Representing dates & times)
- "`largestUnit` and `smallestUnit` only accept the units: `"hours"`, `"minutes"`, `"seconds"`, …" (MDN, Temporal.Instant.prototype.since)
- "The **`valueOf()`** method of Temporal.Instant instances throws a TypeError, which prevents `Temporal.Instant` instances from being implicitly converted to primitives" (MDN, Instant.valueOf)

**Support (browser-compat-data 8.1.11)**
- Temporal: Chrome 144, Firefox 139, Safari 27.3, Node 26.0.0. `Map.prototype.getOrInsert`: Chrome 145, Firefox 144, Safari 26.2, Node 26.0.0. `Iterator.concat`: Chrome 146, Firefox 147, Safari 26.4, Node 26.0.0. `using`: Chrome 134, Firefox 141, Safari 27.3, Node 24.0.0. Set methods: Node 22. Iterator helpers: Node 22. `Object.groupBy`: Node 21. `Math.sumPrecise`: not in Node.
- `Promise.allKeyed` (TC39 "Await Dictionary", stage 3): experimental, Firefox 155 only.

## Notes created

[[_JavaScript|JavaScript]] (entry) · [[JavaScript Overview]] · [[JavaScript Values and Types]] · [[JavaScript Scope and Closures]] · [[JavaScript this Keyword]] · [[JavaScript Prototypes and Classes]] · [[JavaScript Modules]] · [[JavaScript Event Loop]] · [[JavaScript Promises and Async Await]] · [[JavaScript Iterators and Generators]] · [[JavaScript Error Handling]] · [[JavaScript Collections and Immutability]] · [[JavaScript Temporal]]

## Not captured yet (still on MDN)

regular expressions · typed arrays and `ArrayBuffer` · `Proxy`/`Reflect` · `WeakRef`/`FinalizationRegistry` · `Intl` · strict mode in full · getters/setters and property descriptors · tagged templates · the Temporal cookbook
