---
type: capstone
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
level: senior
uses: ["[[_Zod|Zod]]", "p-limit 7.3.3 (no topic yet)"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, capstone]
---

# JavaScript Capstone - Searchable Job Feed

> [!abstract] Build it before opening the files
> Two searches overlap. Pages disagree about an edited job. Build a feed that shows only current, validated results, sorts ties consistently and never starts more than two page reads at once.

## Acceptance tests

- Start a Go search and immediately search for JS. Only the second search may paint.
- A later revision changes a JS title to Go. The record must disappear from JS results.
- Equal scores sort by ascending id. Duplicate ids keep the highest revision, then the first input occurrence.
- A second query over the same complete snapshot performs zero reads. A failed or canceled load must never populate the cache.
- Reject malformed rows and non-success statuses. Render no partial page on failure.

```mermaid
flowchart TD
  Q["Search"] --> A["Cancel previous owner"]
  A --> B{"Complete snapshot?"}
  B -->|No| C["Admit two reads at once"]
  C --> D["Validate each page"]
  D --> E{"Still current?"}
  E -->|Yes| F["Cache pages"]
  E -->|No| G["Discard"]
  B -->|Yes| H["Resolve revisions"]
  F --> H
  H --> I["Filter, rank, copy and paint"]
```
*Only a current, complete load reaches the cache. Each feed instance owns its queue.*[^1]

## Chapter 1 · Reconcile before searching

Start with `rank(pages, query)` in `feed.mjs`. Filtering first would keep the obsolete JS version when the corrected title says Go. Build a Map by id, then normalize, filter and sort. Require finite scores. See [[JavaScript Scenario - Duplicate Jobs Across Pages]] and [[JavaScript Scenario - Unstable Ranked Pages]].

## Chapter 2 · Own the work #level/mid

Add a reader taking a page number and signal. Inject it so fixtures control completion order. A shared limiter bounds simultaneous reads across old and new searches. Combining the caller signal with a timeout bounds a single HTTP call. The endpoint here promises a JSON array even for an empty page.[^1]

## Chapter 3 · Protect the commit #level/senior

Replace the controller on each query. Object identity is the generation token. Cancellation stops cooperative work, while the token prevents stale writes even when an adapter ignores cancellation. Clear queued work with rejection enabled. See [[JavaScript Scenario - Stale Search Results]].

Keep one snapshot per viewer and dataset revision. Recreate the feed on a change of account, permissions or dataset. Passing a clone to the renderer isolates caches from UI mutation. The cache has no automatic invalidation or TTL.

| File | Job | Why separate |
|---|---|---|
| `feed.mjs` | Validation, ranking, lifecycle and HTTP adapter | One reusable module with injected read and render functions |
| `demo.mjs` | Deterministic data and assertions | Exercise the controller without a service |
| `integration.mjs` | Local HTTP success and failure | Check actual Fetch behavior without public traffic |

> [!example]- feed.mjs
> ```js
> import {z} from "zod"
> import pLimit from "p-limit"
>
> const Page=z.array(z.object({
>   id:z.string().min(1), title:z.string(), score:z.number().finite(),
>   revision:z.number().int().nonnegative()
> }))
> /** @typedef {import("zod").infer<typeof Page>} Rows */
> /** @typedef {(page:number,signal:AbortSignal)=>Promise<unknown>} Reader */
>
> // A real HTTP boundary. The fixture below supplies a deterministic alternative.
> export function httpReader(base="https://example.invalid/jobs") {
>   /** @type {Reader} */
>   const read=async(page,signal)=>{
>     const url=new URL(base)
>     url.searchParams.set("page",String(page))
>     const res=await fetch(url,{signal:AbortSignal.any([signal,AbortSignal.timeout(3000)])})
>     if (!res.ok) {
>       await res.body?.cancel()
>       throw new Error("HTTP "+res.status)
>     }
>     return res.json()
>   }
>   return read
> }
>
> // Resolve revisions before filtering. A correction can remove a match.
> const key=(s="")=>s.trim().normalize().toLowerCase()
> /** @param {Rows[]} pages @param {string} query */
> export function rank(pages,query){
>   /** @type {Map<string,Rows[number]>} */ const jobs=new Map()
>   for(const page of pages) for(const job of page){
>     const old=jobs.get(job.id)
>     if(!old || job.revision>old.revision) jobs.set(job.id,job)
>   }
>   const q=key(query)
>   return [...jobs.values()].filter(j=>key(j.title).includes(q))
>     .toSorted((a,b)=>b.score-a.score||(a.id<b.id?-1:a.id>b.id?1:0))
> }
>
> // One owner per viewer and dataset revision. Recreate it when either changes.
> /** @param {Reader} read @param {number} pageCount @param {(rows:Rows)=>void} paint */
> export function makeFeed(read,pageCount,paint){
>   if(!Number.isSafeInteger(pageCount)||pageCount<0) throw new RangeError()
>   const limit=pLimit({concurrency:2,rejectOnClear:true})
>   /** @type {Rows[]|undefined} */ let cached
>   let owner=new AbortController()
>   function cancel(){
>     owner.abort()
>     limit.clearQueue()
>   }
>   async function search(query=""){
>     cancel()
>     owner=new AbortController()
>     const ticket=owner
>     let rows
>     try {
>       const pages=cached ?? await Promise.all(Array.from({length:pageCount},(_,i)=>
>         limit(async()=>{
>           ticket.signal.throwIfAborted()
>           return Page.parse(await read(i+1,ticket.signal))
>         })))
>       if(ticket!==owner || ticket.signal.aborted) return
>       cached=pages
>       rows=rank(pages,query)
>     } catch(error) {
>       if(ticket!==owner || ticket.signal.aborted) return
>       cancel() // stop remaining work after a current-page error
>       throw error
>     }
>     paint(structuredClone(rows)) // keep the cache private
>   }
>   return {search,cancel}
> }
> ```

> [!example]- demo.mjs
> ```js
> import assert from "node:assert/strict"
> import {makeFeed, httpReader} from "./feed.mjs"
> const pages=[
>   [{id:"a",title:"JS",score:9,revision:1},{id:"b",title:"JS",score:4,revision:1}],
>   [{id:"a",title:"Go",score:8,revision:2}],
>   [{id:"c",title:"JS developer",score:4,revision:1}]
> ]
> let active=0, peak=0, calls=0
> /** @type {string[][]} */ const views=[]
> const feed=makeFeed(async (page,signal)=>{
>   calls++; peak=Math.max(peak,++active)
>   try {
>     await new Promise(resolve=>setTimeout(resolve,2))
>     signal.throwIfAborted()
>     return pages[page-1]
>   } finally {active--}
> },pages.length,rows=>views.push(rows.map(r=>r.id)))
> const old=feed.search("go")
> await feed.search("JS")
> await old
> assert.deepEqual(views,[["b","c"]]) // latest query only
> assert.equal(peak,2)
> const before=calls
> await feed.search(" GO ")
> assert.equal(calls,before) // same snapshot, no new requests
> assert.deepEqual(views.at(-1),["a"])
> feed.cancel()
>
> const bad=makeFeed(async()=>[{}],1,()=>assert.fail("invalid page published"))
> await assert.rejects(bad.search())
> const gate=Promise.withResolvers()
> const pending=makeFeed(()=>gate.promise,1,()=>assert.fail("canceled page published"))
> const work=pending.search()
> await Promise.resolve()
> pending.cancel()
> gate.resolve(pages[0])
> await work
> assert.equal(typeof httpReader(),"function")
> console.log("Feed checks passed",views)
> ```

> [!example]- integration.mjs
> ```js
> import {createServer} from "node:http"
> import {once} from "node:events"
> import {httpReader,makeFeed} from "./feed.mjs"
> import assert from "node:assert/strict"
> const s=createServer((req,res)=>{
>   const n=new URL(req.url??"/","http://localhost").searchParams.get("page")
>   if (n==="2") {res.writeHead(503);res.end();return}
>   res.end(JSON.stringify([{id:"x",title:"JS",score:2,revision:0}]))
> })
> s.listen(0,"127.0.0.1")
> await once(s,"listening")
> try {
>   const a=s.address()
>   assert.ok(a&&typeof a==="object")
>   const read=httpReader("http://127.0.0.1:"+a.port)
>   let rendered=0
>   await makeFeed(read,1,rows=>{rendered+=rows.length}).search("js")
>   await assert.rejects(makeFeed(read,2,()=>{rendered++}).search(),/503/)
>   assert.equal(rendered,1)
> } finally {s.close()}
> ```

## Run it

In an empty folder with Node 26.15.0, copy the three files, then run the following commands.[^1]

```sh
npm init -y
npm install zod@4.6.7 p-limit@7.3.3
node demo.mjs
node integration.mjs
```

Expect the demo to print the id lists b, c and then a. The HTTP test exits quietly on success. For a browser client, connect search to input events, supply a real absolute endpoint and render through the paint callback. Bundle the package imports or provide an import map.

## Review the limits #level/senior

For N rows and U unique ids the reconciliation pass is expected O(N) under ordinary hashing with O(U) index space. Ranking M matches adds a sort. Search cost also depends on text length. This design retains all pages and schedules one promise per page. It fits a bounded snapshot. For an unbounded feed move filtering and ranking to a paged service or stream candidates into [[JavaScript Heaps and Top K]].[^2]

## Check yourself

> [!question]- What if the reader ignores abort forever?
> The identity check protects rendering, but stuck tasks still occupy slots. Enforce a deadline at the actual I/O boundary and monitor unresolved work.

> [!question]- How would you test that the cache survives a renderer edit?
> Mutate the first painted title, repeat the query, then assert the original title appears and the read count stays constant.

> [!ai] Verified on 2026-12-15
> All three files ran on Node 26.15.0 with Zod 4.6.7 and p-limit 7.3.3. TypeScript 7.0.2 checked the JavaScript in strict mode. The HTTP test exercised a local success and 503. Browser wiring is an extension exercise.

## Related

[[_JavaScript|JavaScript]] · [[_Job Board|Job Board]] · [[JavaScript Fetch and Cancellation]] · [[JavaScript P Limit and Task Queues]] · [[JavaScript Zod and Runtime Validation]]

[^1]: [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript libraries]]. The project policies and fixtures are original exercises.
[^2]: [[src 2026-12-15 javascript algorithms]] · [[JavaScript Complexity and Correctness Proofs]].

> [!lesson-nav] JavaScript · 62 of 62
> [[JavaScript Scenario - Disposing a Live Feed|← Previous]] · [[_JavaScript|Topic map]] · [[_JavaScript Interview|Next → JavaScript Interview]]
