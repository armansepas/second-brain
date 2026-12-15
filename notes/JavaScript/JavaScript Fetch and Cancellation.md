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

# JavaScript Fetch and Cancellation

> [!abstract] Job feed
> The feed reports success on a 404 and sometimes displays yesterday’s search. Treat transport, status, parsing, validation and ownership as separate decisions.

## Design and behavior

The first obtains a Response when status and headers arrive. The second waits for the body to be consumed and decoded.

**Construct.** Pass a URL or Request and optional init. Use URL.searchParams for GET. For a JSON POST set method, Content-Type and a stringified body. Let the runtime set multipart boundaries for FormData. Browser relative URLs resolve against the document base. Pass an absolute URL in Node.

**Read.** A Response exposes status, headers and body. Check ok (200–299). Handle 204 separately. Choose json, text, blob, formData, arrayBuffer, bytes or stream chunks from body. Clone before consumption only when two readers really need it. Validate decoded objects separately.

**Cancel.** Give each search its own controller. Abort the old one and pass AbortSignal.any([controller.signal, AbortSignal.timeout(ms)]) to fetch. An abort after headers can still reject body reading. Check the winning signal’s reason. A generation number must also guard the final UI commit.

**Browser policy.** Credentials default to same-origin. Cross-origin credentials need server cooperation. A no-cors opaque response hides status and body. Node scripts do not inherit the page’s cookies or its origin. See [[Web Platform Fetch API]] for credentials, CORS, redirects and request examples.[^lab]

### Request to Read body #level/mid

HTTP errors can fulfill fetch. Throw explicitly for unacceptable statuses. Network failure, cancellation and JSON decoding can reject at different stages.[^lab]

```mermaid
flowchart LR
  A["Request"] --> B["Check status"] --> C["Read body"]
```
*Request → Check status → Read body in the example below.*[^lab]

Use `src/fetch-feed.mjs` for this isolated job-feed exercise. Start with `import assert from "node:assert/strict"`, then run `node src/fetch-feed.mjs`.

```js
async function jobs(url="data:application/json,%5B1%5D", signal=new AbortController().signal) {
  const response = await fetch(url,{signal:AbortSignal.any([signal,AbortSignal.timeout(3000)])})
  if (!response.ok) throw new Error("HTTP "+response.status)
  if (response.status===204) return []
  const data = await response.json()
  if (!Array.isArray(data)) throw new TypeError("Expected a list")
  return data
}
assert.deepEqual(await jobs(),[1]) // data URL, no external server
await assert.rejects(jobs("data:application/json,%7B%7D"),TypeError)
await assert.rejects(jobs(undefined,AbortSignal.abort()),{name:"AbortError"})
const missing = new Response("gone",{status:404})
assert.equal(missing.ok,false)
await missing.text()
await assert.rejects(missing.text(),TypeError)
```

### What can break #level/senior

A body is a one-use stream. Reading text disturbs it. Parse the text already read or clone before either read, bearing in mind that a slow clone may buffer data.[^lab]

A completed response or a later transform may escape cancellation. Compare the request generation before publishing success, failure or a loading-state change.[^lab]

### Try it before reading the answer

Simulate an empty successful JSON body and a 204.

> [!example]- One way to check your solution
> Use new Response(null,{status:204}) and new Response("",{status:200}). Only the explicit 204 should return the empty list under this contract. Empty JSON is a syntax error.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- Why are two awaits common?
> The first obtains a Response when status and headers arrive. The second waits for the body to be consumed and decoded.

> [!question]- Why does logging the body break parsing?
> A body is a one-use stream. Reading text disturbs it. Parse the text already read or clone before either read, bearing in mind that a slow clone may buffer data.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript What Is New]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — WHATWG Fetch, MDN Using Fetch, AbortSignal and Node globals. The job-feed constraints and exercises are teaching examples.
