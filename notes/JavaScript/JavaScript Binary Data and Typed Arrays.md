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

# JavaScript Binary Data and Typed Arrays

> [!abstract] Job feed
> An import sends a two-byte count followed by flags. Decode the format without allocating an object for each byte.

## Design and behavior

**How does a typed array view relate to its ArrayBuffer?** A view interprets bytes owned by a buffer. Different views can expose the same storage.

ArrayBuffer owns bytes. Typed views interpret fixed-width elements with platform byte order. Uint8Array is useful for bytes, signed views for negative offsets and float views for measurements. DataView supports explicit endianness and unaligned fields.

Use TextEncoder and TextDecoder for UTF-8. Hex and base64 represent bytes as text. Distinguish byteLength from element length. Resizable buffers have a maximum and views can track length or use fixed bounds.[^lab]

### When should a parser choose DataView? #level/mid

Use it for a specified byte order, mixed numeric fields or an offset that is misaligned for a typed array.[^lab]

```mermaid
flowchart LR
  A["Packet"] --> B["View"] --> C["Job count"]
```
*Packet → View → Job count in the example below.*[^lab]

Use `src/binary.mjs` for this isolated job-feed exercise. Run `node src/binary.mjs`.

```js
import assert from "node:assert/strict"
const bytes = Uint8Array.fromHex("0102ff")
const view = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
assert.equal(view.getUint16(0,false),258) // big endian
assert.equal(view.getUint16(0,true),513)
const copy = bytes.slice(2)
bytes.subarray(2)[0]=0
assert.equal(copy[0],255)
assert.throws(()=>view.getUint16(2),RangeError)
```

### What can break #level/senior

**Why might a packet parser read the previous record?** A subarray can start beyond byte zero. Constructing DataView from its buffer alone discards that offset and length.[^lab]

**How can a ten-byte subarray retain an entire import buffer?** A subarray keeps its backing buffer reachable. Copy the needed range with slice when independent lifetime matters.[^lab]

### Try it before reading the answer

Parse the same packet embedded after one prefix byte.

> [!example]- One way to check your solution
> Pass a subarray starting at index one. Include its byteOffset and byteLength when creating the DataView.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- How does a typed array view relate to its ArrayBuffer?
> A view interprets bytes owned by a buffer. Different views can expose the same storage.

> [!question]- Why might a packet parser read the previous record?
> A subarray can start beyond byte zero. Constructing DataView from its buffer alone discards that offset and length.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Internationalization]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN typed arrays, DataView and ArrayBuffer. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 25 of 62
> [[JavaScript Internationalization|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Fetch and Cancellation|Next → Fetch and Cancellation]]
