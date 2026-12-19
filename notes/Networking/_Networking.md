---
type: map
status: draft
sources: ["[[src 2026-11-29 networking docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-02-10
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Networking, Networking map]
tags: [networking, tcp-ip, dns, http, tls, nginx]
---

# Networking

> [!abstract] What this topic is
> A practical "little networking": just enough of the TCP/IP stack, DNS, HTTP/1.1–3, TLS and NGINX to put a web app on the Internet and debug it when it breaks (sources: current RFCs incl. TLS 1.3 as RFC 9846, NGINX 1.31.10 mainline / 1.30.8 stable, Let's Encrypt docs, 2026-11).
> By the end you can follow one request from a phone to your app hop by hop, and write and debug an NGINX config that does TLS, HTTP/2 and HTTP/3, load balancing, caching and rate limiting.

## The running example

**The job board goes live at `jobs.example.com`** (the shared app in [[_Job Board|Job Board]]). One server runs NGINX in front of `apps/web` (Next.js, `:3000`) and two copies of `apps/api` (`:4001`, `:4002`).
A candidate on café Wi-Fi opens `/jobs?tag=react`. Each note follows that request through one more hop: addresses, TCP, DNS, NAT and proxies, TLS, HTTP versions, then NGINX itself.

## The journey

```mermaid
flowchart LR
  subgraph map["The map"]
    A["Networking Overview"]
  end
  subgraph wire["Down the stack"]
    B["Networking IP Addresses and Ports"] --> C["Networking TCP and UDP"]
  end
  subgraph find["Finding and reaching the server"]
    D["Networking DNS Resolution"] --> E["Networking Routing NAT and Proxies"]
  end
  subgraph talk["Talking securely and fast"]
    F["Networking TLS and Certificates"] --> G["Networking HTTP Versions"]
  end
  subgraph nginx["Running the front door"]
    H["Networking NGINX Basics"] --> I["Networking NGINX in Production"]
  end
  A --> B
  C --> D
  E --> F
  G --> H
  class A,B,C,D,E,F,G,H,I internal-link
```
*Click a box to open that note. Read left to right: each note is one more hop of the same request.*

## Reading order

| # | Note | You'll learn | The job board gets… |
|---|---|---|---|
| 1 | [[Networking Overview]] | the 4 layers, encapsulation, one request end to end | a map of every hop |
| 2 | [[Networking IP Addresses and Ports]] | IPv4/IPv6, CIDR, private ranges, ports, sockets, `127.0.0.1` vs `0.0.0.0` | an API container reachable from outside |
| 3 | [[Networking TCP and UDP]] | the 3-way handshake, reliability, TIME-WAIT, UDP, refused vs timeout | the transport under HTTP and DNS |
| 4 | [[Networking DNS Resolution]] | resolvers vs authoritative servers, record types, TTL, `dig` | `jobs.example.com` pointing at the server, and a safe migration plan |
| 5 | [[Networking Routing NAT and Proxies]] | longest-prefix routing, NAT, forward vs reverse proxy, L4/L7 balancers, `X-Forwarded-For` | the real client IP, safely |
| 6 | [[Networking TLS and Certificates]] | the TLS 1.3 handshake, chains, Let's Encrypt, ACME challenges, shrinking lifetimes | HTTPS with auto-renewing certificates |
| 7 | [[Networking HTTP Versions]] | HTTP/1.1 vs HTTP/2 vs HTTP/3, head-of-line blocking, QUIC, ALPN, `Alt-Svc` | HTTP/2 and HTTP/3 for candidates on bad Wi-Fi |
| 8 | [[Networking NGINX Basics]] | config tree, server selection, location matching, `proxy_pass` slash rule, proxy headers | one site routing `/` to web and `/api/` to the API |
| 9 | [[Networking NGINX in Production]] | `upstream` balancing, failover, TLS termination, caching, rate limiting, header inheritance | a launch-ready front door |

## Practice

Coming next: no scenarios or capstone yet.

| Kind | Note | Trains |
|---|---|---|
| — | none yet | — |

## Reference

- Lab tools used in every note: `curl -v` (TCP, TLS, HTTP), `openssl s_client` (TLS only), `dig` (DNS), `nginx -t` (config). The tools themselves have *no topic yet*.
- Source: [[src 2026-11-29 networking docs]]

## Related topics

- [[_Web Platform|Web Platform]]: what the browser does with the response
- [[_Caching|Caching]]: HTTP caching rules behind `proxy_cache`
- [[_System Design|System Design]]: load balancers and proxies at scale
- [[_Node Backend|Node Backend]] and [[_Hono|Hono]]: the `apps/api` behind NGINX
- [[_Next.js|Next.js]]: the `apps/web` behind NGINX
- [[_Auth Concepts|Auth Concepts]]: why cookies and tokens need HTTPS
- [[_Go|Go]]: the language of the lab's demo programs
- Docker, certbot, Kubernetes ingress: *no topic yet*

## Not covered yet

- BGP and how networks find each other on the Internet
- IPv6 details (neighbor discovery, SLAAC), ARP and the link layer
- TCP congestion-control algorithms (CUBIC, BBR) and tuning (buffers, `somaxconn`)
- DNSSEC, encrypted DNS (DoH, RFC 8484, is in raw but not taught), split-horizon DNS
- QUIC internals (RFC 9001/9002), Encrypted Client Hello, mutual TLS (client certificates)
- CDNs and anycast, WebSockets through NGINX, gRPC proxying
- NGINX `stream` module (L4 proxying), the new control API and JSON module, active health checks, `map`/`geo`, logging and metrics
- Firewalls, VPNs, `iptables`/`nftables`

> [!lesson-nav] Networking
> [[Code Quality CI|← Previous]] · [[index|All topics]] · [[Networking Overview|Next → Overview]]
