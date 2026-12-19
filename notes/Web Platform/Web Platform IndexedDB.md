---
type: concept
status: draft
sources: ["[[src 2026-11-29 web-platform docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid]
aliases: [IndexedDB, IDB, object store, offline storage]
tags: [web, browser, storage]
---

# Web Platform IndexedDB

> [!abstract] In one breath
> IndexedDB is the browser's built-in **asynchronous, transactional database** for structured data and files, scoped to an origin. Reach for it when Web Storage is too small, too stringly or too synchronous, for example an offline copy of the user's data.

## The story

Candidates browse the job board on the train. They want **saved jobs readable offline**, with title, company and the date saved, sorted by date.
That's records with fields, an index and dates, more than a JSON string in `localStorage` should carry, and it shouldn't block the page while loading.[^1]

## The picture

```mermaid
flowchart TB
  O["indexedDB.open('jobboard', 1)"] --> U{"New or higher version?"}
  U -->|yes| UP["upgradeneeded:<br/>create object stores + indexes"]
  U -->|no| DB["IDBDatabase"]
  UP --> DB
  DB --> TX["transaction(['savedJobs'], 'readwrite')"]
  TX --> OS["objectStore('savedJobs').put(job)"]
  OS --> C["transaction 'complete' → data written"]
```
*Open with a version, shape the schema only in `upgradeneeded`, and do every read or write inside a transaction.*[^2]

## How it works

### 1. The vocabulary
| Term | Plain meaning |
|---|---|
| database + version | one named database per origin; the integer version defines the schema |
| object store | a table of JS objects, looked up by a primary key (`keyPath`) |
| index | a second way to look records up (here: by `savedAt`) |
| transaction | `readonly`, `readwrite` or `versionchange`; every operation runs in one |
| request | each call returns an `IDBRequest` that later fires `success` or `error` |
[^2][^3]

Values can be anything the structured clone algorithm supports, so `Date`, `Blob` and nested objects survive as they are.[^1]

### 2. Wrap the events once
IndexedDB reports results with DOM events, not promises.[^3] A tiny helper turns a request into a promise.

**Pattern:**
```ts
function done<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
```

**In the job board** (`apps/web/src/features/saved/saved-jobs-db.ts`):
```ts
export function openDb(): Promise<IDBDatabase> {
  const req = indexedDB.open("jobboard", 1);        // version 1: bump it to change the schema
  req.onupgradeneeded = () => {                     // runs on first open and on every version bump
    const store = req.result.createObjectStore("savedJobs", { keyPath: "id" }); // primary key = job id
    store.createIndex("bySavedAt", "savedAt");      // lets us list by date without sorting in JS
  };
  return done(req);
}
```

> [!example]- The full file: open, put, list
> ```ts
> export type SavedJob = { id: string; title: string; company: string; savedAt: Date };
>
> // IndexedDB speaks events; wrap a request once so the rest of the code can await
> function done<T>(req: IDBRequest<T>): Promise<T> {
>   return new Promise((resolve, reject) => {
>     req.onsuccess = () => resolve(req.result);
>     req.onerror = () => reject(req.error);
>   });
> }
>
> export function openDb(): Promise<IDBDatabase> {
>   const req = indexedDB.open("jobboard", 1);        // version 1: bump it to change the schema
>   req.onupgradeneeded = () => {                     // runs on first open and on every version bump
>     const store = req.result.createObjectStore("savedJobs", { keyPath: "id" }); // primary key = job id
>     store.createIndex("bySavedAt", "savedAt");      // lets us list by date without sorting in JS
>   };
>   return done(req);
> }
>
> export async function putSavedJob(db: IDBDatabase, job: SavedJob): Promise<void> {
>   const tx = db.transaction("savedJobs", "readwrite"); // name only the stores you need
>   tx.objectStore("savedJobs").put(job);                 // put = insert or replace (add() fails on a duplicate)
>   await new Promise<void>((resolve, reject) => {
>     tx.oncomplete = () => resolve();                    // the write is done when the transaction completes
>     tx.onerror = () => reject(tx.error);
>   });
> }
>
> export async function listSavedJobs(db: IDBDatabase): Promise<SavedJob[]> {
>   const index = db.transaction("savedJobs").objectStore("savedJobs").index("bySavedAt"); // readonly by default
>   return done(index.getAll());                          // oldest first; Dates come back as Dates
> }
> ```

> [!tip] Or use a wrapper library
> MDN lists small wrappers such as `idb` (promise-based, mirrors the API) and `idb-keyval` (a ~600 B key-value store), and Dexie.js for a friendlier syntax.[^3] All *no topic yet*.

## Use it when / skip it when

| Use IndexedDB when | Skip it when |
|---|---|
| data is structured, large, or includes files | a few small strings ([[Web Platform Web Storage]]) |
| it must work offline | the server is the only source of truth and you're online |
| you need indexes or range queries | it's a secret (it's JS-readable, like Web Storage) |

## Gotchas

> [!warning] Transactions close when you return to the event loop
> A transaction stays active only while it has pending requests.[^3] `await fetch(…)` inside one and it finishes underneath you. Real Chrome 158 error on the next call: `InvalidStateError: Failed to execute 'objectStore' on 'IDBTransaction': The transaction has finished.` Fetch first, then open the transaction.

> [!warning] Versions are integers
> `2.1` and `2.4` both round to `2`, so the second won't fire `upgradeneeded`.[^3]

> [!warning] Storage is best-effort by default
> The browser may evict an origin's data under storage pressure. Call `navigator.storage.persist()` to ask for persistent storage, and keep the server as the source of truth.[^4]

## Check yourself

> [!question]- Where do you create object stores and indexes?
> Only in the `upgradeneeded` handler, which runs in a `versionchange` transaction when the version goes up.

> [!question]- `put` vs `add` on an existing key?
> `put` replaces the record. `add` fails with a `ConstraintError`.

> [!ai] Verified (2026-11-29, Chrome 158 via Playwright 1.65.1, TypeScript 7.0.2)
> `saved-jobs-db.ts` passes `tsc --strict` (DOM lib) and ran in Chrome: saving j1 (2026-11-29), j2 (2026-11-27), then j1 again with a new title listed `j2 Backend Engineer 2026-11-27`, `j1 Frontend Engineer (updated) 2026-11-29` (ordered by the index, one j1, `savedAt` still a `Date`). `add()` on an existing key failed with `ConstraintError`. Awaiting a `fetch` between `transaction()` and `objectStore()` produced the `InvalidStateError` quoted above. The version-rounding and eviction gotchas come from MDN and weren't reproduced.

## Related

[[Web Platform Web Storage]] · [[Web Platform Overview]] · [[_Job Board|Job Board]]

[^1]: [[src 2026-11-29 web-platform docs]]: IndexedDB API (intro, Key concepts, Synchronous and asynchronous)
[^2]: [[src 2026-11-29 web-platform docs]]: IndexedDB key characteristics and basic terminology (transaction)
[^3]: [[src 2026-11-29 web-platform docs]]: Using IndexedDB (Basic pattern, Opening a database, Adding data, library list)
[^4]: [[src 2026-11-29 web-platform docs]]: Storage quotas and eviction criteria (Does browser-stored data persist?)

> [!lesson-nav] Web Platform · 9 of 10
> [[Web Platform Web Storage|← Previous]] · [[_Web Platform|Topic map]] · [[Web Platform Scenario - Sign-In Works in Postman but Not in the Browser|Next → Scenario - Sign-In Works in Postman but Not in the Browser]]
