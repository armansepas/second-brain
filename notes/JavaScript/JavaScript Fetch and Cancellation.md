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

## Trace a request

Read the two operations separately. For a URL, use `const response = await fetch(url, { signal })`. For the body, use `const data = await response.json()` only after checking status.[^lab]

| Observation | What happened | Next decision |
|---|---|---|
| No Response and a rejection | Network error, browser policy failure or abort | Inspect the signal first. A TypeError alone may not distinguish network and policy failures. |
| Status 404 | The server answered | Map to a missing job or a domain error. |
| Status 204 | Success without a body | Skip the reader. Use the endpoint’s empty result. |
| Status 200 with broken JSON | Body decoding fails | Report the payload problem separately. |
| Status 200 with an unexpected shape | Syntax was valid | Validate before ranking. |

## Design and behavior

**Why do Fetch examples await both fetch and response.json?** The first await gets a Response once headers arrive. The second consumes the body and parses the JSON.

**Construct.** Pass a URL or Request and optional init. Use URL.searchParams for GET. For a JSON POST set method, Content-Type and a stringified body. Let the runtime set multipart boundaries for FormData. Browser relative URLs resolve against the document base. Pass an absolute URL in Node.

**Read.** A Response exposes status, headers and body. Check ok (200–299). Handle 204 separately. Choose json, text, blob, formData, arrayBuffer, bytes or stream chunks from body. Clone before consumption only when two readers really need it. Validate decoded objects separately.

**Cancel.** Give each search its own controller. Abort the old one and pass AbortSignal.any([controller.signal, AbortSignal.timeout(ms)]) to fetch. An abort after headers can still reject body reading. Check the winning signal’s reason. A generation number must also guard the final UI commit.

**Browser policy.** Credentials default to same-origin. Cross-origin credentials need server cooperation. A no-cors opaque response hides status and body. Node scripts do not inherit the page’s cookies or its origin. See [[Web Platform Fetch API]] for credentials, CORS, redirects and request examples.[^lab]

### Does a 404 reach catch automatically? #level/mid

HTTP errors can fulfill fetch. Throw explicitly for unacceptable statuses. Network failure, cancellation and JSON decoding can reject at different stages.[^lab]

```mermaid
flowchart LR
  A["Request"] --> B["Check status"] --> C["Read body"]
```
*Request → Check status → Read body in the example below.*[^lab]

Use `src/fetch-feed.mjs` for this isolated job-feed exercise. Run `node src/fetch-feed.mjs`.

```js
import assert from "node:assert/strict"
async function jobs(url="data:application/json,%5B1%5D", signal=new AbortController().signal) {
  const response = await fetch(url,{signal:AbortSignal.any([signal,AbortSignal.timeout(3000)])})
  if (!response.ok) {
    await response.body?.cancel() // release an unread error body
    throw new Error("HTTP "+response.status)
  }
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

**Why does logging the body break parsing?** A body is a one-use stream. Reading text disturbs it. Parse the text already read or clone before either read, bearing in mind that a slow clone may buffer data.[^lab]

**Is abort enough for latest-search-wins?** A completed response or a later transform may escape cancellation. Compare the request generation before publishing success, failure or a loading-state change.[^lab]

### Try it before reading the answer

Simulate an empty successful JSON body and a 204.

> [!example]- One way to check your solution
> Use new Response(null,{status:204}) and new Response("",{status:200}). Only the explicit 204 should return the empty list under this contract. Empty JSON is a syntax error.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- Why do Fetch examples await both fetch and response.json?
> The first obtains a Response when status and headers arrive. The second waits for the body to be consumed and decoded.

> [!question]- Why does logging the body break parsing?
> A body is a one-use stream. Reading text disturbs it. Parse the text already read or clone before either read, bearing in mind that a slow clone may buffer data.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript What Is New]] · [[JavaScript Axios and Native Fetch]] · [[JavaScript Scenario - Stale Search Results]] · [[JavaScript Retry and Cancellation Policy]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — WHATWG Fetch, MDN Using Fetch, AbortSignal and Node globals. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 26 of 62
> [[JavaScript Binary Data and Typed Arrays|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Concurrency and Backpressure|Next → Concurrency and Backpressure]]
