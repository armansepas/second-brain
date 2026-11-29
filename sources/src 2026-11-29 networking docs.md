---
type: source
status: draft
sources: []
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-02-10
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Networking docs, networking RFCs, nginx docs, Let's Encrypt docs]
tags: [networking, tcp, dns, http, tls, nginx]
---

# Networking docs

## Origin

- **What:** a bundle of primary sources for a practical networking topic, fetched 2026-11-29.
  - **IETF RFCs** (plain text from rfc-editor.org): 1122 (Internet host layers), 791 (IPv4), 8200 + 4291 (IPv6), 1918 (private addresses), 4632 (CIDR), 6335 (port ranges), 768 (UDP), 9293 (TCP, Aug 2022), 1034 + 1035 (DNS), 8484 (DNS over HTTPS), 3022 (NAT), 7239 (Forwarded header), 9110 (HTTP semantics), 9112 (HTTP/1.1), 9113 (HTTP/2), 9114 (HTTP/3), 9000 (QUIC), **9846 (TLS 1.3, July 2026, obsoletes 8446)**, 8446 (kept for history), 8555 (ACME), 6797 (HSTS).
  - **nginx.org docs** (HTML → text): How nginx processes a request, Server names, Beginner's guide, Load balancing, Configuring HTTPS servers, and the modules `core`, `proxy`, `upstream`, `ssl`, `v2`, `v3`, `limit_req`, `headers`, `acme`. Plus `CHANGES` (mainline) and `CHANGES-1.30` (stable).
  - **MDN** (raw markdown from `mdn/content`, main branch, fetched 2026-11-29; the commit SHA could not be read because the GitHub API was rate-limited): HTTP overview, Evolution of HTTP, Connection management in HTTP/1.x, Proxy servers and tunneling, `X-Forwarded-For`, `Strict-Transport-Security`, glossary DNS, TCP, UDP, QUIC, TLS, IP address, Port.
  - **Let's Encrypt** (letsencrypt.org HTML → text): How It Works (updated 2025-08-02), Challenge Types (2026-02-12), Chains of Trust (2026-11-11), FAQ (2025-04-28), Rate Limits (2026-08-05), and blog posts "Decreasing Certificate Lifetimes to 45 Days" (2025-12-02), "64-Day Certificate Lifetimes Coming Feb 2027" (2026-10-07), "Native ACME Support Comes to NGINX" (2025-09-11), "OCSP Service Has Reached End of Life" (2025-08-06).
  - **Go standard library docs** (read locally with `go doc`, Go 1.27.4): `net/netip.Addr.IsPrivate`.
- **Sites:** https://www.rfc-editor.org · https://nginx.org/en/docs/ · https://developer.mozilla.org · https://letsencrypt.org/docs/
- **Authors:** IETF working groups (TLS 1.3: E. Rescorla; TCP: W. Eddy, ed.; HTTP: R. Fielding, M. Nottingham, J. Reschke, eds.), F5/nginx, Mozilla MDN contributors, ISRG/Let's Encrypt.
- **Versions at capture:** nginx **1.31.10 mainline** (2026-11-23) and **1.30.8 stable**. The lab used the `nginx:1.31.10` Docker image (built with OpenSSL 3.5.7, running 3.5.9). Also curl 8.23.0 (with nghttp2 and ngtcp2/nghttp3), OpenSSL 4.1.0, dig 9.20.31 and Go 1.27.4.
- **Raw copy:** `raw/2026-11-29 networking-docs/` (safe to delete once reviewed; the quotes below hold the key claims).

## Summary

The Internet stack is four layers (link, internet, transport, application). IP moves datagrams with no guarantees, TCP adds a reliable in-order byte stream on top via a three-way handshake, and UDP adds only ports and a checksum.
DNS maps names to addresses through a cached, delegated hierarchy. HTTP has one set of semantics carried by three wire formats: HTTP/1.1 (text), HTTP/2 (binary, multiplexed over TCP) and HTTP/3 (over QUIC, which runs on UDP and builds in TLS 1.3). TLS 1.3 is now RFC 9846.
NGINX picks a `server` by address, port and `Host`, then a `location` by prefix or regex. It reverse-proxies to `upstream` groups (weighted round-robin by default, keepalive on by default since 1.29.7), terminates TLS, caches, rate-limits and adds headers. Let's Encrypt issues certificates over ACME after an HTTP-01, DNS-01 or TLS-ALPN-01 challenge, and lifetimes are getting shorter (90 → 64 days on 2027-02-10 → 45 days in 2028).

## Key quotes

### Layers, IP, ports
- "The protocol layers used in the Internet architecture are as follows: Application Layer … Transport Layer … Internet Layer … Link Layer" (RFC 1122 §1.1.3)
- "IP is a connectionless or datagram internetwork service, providing no end-to-end delivery guarantees. Thus, IP datagrams may arrive at the destination host damaged, duplicated, out of order, or not at all. The layers above IP are responsible for reliable delivery service when it is required." (RFC 1122 §1.1.3)
- "The application layer of the Internet suite essentially combines the functions of the top two layers -- Presentation and Application -- of the OSI reference model." (RFC 1122 §1.1.3)
- "The Time to Live is an indication of an upper bound on the lifetime of an internet datagram. … If the time to live reaches zero before the internet datagram reaches its destination, the internet datagram is destroyed." (RFC 791)
- "IPv6 addresses are 128-bit identifiers for interfaces and sets of interfaces" (RFC 4291 §2)
- "10.0.0.0 - 10.255.255.255 (10/8 prefix) · 172.16.0.0 - 172.31.255.255 (172.16/12 prefix) · 192.168.0.0 - 192.168.255.255 (192.168/16 prefix)" (RFC 1918 §3)
- "Forwarding in the Internet is done on a longest-match basis." (RFC 4632 §5.1)
- "the System Ports, also known as the Well Known Ports, from 0-1023 … the User Ports, also known as the Registered Ports, from 1024-49151 … the Dynamic Ports, also known as the Private or Ephemeral Ports, from 49152-65535 (never assigned)" (RFC 6335 §6)
- "IsPrivate reports whether ip is a private address, according to RFC 1918 (IPv4 addresses) and RFC 4193 (IPv6 addresses). That is, it reports whether ip is in 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, or fc00::/7." · "IsPrivate does not describe a security property of addresses, and should not be used for access control." (Go `net/netip` docs)
- "Network Address Port Translation, or NAPT is a method by which many network addresses and their TCP/UDP … ports are translated into a single network address and its TCP/UDP ports." (RFC 3022 abstract)

### TCP and UDP
- "TCP provides a reliable, in-order, byte-stream service to applications." (RFC 9293 §2.2)
- "TCP reliability consists of detecting packet losses (via sequence numbers) and errors (via per-segment checksums), as well as correction via retransmission." (RFC 9293 §2.2)
- "TCP uses port numbers to identify application services and to multiplex distinct flows between hosts." (RFC 9293 §2.2)
- "A connection is defined by a pair of sockets." (RFC 9293 §3.4.1)
- "The principal reason for the three-way handshake is to prevent old duplicate connection initiations from causing confusion." (RFC 9293 §3.5)
- "When a connection is closed actively, it MUST linger in the TIME-WAIT state for a time 2xMSL (Maximum Segment Lifetime)" (RFC 9293 §3.6) · "For this specification the MSL is taken to be 2 minutes." (RFC 9293 §3.4.2)
- Window: "The number of data octets beginning with the one indicated in the acknowledgment field that the sender of this segment is willing to accept." (RFC 9293 §3.1)
- "This protocol provides a procedure for application programs to send messages to other programs with a minimum of protocol mechanism. The protocol is transaction oriented, and delivery and duplicate protection are not guaranteed." (RFC 768)

### DNS
- "The most prominent function of DNS is the translation of human-friendly domain names (such as mozilla.org) to a numeric IP address" (MDN glossary DNS)
- "'recursive', in which the first server pursues the query for the client at another server, and 'iterative', in which the server refers the client to another server and lets the client pursue the query." (RFC 1034 §2.3)
- "The meaning of the TTL field is a time limit on how long an RR can be kept in a cache. … If a change can be anticipated, the TTL can be reduced prior to the change to minimize inconsistency during the change" (RFC 1034 §3.6)

### HTTP
- "A 'gateway' (a.k.a. 'reverse proxy') is an intermediary that acts as an origin server for the outbound connection but translates received requests and forwards them inbound to another server or servers." (RFC 9110 §3.7)
- "A 'proxy' is a message-forwarding agent that is chosen by the client, usually via local configuration rules" (RFC 9110 §3.7)
- "HTTP/1.1 [HTTP/1.1] added request pipelining, but this only partially addressed request concurrency and still suffers from application-layer head-of-line blocking." (RFC 9113 §1)
- "Note, however, that TCP head-of-line blocking is not addressed by this protocol." (RFC 9113 §1)
- "Streams initiated by a client MUST use odd-numbered stream identifiers" (RFC 9113 §5.1.1)
- "because the parallel nature of HTTP/2's multiplexing is not visible to TCP's loss recovery mechanisms, a lost or reordered packet causes all active transactions to experience a stall" (RFC 9114 §1.1)
- "QUIC also incorporates TLS 1.3 ([TLS]) at the transport layer" (RFC 9114 §1.2)
- "An HTTP origin can advertise the availability of an equivalent HTTP/3 endpoint via the Alt-Svc HTTP response header field … Alt-Svc: h3=":50781"" (RFC 9114 §3.1.1)
- "QUIC packets are carried in UDP datagrams" · "Connection migration uses connection identifiers to allow connections to transfer to a new network path." (RFC 9000 §1)
- "HTTP pipelining is not activated by default in modern browsers" · "pipelining has been superseded by a better algorithm, multiplexing, that is used by HTTP/2." (MDN, Connection management in HTTP/1.x)
- "If the server can be directly connected to from the internet — even if it is also behind a trusted reverse proxy — no part of the X-Forwarded-For IP list can be considered trustworthy" (MDN, X-Forwarded-For)
- "The host must send the Strict-Transport-Security header over HTTPS only, not insecure HTTP." (MDN, Strict-Transport-Security)

### TLS and certificates
- "This document obsoletes RFC 8446, which specified TLS 1.3." (RFC 9846 abstract, July 2026)
- "This document is a minor update to TLS 1.3 that retains the same version number and is backward compatible." · "Forbid negotiating TLS 1.0 and 1.1 as they are now deprecated" (RFC 9846 §1.2)
- "Static RSA and Diffie-Hellman cipher suites have been removed; all public-key based key exchange mechanisms now provide forward secrecy." · "All handshake messages after the ServerHello are now encrypted." (RFC 9846 §1.3)
- "0-RTT … This data is not forward secret … There are no guarantees of non-replay between connections." (RFC 9846 §2.3)
- "The sender's certificate MUST come in the first CertificateEntry in the list. Each following certificate SHOULD directly certify the one immediately preceding it." (RFC 9846 §4.5.1)
- "ACME allows a client to request certificate management actions using a set of JavaScript Object Notation (JSON) messages carried over HTTPS." (RFC 8555 §4)
- "First, the ACME client proves to the Certificate Authority (CA) that the web server controls a domain. After that the client can request or revoke certificates for that domain." (LE, How It Works)
- "The HTTP-01 challenge can only be done on port 80." · "This challenge cannot be used to issue wildcard certificates." · DNS-01: "It also allows you to issue wildcard certificates." (LE, Challenge Types)
- "Our default certificates are valid for 90 days." · "Subscribers can opt in to short-lived certificates which are valid for six days." (LE FAQ)
- "On February 10, 2027, all Let's Encrypt subscribers will move to certificates with 64 day lifetimes by default" · "renew at approximately ⅔ of the lifetime" · "default lifetimes of 45 days in 2028" (LE blog, 2026-10-07)
- "Going forward, we will publish revocation information exclusively via Certificate Revocation Lists (CRLs)." (LE blog, 2025-08-06, OCSP end of life)
- "On August 12, the popular open source web server NGINX announced support for ACME with their official ngx_http_acme module" (LE blog, 2025-09-11)
- "EE ← YE1 ← Root YE ← ISRG Root X2 ← ISRG Root X1 (Default)" (LE, Chains of Trust, 2026-11-11)

### NGINX
- "nginx tests only the request's header field 'Host' to determine which server the request should be routed to. If its value does not match any server name, or the request does not contain this header field at all, then nginx will route the request to the default server for this port." (How nginx processes a request)
- "the default server is a property of the listen port and not of the server name." (same)
- "nginx first checks locations defined using the prefix strings (prefix locations). Among them, the location with the longest matching prefix is selected and remembered. Then regular expressions are checked, in the order of their appearance in the configuration file." (core module, `location`)
- "If the longest matching prefix location has the '^~' modifier, then regular expressions and predicate locations are not checked." · "using the '=' modifier it is possible to define an exact match of URI and location. If an exact match is found, the search terminates." (core module)
- "A location can be defined by a prefix string, a regular expression, or a predicate (1.31.5)." (core module, mainline only)
- "If the proxy_pass directive is specified with a URI, then … the part of a normalized request URI matching the location is replaced by a URI specified in the directive" (proxy module)
- "By default, the header fields 'Host' and 'Connection' from the original request are not passed to the proxied server." (proxy module, `proxy_set_header`)
- "Since 1.29.7, version 1.1 is used by default. Before 1.29.7, version 1.0 was used by default." (proxy module, `proxy_http_version`)
- "Change: now ngx_http_proxy_module supports keepalive by default; the default value for 'proxy_http_version' is '1.1'; the 'Connection' proxy header is not sent by default anymore." (CHANGES 1.29.7, 2026-03-24)
- "By default, requests are distributed between the servers using a weighted round-robin balancing method." (upstream module)
- "Defines the name and size of the shared memory zone that keeps the group's configuration and run-time state that are shared between worker processes." (upstream module, `zone`)
- "If the response from a particular server fails with an error, nginx will mark this server as failed, and will try to avoid selecting this server for subsequent inbound requests for a while." (Load balancing, Health checks)
- "The limitation is done using the 'leaky bucket' method." · `limit_req_status` default `503` (limit_req module)
- "These directives are inherited from the previous configuration level if and only if there are no add_header directives defined on the current level." · `add_header_inherit … merge` (1.29.3) (headers module)
- "The server certificate must appear before the chained certificates in the combined file" (Configuring HTTPS servers)
- `ssl_protocols` default: `TLSv1.2 TLSv1.3` (ssl module)
- "for better compatibility it's recommended to use the same port for http/3 and https" (v3 module example)
- "The ngx_http_acme_module module implements the automatic certificate management (ACMEv2) protocol." (acme module)

## Notes created

[[_Networking|Networking]] (entry) · [[Networking Overview]] · [[Networking IP Addresses and Ports]] · [[Networking TCP and UDP]] · [[Networking DNS Resolution]] · [[Networking Routing NAT and Proxies]] · [[Networking TLS and Certificates]] · [[Networking HTTP Versions]] · [[Networking NGINX Basics]] · [[Networking NGINX in Production]]

## Not captured yet

BGP and inter-domain routing · IPv6 neighbor discovery · TCP congestion-control algorithms (RFC 5681, CUBIC, BBR) · DNSSEC · QUIC loss recovery (RFC 9002) and QUIC-TLS (RFC 9001) · HTTP caching semantics (RFC 9111) · Encrypted Client Hello · NGINX `stream` module (L4 proxying), the control API and the JSON module
