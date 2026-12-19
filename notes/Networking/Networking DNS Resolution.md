---
type: concept
status: draft
sources: ["[[src 2026-11-29 networking docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2028-11-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [DNS, DNS lookup, DNS records, TTL, recursive resolver, dig]
tags: [networking, dns]
---

# Networking DNS Resolution

> [!abstract] In one breath
> **DNS** (Domain Name System) turns `jobs.example.com` into an IP address. It asks a chain of servers (root → `.com` → the domain's own servers) and caches every answer for its **TTL**.
> TTLs are why a DNS change "takes a while", and also why you lower them *before* a migration, not during it.

## The story

The job board is moving from an old server to a new one. You change the `A` record for `jobs.example.com` to the new IP. Half the candidates still reach the old server for an hour.
Nothing is broken. Resolvers all over the world cached the old answer and will keep it until its TTL runs out. To plan a move like this, you need to know who asks whom and who caches what.

## The picture

```mermaid
sequenceDiagram
  participant B as Browser / OS stub
  participant R as Recursive resolver (ISP, 1.1.1.1…)
  participant Root as Root server (.)
  participant TLD as .com server
  participant Auth as example.com authoritative
  B->>R: jobs.example.com A?
  Note over R: cache miss
  R->>Root: jobs.example.com A?
  Root-->>R: referral: ask a.gtld-servers.net (com. NS)
  R->>TLD: jobs.example.com A?
  TLD-->>R: referral: ask the example.com NS servers
  R->>Auth: jobs.example.com A?
  Auth-->>R: 203.0.113.10, TTL 300
  R-->>B: 203.0.113.10 (and caches it for 300 s)
```
*The resolver does the walking (iterative queries) on your behalf (a recursive query from you). The next candidate's lookup is answered from cache.*[^1]

## How it works

### 1. Two kinds of DNS server
- **Authoritative servers** hold the real records for a zone (`example.com`). They answer only for their zones.
- **Recursive resolvers** (your ISP's, `1.1.1.1`, `8.8.8.8`) chase the answer for clients and cache it.

RFC 1034 names both styles: "'recursive', in which the first server pursues the query for the client at another server, and 'iterative', in which the server refers the client to another server and lets the client pursue the query."[^1]

### 2. Walking the tree, for real
`dig +trace` does the resolver's walk itself. This is real output for `example.com` on 2026-11-29, trimmed:
```text
.             29216   IN NS  a.root-servers.net.        ← start at the root (13 names, a–m)
com.          172800  IN NS  a.gtld-servers.net.        ← the root refers us to .com
example.com.  172800  IN NS  hera.ns.cloudflare.com.    ← .com refers us to the domain's servers
example.com.  300     IN A   172.66.147.243             ← the authoritative answer, TTL 300
example.com.  300     IN A   104.20.23.154
```

### 3. Record types you will touch

| Type | Holds | The job board's record |
|---|---|---|
| `A` | IPv4 address | `jobs.example.com. 300 IN A 203.0.113.10` |
| `AAAA` | IPv6 address | `jobs.example.com. 300 IN AAAA 2001:db8::10` |
| `CNAME` | "this name is an alias of that name" | `www.jobs.example.com. CNAME jobs.example.com.` |
| `NS` | which servers are authoritative | `example.com. NS hera.ns.cloudflare.com.` (real) |
| `TXT` | free text: verification, SPF, ACME | `_acme-challenge.jobs.example.com. TXT "…"` |
| `CAA` | which certificate authorities may issue | `jobs.example.com. CAA 0 issue "letsencrypt.org"` |
| `MX` | mail servers | (the job board's email provider) |
[^2]

Real `CAA` records do exist: `letsencrypt.org` lists six CAs that may issue for it, among them `0 issue "letsencrypt.org"` (dig, 2026-11-29).

### 4. TTL: how long anyone may cache
"The meaning of the TTL field is a time limit on how long an RR can be kept in a cache."[^3] (An **RR** is a resource record, one line like the ones above.)
You can watch it count down. The authoritative server said `300`, and a cached copy at `1.1.1.1` a moment later said:
```text
example.com.   139   IN  A   172.66.147.243     ← 161 s already used up in the cache
```

**Pattern: the migration playbook**, straight from the RFC: "If a change can be anticipated, the TTL can be reduced prior to the change … and then increased back to its former value following the change."[^3]

**In the job board:**
1. A day before: lower `jobs.example.com A` from `3600` to `60`. Wait at least the *old* TTL (1 h) so every cache picks up the short one.
2. Move day: point the `A` record at the new server. Within about 60 s, everyone follows.
3. After: raise the TTL back to `3600` to cut lookup traffic and latency.

### 5. Tools

```bash
dig jobs.example.com A +short               # just the answer
dig @1.1.1.1 jobs.example.com AAAA          # ask a specific resolver
dig +trace jobs.example.com                 # walk root → TLD → authoritative yourself
dig _acme-challenge.jobs.example.com TXT    # check a DNS-01 challenge (see TLS note)
```

## Gotchas

> [!warning] Lowering the TTL on move day is too late
> The caches already hold the old record with the *old* TTL, so the lower value only takes effect after that expires. Lower it at least one old-TTL ahead.

> [!warning] Your machine may not ask the resolver you think
> Browsers, the OS, Docker and corporate VPNs each have their own caches and resolver settings. When `dig` and the browser disagree, ask a public resolver directly (`dig @1.1.1.1`) to see what the world sees.

> [!warning] A CNAME can't share its name
> A name with a `CNAME` can't also have other records. That's why the bare domain (`example.com`) usually can't be a `CNAME`, and DNS providers offer workarounds ("ALIAS" or "flattening").

## Check yourself

> [!question]- You changed an A record 10 minutes ago and some users still hit the old IP. What's happening, and what do you do next time?
> Resolvers cached the old record for its TTL. Next time, lower the TTL at least one old-TTL before the change.

> [!question]- Who does the iterative walking: your laptop or the resolver?
> Normally the recursive resolver. Your laptop's stub sends one recursive query and gets the final answer (or `dig +trace` does the walk itself).

> [!ai] Added context, not from a source
> The fetched RFCs 1034/1035 define `A`, `CNAME`, `NS`, `MX` and `TXT`. The meanings of `AAAA` (RFC 3596) and `CAA` (RFC 8659) are from general knowledge, though both were seen in real `dig` output. The CNAME-exclusivity rule, the "ALIAS/flattening" workaround, the migration timing (waiting one old-TTL) and the multi-cache warning are standard DNS operations practice, not quotes from the fetched RFC text. Encrypted DNS (DoH, RFC 8484) is fetched in raw but not covered here.

> [!ai] Verified (2026-11-29, dig 9.20.31)
> The `+trace` output, the TTL countdown (300 → 139), the `NS`, `A`, `AAAA` and `CAA` records are real `dig` output against the live DNS on 2026-11-29. They are **dated**: `example.com`'s addresses and name servers can change. `jobs.example.com` and `203.0.113.10` are documentation names and addresses.

## Related

[[Networking Overview]] · [[Networking TLS and Certificates]] (DNS-01, CAA) · [[Networking Routing NAT and Proxies]] · [[_Caching|Caching]]

[^1]: [[src 2026-11-29 networking docs]]: RFC 1034 §2.3 (recursive vs iterative); MDN glossary DNS
[^2]: [[src 2026-11-29 networking docs]]: RFC 1034 §3.6 (resource records, CNAME); Let's Encrypt Challenge Types (`_acme-challenge` TXT)
[^3]: [[src 2026-11-29 networking docs]]: RFC 1034 §3.6 (TTL)

> [!lesson-nav] Networking · 4 of 9
> [[Networking TCP and UDP|← Previous]] · [[_Networking|Topic map]] · [[Networking Routing NAT and Proxies|Next → Routing NAT and Proxies]]
