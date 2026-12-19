---
type: concept
status: draft
sources: ["[[src 2026-11-29 networking docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2028-11-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior]
aliases: [TCP/IP model, Internet protocol suite, network layers, what happens when you type a URL]
tags: [networking, tcp-ip]
---

# Networking Overview

> [!abstract] In one breath
> The Internet is four layers stacked on each other: **link** (one hop on a wire or Wi-Fi), **internet** (IP: addresses and best-effort delivery), **transport** (TCP or UDP: ports, and reliability if you want it) and **application** (DNS, TLS, HTTP).
> Every "my site is down" problem lives in one of those layers, and knowing which one tells you which tool to reach for.

## The story

The job board ([[_Job Board|Job Board]]) is going live at `https://jobs.example.com`. A candidate on café Wi-Fi opens `/jobs?tag=react`.
Between their tap and the first job card there are a DNS lookup, a TCP or QUIC handshake, a TLS handshake, an HTTP request, NGINX, and the `apps/web` and `apps/api` processes.
When it breaks ("works on my machine", "502", "certificate error", "slow on mobile"), you need a map of those hops. This topic is that map, one hop per note.

## The picture

```mermaid
flowchart TB
  subgraph app["Application layer"]
    A1["DNS: name → IP"]
    A2["TLS: encrypt + prove identity"]
    A3["HTTP: GET /jobs?tag=react"]
  end
  subgraph tr["Transport layer"]
    T1["TCP: reliable byte stream"]
    T2["UDP: bare datagrams (QUIC rides on it)"]
  end
  subgraph inet["Internet layer"]
    I1["IP: addresses, routing, TTL, no guarantees"]
  end
  subgraph link["Link layer"]
    L1["Ethernet / Wi-Fi: one hop to the next router"]
  end
  app --> tr --> inet --> link
```
*Each layer only talks to the layers next to it. HTTP never sees a Wi-Fi frame, and IP never sees a URL.*[^1]

## How it works

### 1. Four layers, each with one job
RFC 1122 names exactly four layers for the Internet architecture.[^1] The older 7-layer **OSI model** is a teaching model; the Internet's application layer "essentially combines" OSI's top layers.[^1]

| Layer | Its one job | Examples | The job board's version |
|---|---|---|---|
| Application | what the programs say | DNS, HTTP, TLS | `GET /api/jobs` |
| Transport | which program, and reliability | TCP, UDP | TCP to port 443 |
| Internet | which machine, across many networks | IPv4, IPv6, ICMP | packets to `jobs.example.com`'s IP |
| Link | the next hop only | Ethernet, Wi-Fi | café Wi-Fi to the café router |

### 2. IP promises nothing
IP is "a connectionless or datagram internetwork service, providing no end-to-end delivery guarantees". Packets may arrive "damaged, duplicated, out of order, or not at all".[^1]
That is a design choice: the layers above add reliability only when they need it. TCP adds it. UDP doesn't. See [[Networking TCP and UDP]].

### 3. Encapsulation: each layer wraps the one above
**Pattern:** going down the stack, each layer adds its own header in front of the data. Going up on the other side, each layer strips its header and hands the rest up.

```text
[ Wi-Fi frame [ IP header [ TCP header [ TLS record [ HTTP request ] ] ] ] ]
  link          internet    transport    application (TLS wraps HTTP)
```

**In the job board:** the HTTP text `GET /jobs?tag=react` gets encrypted into TLS records, cut into TCP segments for port 443, and put in IP packets addressed to the server.
Every router on the way only reads the IP header. Only NGINX, at the end, opens the TLS and reads the HTTP.[^2]

### 4. One request, every hop
This is the whole topic in one diagram. Each row is explained in a later note.

```mermaid
sequenceDiagram
  participant B as Browser
  participant R as DNS resolver
  participant N as NGINX (jobs.example.com)
  participant W as apps/web
  participant A as apps/api
  B->>R: jobs.example.com A/AAAA?
  R-->>B: 203.0.113.10 (cached for the TTL)
  B->>N: TCP SYN to :443
  N-->>B: SYN-ACK
  B->>N: ACK + TLS ClientHello (SNI jobs.example.com, ALPN h2)
  N-->>B: ServerHello, certificate chain, Finished
  B->>N: GET /jobs?tag=react (HTTP/2, encrypted)
  N->>W: proxy_pass (HTTP/1.1, plain, on localhost)
  W->>N: page
  N-->>B: 200 OK + Alt-Svc h3 (next time: HTTP/3 over QUIC)
  B->>N: GET /api/jobs?tag=react
  N->>A: upstream api (round-robin)
  A->>N: JSON
  N-->>B: 200 (maybe from NGINX's cache)
```
*DNS, then a transport handshake, then a TLS handshake, then HTTP. NGINX ends the encrypted connection and opens new plain ones to the apps.*[^2][^3]

## Which note covers which hop

| Hop | Breaks as | Note |
|---|---|---|
| addresses and ports | "connection refused", works on localhost only | [[Networking IP Addresses and Ports]] |
| TCP / UDP | timeouts, resets, slow first byte | [[Networking TCP and UDP]] |
| DNS | "can't resolve", old IP after a migration | [[Networking DNS Resolution]] |
| routing, NAT, proxies | wrong client IP in logs, 502 | [[Networking Routing NAT and Proxies]] |
| TLS | certificate errors, expired certificate | [[Networking TLS and Certificates]] |
| HTTP versions | slow pages on bad networks | [[Networking HTTP Versions]] |
| NGINX | 404 from the wrong `location`, missing headers | [[Networking NGINX Basics]] · [[Networking NGINX in Production]] |

> [!tip] The first debugging question
> "Which layer failed?" A DNS error, a refused TCP connection, a TLS error and an HTTP 502 are four different problems, and each tool shows a different layer: `dig` for DNS, `curl -v` for TCP, TLS and HTTP, `openssl s_client` for TLS only.

## Gotchas

> [!warning] "The network" is not one thing
> A 502 from NGINX means the browser → NGINX path worked fine. It's NGINX → app that failed. Read the error for *which hop* reported it before you touch anything.

## Check yourself

> [!question]- Which layer adds reliability (retransmits, ordering) on the Internet?
> The transport layer, and only if you choose TCP (or QUIC on top of UDP). IP itself makes no delivery guarantees.

> [!question]- Does a router in the middle of the Internet read the HTTP path `/jobs`?
> No. Routers forward by the IP header. Above that, the TLS layer encrypts the HTTP, so only the TLS endpoint (NGINX) can read the path.

> [!ai] Added context, not from a source
> The `[ frame [ IP [ TCP [ TLS [ HTTP ] ] ] ] ]` wrapping and the "which layer failed?" checklist are standard teaching shorthand, not quotes. `203.0.113.10` is a documentation address (TEST-NET-3), used here so no real server is implied.

## Related

[[Networking IP Addresses and Ports]] · [[Networking TCP and UDP]] · [[Networking HTTP Versions]] · [[_Web Platform|Web Platform]] · [[_System Design|System Design]]

[^1]: [[src 2026-11-29 networking docs]]: RFC 1122 §1.1.3 (Internet Protocol Suite)
[^2]: [[src 2026-11-29 networking docs]]: RFC 9110 §3.7 (Intermediaries); nginx "How nginx processes a request"
[^3]: [[src 2026-11-29 networking docs]]: RFC 9293 §3.5, RFC 9846 §2, RFC 9114 §3.1.1

> [!lesson-nav] Networking · 1 of 9
> [[_Networking|← Previous]] · [[_Networking|Topic map]] · [[Networking IP Addresses and Ports|Next → IP Addresses and Ports]]
