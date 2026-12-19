---
type: interview
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
topics: ["[[JavaScript Fetch and Cancellation]]", "[[JavaScript Axios and Native Fetch]]", "[[JavaScript Retry and Cancellation Policy]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, interview]
---

# JavaScript Interview - Network Requests

> [!abstract] Practice aloud
> Give a direct answer, explain the behavior and offer one test that would expose a mistake. Open the answer only after committing to a prediction.

> [!ai] Verified on 2026-12-15
> The linked lesson exercises ran on Node 26.15.0 and passed strict JavaScript checks with TypeScript 7.0.2. Browser compatibility is documented separately in [[JavaScript What Is New]].

## Easy

### Q1 · easy · Why do Fetch examples await both fetch and response.json?

> [!success]- Answer
> The first obtains a Response when status and headers arrive. The second waits for the body to be consumed and decoded.
>
> **Learn it** · [[JavaScript Fetch and Cancellation#Design and behavior]]

### Q2 · easy · Where do you get decoded JSON with Axios versus Fetch?

> [!success]- Answer
> Axios typically exposes decoded JSON under data. Fetch requires choosing and awaiting a body reader.
>
> **Learn it** · [[JavaScript Axios and Native Fetch#Design and behavior]]

### Q3 · easy · What does a retry budget count?

> [!success]- Answer
> An attempt budget counts the initial call too. Three attempts permit two retries.
>
> **Learn it** · [[JavaScript Retry and Cancellation Policy#Design and behavior]]

## Medium

### Q4 · medium · Does a 404 reach catch automatically? #level/mid

> [!success]- Answer
> HTTP errors can fulfill fetch. Throw explicitly for unacceptable statuses. Network failure, cancellation and JSON decoding can reject at different stages.
>
> **Learn it** · [[JavaScript Fetch and Cancellation#Does a 404 reach catch automatically?]]

### Q5 · medium · After migrating from Axios to Fetch, why did a 404 bypass catch? #level/mid

> [!success]- Answer
> Axios rejects outside 2xx by default. Fetch fulfills on HTTP error statuses, so normalize that difference at the adapter.
>
> **Learn it** · [[JavaScript Axios and Native Fetch#After migrating from Axios to Fetch, why did a 404 bypass catch?]]

### Q6 · medium · Why return await inside the try? #level/mid

> [!success]- Answer
> Await converts a later rejection into a throw inside the catch boundary. Returning the promise directly lets that rejection escape this handler.
>
> **Learn it** · [[JavaScript Retry and Cancellation Policy#Why return await inside the try?]]

## Hard

### Q7 · hard · Why does logging the body break parsing? #level/senior

> [!success]- Answer
> A body is a one-use stream. Reading text disturbs it. Parse the text already read or clone before either read, bearing in mind that a slow clone may buffer data.
>
> **Learn it** · [[JavaScript Fetch and Cancellation#What can break]]

### Q8 · hard · What makes an interceptor risky? #level/senior

> [!success]- Answer
> A global interceptor can affect unrelated requests. Scope it to a client instance and remove temporary registrations during cleanup.
>
> **Learn it** · [[JavaScript Axios and Native Fetch#What can break]]

### Q9 · hard · Why avoid retrying every timeout? #level/senior

> [!success]- Answer
> A timeout does not establish whether the server applied a write. Require replay-safe semantics or server-side deduplication before repeating it.
>
> **Learn it** · [[JavaScript Retry and Cancellation Policy#What can break]]

## Expert

### Q10 · expert · Is abort enough for latest-search-wins? #level/senior

> [!success]- Answer
> A completed response or a later transform may escape cancellation. Compare the request generation before publishing success, failure or a loading-state change.
>
> **Learn it** · [[JavaScript Fetch and Cancellation#What can break]]

### Q11 · expert · How can a retry interceptor create a loop? #level/senior

> [!success]- Answer
> Sending a failed request back through the same policy without a bounded attempt marker can repeat indefinitely. Limit retries, check replay safety and propagate cancellation.
>
> **Learn it** · [[JavaScript Axios and Native Fetch#What can break]]

### Q12 · expert · How can independent per-attempt timeouts violate an SLA? #level/senior

> [!success]- Answer
> Attempts and waits accumulate. Carry one overall deadline through calls and backoff, and stop starting work when its budget is exhausted.
>
> **Learn it** · [[JavaScript Retry and Cancellation Policy#What can break]]

## Related

[[JavaScript Fetch and Cancellation]] · [[JavaScript Axios and Native Fetch]] · [[JavaScript Retry and Cancellation Policy]] · [[_JavaScript Interview|Interview bank]]

> [!lesson-nav] JavaScript Interview · 10 of 17
> [[JavaScript Interview - Promises and the Event Loop|← Previous]] · [[_JavaScript Interview|Interview map]] · [[JavaScript Interview - Concurrency Control|Next → Concurrency Control]]
