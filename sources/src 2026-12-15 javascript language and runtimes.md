---
type: source
status: draft
sources: []
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-01-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
aliases: []
tags: [javascript, enriched, source]
---

# src 2026-12-15 javascript language and runtimes

The December snapshot separates language guarantees, host behavior and compatibility data. Use the draft for semantics, TC39 for milestones and runtime tests for adoption.

## Origin

Fetched 2026-12-15 into `raw/2026-12-15 javascript-enrich/`.

- Ecma TC39, [ECMA-262 draft](https://tc39.es/ecma262/) dated 2026-11-24 and [ECMA-402 draft](https://tc39.es/ecma402/) dated 2026-12-12, 2027 editions. [Finished proposals](https://github.com/tc39/proposals/blob/main/finished-proposals.md), [pipeline](https://github.com/tc39/proposals) and [process](https://tc39.es/process-document/). The finished table now includes “Import Text”. Stage 4 describes completion, independent of deployment.
- MDN contributors, [JavaScript guide and reference](https://developer.mozilla.org/en-US/docs/Web/JavaScript) and Web API documentation at [544ba1de34](https://github.com/mdn/content/tree/544ba1de341583a75c4bf8578f6a7dc87203b68c/files/en-us/web), 2026-12-15. [Browser compatibility data 8.1.13](https://github.com/mdn/browser-compat-data/tree/v8.1.13). Support rows below refer to Chrome / Firefox / Safari / Node.
- WHATWG, [Fetch Living Standard](https://fetch.spec.whatwg.org/), updated 2026-12-08. MDN [Using Fetch](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch) covers request construction, CORS, abort and body readers.
- Node.js contributors, [26.15.0 API](https://nodejs.org/download/release/v26.15.0/docs/api/) and [26.x changes](https://github.com/nodejs/node/blob/v26.15.0/doc/changelogs/CHANGELOG_V26.md), 2026-12-09. Globals on fetch, “No longer experimental.” (21.0.0). Worker threads, “Workers (threads) are useful for performing CPU-intensive JavaScript operations.” See also process, timers, perf_hooks, test, packages, modules and esm.

## Compatibility evidence

| Entry | Chrome | Firefox | Safari | Node |
|---|---|---|---|---|
| fetch, unflagged | 42 | 39 | 10.1 | 18 |
| RegExp.escape | 136 | 134 | 18.2 | 24 |
| Map.getOrInsert | 145 | 144 | 26.2 | 26 |
| Iterator.concat | 146 | 147 | 26.4 | 26 |
| Math.sumPrecise | 147 | 137 | 26.2 | unsupported |
| Temporal | 144 | 139 | 27.3 | 26 |

## Fetch and runtime evidence

- MDN [Using Fetch](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch) explains that rejection can occur “on some errors, but not if the server responds with an error status”. Inspect the status before reading the body.
- MDN [Response.clone](https://developer.mozilla.org/en-US/docs/Web/API/Response/clone) describes the error when “the response body has already been used”. The [AbortSignal.any](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/any_static) input is an iterable of signals. The first abort determines the result.
- [Node globals](https://nodejs.org/download/release/v26.15.0/docs/api/globals.html#fetch) lists 16.15.0 and 17.5.0 as the first releases, 18.0.0 for removal of the experimental flag and 21.0.0 for stable status.
- See [Node’s event loop guide](https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick) for the I/O callback ordering example and [process.nextTick](https://nodejs.org/download/release/v26.15.0/docs/api/process.html#processnexttickcallback-args) for module scheduling.

## Key excerpts

- [array/reduce](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce) — “The **`reduce()`** method of Array instances executes a user-supplied "reducer" callback function on each element of the array, in order, passing in the…”
- [array/map](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/map) — “`callbackFn` is invoked only for array indexes which have assigned values.”
- [array/filter](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/filter) — “The **`filter()`** method of Array instances creates a [shallow copy](https://developer.mozilla.org/en-US/docs/Glossary/Shallow_copy) of a portion of a given array, filtered down to just the elements…”
- [array/find](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/find) — “The **`find()`** method of Array instances returns the first element in the provided array that satisfies the provided testing function.”
- [array/sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort) — “The **`sort()`** method of Array instances sorts the elements of an array _[in place](https://en.wikipedia.org/wiki/In-place_algorithm)_ and returns the reference to the same array, now…”
- [array/flatmap](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/flatMap) — “The **`flatMap()`** method of Array instances returns a new array formed by applying a given callback function to each element of the array,…”
- [string/normalize](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize) — “The **`normalize()`** method of String values returns the Unicode Normalization…”
- [number/issafeinteger](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger) — “The **`Number.isSafeInteger()`** static method determines whether the provided value is a number that is a _safe integer_.”
- [object/defineproperty](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/defineProperty) — “The **`Object.defineProperty()`** static method defines a new property directly on an object, or modifies an existing property on an object, and returns the…”
- [object/keys](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/keys) — “The **`Object.keys()`** static method returns an array of a given object's own enumerable string-keyed property names.”
- [reflect/get](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Reflect/get) — “The **`Reflect.get()`** static method is like the [property accessor](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Property_accessors) syntax, but as a function.”
- [proxy](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Proxy) — “The **`Proxy`** object enables you to create a proxy for another object, which can intercept and redefine fundamental operations for that object.”
- [regexp/escape](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp/escape) — “The **`RegExp.escape()`** static method [escapes](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions#escape_sequences) any potential regex syntax characters in a string, and returns a new string that can be safely used…”
- [json/parse](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse) — “The **`JSON.parse()`** static method parses a JSON string, constructing the JavaScript value or object described by the string. An optional _reviver_ function can…”
- [intl/segmenter](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter) — “The **`Intl.Segmenter`** object enables locale-sensitive text segmentation, enabling you to get meaningful items (graphemes, words or sentences) from a string.”
- [arraybuffer](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/ArrayBuffer) — “The **`ArrayBuffer`** object is used to represent a generic raw binary data buffer.”
- [dataview](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/DataView) — “The **`DataView`** view provides a low-level interface for reading and writing multiple number types in a binary ArrayBuffer, without having to care about…”
- [atomics](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Atomics) — “The **`Atomics`** namespace object contains static methods for carrying out atomic operations. They are used with SharedArrayBuffer and ArrayBuffer objects.”
- [promise/all](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all) — “The **`Promise.all()`** static method takes an iterable of promises as input and returns a single Promise. This returned promise fulfills when all of…”
- [temporal/zoneddatetime](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal/ZonedDateTime) — “The **`Temporal.ZonedDateTime`** object represents a date and time with a time zone. It is fundamentally represented as a combination of an [instant](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal/Instant), a…”

## Used by

[[JavaScript What Is New]] · [[JavaScript Fetch and Cancellation]] · [[JavaScript Event Loop]] · [[_JavaScript|JavaScript]] language lessons, runtime examples, practice and interview answers. See also [[src 2026-11-29 javascript docs]].
