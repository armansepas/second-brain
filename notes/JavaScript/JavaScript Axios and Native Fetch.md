---
type: concept
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, concept]
---

# JavaScript Axios and Native Fetch

> [!abstract] Job feed
> Switching clients changes which errors reach catch. Keep the job service contract stable during the migration.

## Design and behavior

**Where do you get decoded JSON with Axios versus Fetch?** Axios typically exposes decoded JSON under data. Fetch requires choosing and awaiting a body reader.

Fetch exposes the Response and explicit body readers. Axios exposes data, status and headers, plus instances with shared defaults, interceptors and a configurable validateStatus. Both accept signals. An instance is useful when several calls share a policy. A small fetch wrapper can suffice for one endpoint.

Install with npm install axios@1.22.0. The local fixture exercises the real Node adapters without public traffic. For browser CORS and credentials revisit [[Web Platform Fetch API]]. No separate Axios topic yet.[^lab]

### After migrating from Axios to Fetch, why did a 404 bypass catch? #level/mid

Axios rejects outside 2xx by default. Fetch fulfills on HTTP error statuses, so normalize that difference at the adapter.[^lab]

```mermaid
flowchart LR
  A["HTTP status"] --> B["Client policy"] --> C["Application error"]
```
*HTTP status → Client policy → Application error in the example below.*[^lab]

Use `src/http-tools.mjs` for this isolated job-feed exercise. Run `node src/http-tools.mjs`.

> [!example]- Full implementation and assertions
> ```js
> import assert from "node:assert/strict"
> import axios from "axios"
> import {createServer} from "node:http"
> import {once} from "node:events"
> const server=createServer((req,res)=>{
>   res.writeHead(404,{"content-type":"application/json"})
>   res.end('{"error":"gone"}')
> })
> server.listen(0,"127.0.0.1")
> await once(server,"listening")
> try {
>   const addr=server.address()
>   assert.ok(addr && typeof addr==="object")
>   const url="http://127.0.0.1:"+addr.port
>   const response=await fetch(url)
>   assert.equal(response.status,404)
>   await response.body?.cancel()
>   const client=axios.create({proxy:false})
>   await assert.rejects(client.get(url),err=>axios.isAxiosError(err) && err.response?.status===404)
>   const result=await client.get(url,{validateStatus:s=>s===404})
>   assert.equal(result.data.error,"gone")
> } finally { server.close() }
> ```

### What can break #level/senior

**What makes an interceptor risky?** A global interceptor can affect unrelated requests. Scope it to a client instance and remove temporary registrations during cleanup.[^lab]

**How can a retry interceptor create a loop?** Sending a failed request back through the same policy without a bounded attempt marker can repeat indefinitely. Limit retries, check replay safety and propagate cancellation.[^lab]

### Try it before reading the answer

Treat a missing job as a normal result but keep 500 exceptional.

> [!example]- One way to check your solution
> Allow 2xx or 404 in validateStatus. Branch explicitly on 404, and test a failing 500 path. With fetch use the same policy before decoding.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- Where do you get decoded JSON with Axios versus Fetch?
> Axios typically exposes decoded JSON under data. Fetch requires choosing and awaiting a body reader.

> [!question]- What makes an interceptor risky?
> A global interceptor can affect unrelated requests. Scope it to a client instance and remove temporary registrations during cleanup.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Date Fns and Native Dates]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript libraries]] — package · Axios 1.22.0 request config and MDN Fetch. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 49 of 62
> [[JavaScript Date Fns and Native Dates|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript P Limit and Task Queues|Next → P Limit and Task Queues]]
