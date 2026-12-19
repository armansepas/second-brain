---
type: concept
status: draft
sources: ["[[src 2026-11-29 networking docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [HTTP/1.1, HTTP/2, HTTP/3, QUIC, head-of-line blocking, ALPN, Alt-Svc, multiplexing]
tags: [networking, http, quic]
---

# Networking HTTP Versions

> [!abstract] In one breath
> All HTTP versions share one meaning (methods, status codes, headers) and differ only in how they put it on the wire. **HTTP/1.1** is text, one request at a time per connection. **HTTP/2** is binary and multiplexes many requests over one TCP connection.
> **HTTP/3** does the same over **QUIC** on UDP, so one lost packet no longer stalls every request.

## The story

The job board's search page loads the HTML, a CSS file, a few scripts, `/api/jobs?tag=react` and twenty company logos.
On café Wi-Fi with some packet loss, HTTP/1.1 waits for each response before sending the next request on a connection, so the browser opens several connections.
HTTP/2 sends everything at once on one connection, until a single lost packet freezes all of it. HTTP/3 fixes that last part. All three run on the job board's NGINX at the same time.

## The picture

```mermaid
flowchart TB
  subgraph h1["HTTP/1.1"]
    direction TB
    a1["HTTP/1.1 (text)"] --> b1["TLS"] --> c1["TCP"] --> d1["IP"]
  end
  subgraph h2["HTTP/2"]
    direction TB
    a2["HTTP/2 (binary frames, streams)"] --> b2["TLS (ALPN h2)"] --> c2["TCP"] --> d2["IP"]
  end
  subgraph h3["HTTP/3"]
    direction TB
    a3["HTTP/3 (frames)"] --> b3["QUIC (streams, loss recovery, TLS 1.3 inside)"] --> c3["UDP"] --> d3["IP"]
  end
```
*HTTP/2 changed the framing but kept TCP. HTTP/3 moved streams, reliability and encryption into QUIC, on top of UDP.*[^1][^2]

## How it works

### 1. One set of semantics, three wire formats
RFC 9110 defines what HTTP *means*: methods, status codes, fields. RFC 9112, 9113 and 9114 each define one wire format for it.[^1] "HTTP/3 supports the same semantics over a new transport protocol: QUIC."[^1]
So `GET /api/jobs?tag=react` → `200` with `Cache-Control: public, max-age=30` means the same thing in every version. Your app code rarely knows which one was used.

### 2. HTTP/1.1: text, one at a time
A real HTTP/1.1 exchange with the job board's NGINX, typed by hand over a TCP socket:
```text
GET / HTTP/1.1
Host: jobs.example.com          ← required: picks the site (see NGINX Basics)
Connection: close

HTTP/1.1 200 OK
Server: nginx/1.31.10
Content-Type: text/plain
Content-Length: 12               ← how the client knows where the body ends
Connection: close

jobs server
```
- **Persistent connections** keep the TCP connection open between requests. They're the default in HTTP/1.1.[^3]
- **Pipelining** (sending the next request before the answer arrives) exists, but "is not activated by default in modern browsers".[^3]
- The result is **head-of-line blocking** at the HTTP layer: one slow response holds up the ones behind it, "therefore, HTTP/1.0 and HTTP/1.1 clients use multiple connections to a server to make concurrent requests."[^4]

### 3. HTTP/2: binary frames and streams over one connection
HTTP/2 "allows interleaving of messages on the same connection and uses an efficient coding for HTTP fields."[^4]
- Each request/response pair is a **stream** with its own ID. Frames from different streams interleave.
- Headers are compressed (HPACK), so repeated cookies and user agents cost almost nothing.
- Browsers use it only over TLS, and agree on it inside the TLS handshake through **ALPN** (`h2`).

**In the job board:** three requests over one connection (real `curl --http2 --parallel -v`, trimmed):
```text
* ALPN: server accepted h2
* [HTTP/2] [1] OPENED stream for https://jobs.example.com/healthz?a
* Reusing existing https: connection with host jobs.example.com
* [HTTP/2] [3] OPENED stream for https://jobs.example.com/healthz?b
* [HTTP/2] [5] OPENED stream for https://jobs.example.com/healthz?c
```
Stream IDs 1, 3, 5 are odd because "streams initiated by a client MUST use odd-numbered stream identifiers".[^5] HTTP/2 also replaces the request line with pseudo-headers: curl sent `:method: GET`, `:scheme: https`, `:authority: jobs.example.com`, `:path: /healthz`.

The catch is in RFC 9113 itself: "TCP head-of-line blocking is not addressed by this protocol."[^4]

### 4. Head-of-line blocking, the picture

```mermaid
sequenceDiagram
  participant B as Browser
  participant N as NGINX
  Note over B,N: HTTP/2: streams 1, 3, 5 share ONE TCP byte stream
  N->>B: packet: stream 1 (jobs JSON)
  N--xB: packet: stream 3 (logo), LOST
  N->>B: packet: stream 5 (CSS), arrives but TCP holds it
  Note over B: TCP delivers nothing past the gap, so all 3 streams wait
  N->>B: retransmit stream 3
  Note over B: now 3 and 5 are released together
  Note over B,N: HTTP/3: QUIC tracks loss per stream, so stream 5 is delivered at once and only stream 3 waits
```
*With HTTP/2, "a lost or reordered packet causes all active transactions to experience a stall". QUIC provides "reliability at the stream level".*[^2]

### 5. HTTP/3 and QUIC
QUIC is "a secure general-purpose transport protocol" whose packets "are carried in UDP datagrams".[^6]
- **TLS 1.3 is built in**, so the transport and crypto handshakes happen together.[^2][^6]
- **Streams** are native to the transport, and loss on one doesn't block the others.[^2]
- **Connection migration**: a connection is named by connection IDs, not by the IP and port. A phone moving from café Wi-Fi to 4G keeps its connection.[^6]

**Discovery:** a browser can't know a site speaks HTTP/3 before it connects. So the first visit uses HTTP/2 over TCP, and the server advertises HTTP/3 in a header:
```http
Alt-Svc: h3=":443"; ma=86400
```
`h3` is the protocol, `":443"` the UDP port (same host), and `ma` how many seconds to remember it.[^7]

**In the job board** (real `curl` results against NGINX 1.31.10):
```text
--http1.1    -> HTTP/1.1 200
--http2      -> HTTP/2 200
--http3-only -> HTTP/3 200     ← QUIC over UDP to the same port number
```

### 6. Side by side

| | HTTP/1.1 | HTTP/2 | HTTP/3 |
|---|---|---|---|
| Spec | RFC 9112 | RFC 9113 | RFC 9114 |
| Format | text | binary frames | binary frames |
| Transport | TCP | TCP | QUIC on UDP |
| Concurrency | one at a time per connection, so several connections | many streams, one connection | many streams, one connection |
| Head-of-line blocking | HTTP and TCP | TCP | none across streams |
| Encryption | optional | TLS in practice | always (TLS 1.3 inside QUIC) |
| Negotiated via | — | ALPN `h2` | `Alt-Svc` (then ALPN `h3`) |
| Job board hop | NGINX → apps (localhost) | browser → NGINX | browser → NGINX (repeat visits) |

## Gotchas

> [!warning] HTTP/3 needs UDP open
> Many firewalls and cloud security groups allow only TCP 443. HTTP/3 needs **UDP 443** too. If it's blocked, browsers quietly fall back to HTTP/2, and you never notice HTTP/3 isn't working.

> [!warning] Connection-specific headers are not allowed in HTTP/2 and HTTP/3
> NGINX 1.31 "rejects HTTP/2 and HTTP/3 requests with the 'Connection', 'Proxy-Connection', 'Keep-Alive', 'Transfer-Encoding', 'Upgrade' header lines".[^8] Those headers belong to a single HTTP/1.x connection.

> [!tip] The hop behind NGINX can stay HTTP/1.1
> Connection management is "hop-by-hop": the browser ↔ NGINX hop can be HTTP/3 while NGINX ↔ `apps/api` is HTTP/1.1 on localhost. There's no packet loss on localhost, so multiplexing buys little there.[^3]

## Check yourself

> [!question]- HTTP/2 already multiplexes. What problem does HTTP/3 still solve?
> TCP head-of-line blocking: with HTTP/2, one lost TCP packet stalls every stream until it's retransmitted. QUIC recovers loss per stream.

> [!question]- How does a browser find out a site supports HTTP/3?
> From an `Alt-Svc: h3=":443"` response header (or an HTTP/2 ALTSVC frame) on an earlier HTTP/1.1 or HTTP/2 response. Then it tries QUIC.

> [!question]- Does your API code need changes for HTTP/2 or HTTP/3?
> Normally no. The semantics (methods, status, headers) are the same, and NGINX handles the wire format.

> [!ai] Added context, not from a source
> The firewall and UDP 443 warning, the localhost multiplexing argument and the phone Wi-Fi → 4G example are general operating knowledge. HPACK is named in RFC 9113 but wasn't studied in detail here.

> [!ai] Verified (2026-11-29, curl 8.23.0 with nghttp2 1.71.0 and ngtcp2 1.26.0/nghttp3 1.19.0, `nginx:1.31.10`)
> All three versions returned 200 from the same NGINX `server` (`listen … ssl` + `listen … quic reuseport` + `http2 on`). The HTTP/1.1 exchange is a real raw socket capture, the stream IDs 1/3/5 and the pseudo-headers are real `curl -v` output, and the `Alt-Svc` header was present on every response. The lab ran on port 28443 instead of 443.

## Related

[[Networking TCP and UDP]] · [[Networking TLS and Certificates]] · [[Networking NGINX in Production]] · [[_Web Platform|Web Platform]] · [[_Caching|Caching]]

[^1]: [[src 2026-11-29 networking docs]]: RFC 9114 §1 (same semantics, new transport); RFC 9110 (HTTP Semantics)
[^2]: [[src 2026-11-29 networking docs]]: RFC 9114 §1.1–1.2 (prior versions, delegation to QUIC)
[^3]: [[src 2026-11-29 networking docs]]: MDN "Connection management in HTTP/1.x"
[^4]: [[src 2026-11-29 networking docs]]: RFC 9113 §1 (Introduction)
[^5]: [[src 2026-11-29 networking docs]]: RFC 9113 §5.1.1 (Stream Identifiers)
[^6]: [[src 2026-11-29 networking docs]]: RFC 9000 §1 (Overview), §9 (Connection Migration)
[^7]: [[src 2026-11-29 networking docs]]: RFC 9114 §3.1.1 (HTTP Alternative Services); nginx `ngx_http_v3_module` example
[^8]: [[src 2026-11-29 networking docs]]: nginx CHANGES (1.31.x)

> [!lesson-nav] Networking · 7 of 9
> [[Networking TLS and Certificates|← Previous]] · [[_Networking|Topic map]] · [[Networking NGINX Basics|Next → NGINX Basics]]
