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
aliases: [routing, longest prefix match, NAT, NAPT, reverse proxy, forward proxy, load balancer, X-Forwarded-For]
tags: [networking, routing, nat, proxy, load-balancing]
---

# Networking Routing NAT and Proxies

> [!abstract] In one breath
> **Routers** forward each packet one hop at a time by the longest matching prefix in their table. **NAT** rewrites private addresses to a public one at the edge.
> **Proxies** work one layer up. They end your HTTP connection and open a new one, so the app behind a **reverse proxy** or **load balancer** sees the proxy's IP unless headers carry the real one.

## The story

The job board's API logs every request's client IP for abuse detection. After you put NGINX in front, every request seems to come from `127.0.0.1`.
Then you read the client IP from `X-Forwarded-For`, and someone fakes theirs by sending the header themselves.
Fixing both needs a clear picture of who rewrites addresses on the way in: the café's NAT, the routers, NGINX.

## The picture

```mermaid
flowchart LR
  subgraph cafe["Café LAN 192.168.1.0/24"]
    P["Phone 192.168.1.23"]
  end
  NAT["Café router (NAT)<br/>192.168.1.23:51734 ↔ 198.51.100.7:40001"]
  INET(("Internet routers<br/>longest-prefix match,<br/>TTL − 1 per hop"))
  subgraph vm["Job board server 203.0.113.10"]
    NG["NGINX :443<br/>reverse proxy + load balancer"]
    W["apps/web 127.0.0.1:3000"]
    A1["apps/api 127.0.0.1:4001"]
    A2["apps/api 127.0.0.1:4002"]
  end
  P --> NAT --> INET --> NG
  NG --> W
  NG --> A1
  NG --> A2
```
*The packet's source address changes at the NAT. At NGINX, the whole connection is replaced by new ones to the apps.*[^1][^2][^3]

## How it works

### 1. Routing: one hop at a time
Each router looks only at the packet's **destination IP**, finds the best entry in its routing table, and sends the packet to that entry's next hop. "Forwarding in the Internet is done on a longest-match basis."[^1]
Every hop lowers the IPv4 **TTL** (time to live); if it reaches zero, "the internet datagram is destroyed". That stops packets from looping forever, and `traceroute` uses it to list the hops.[^4]

**Pattern:** longest-prefix match, as real Go code over a VPC route table (`ipdemo/main.go`):
```go
table := []route{
	{netip.MustParsePrefix("0.0.0.0/0"), "internet via NAT gateway"}, // default route: matches everything
	{netip.MustParsePrefix("10.20.0.0/16"), "local VPC"},
	{netip.MustParsePrefix("10.20.9.0/24"), "VPN to the office"},     // more specific wins
}
// lookup keeps the matching route with the most prefix bits
```
Real output:
```text
to 10.20.1.15     -> 10.20.0.0/16    (local VPC)
to 10.20.9.7      -> 10.20.9.0/24    (VPN to the office)
to 203.0.113.10   -> 0.0.0.0/0       (internet via NAT gateway)
```

> [!example]- `ipdemo/main.go`: the full addresses and routing demo
> ```go
> // IP addresses, CIDR blocks and longest-prefix-match routing with net/netip.
> package main
>
> import (
> 	"fmt"
> 	"net/netip"
> )
>
> type route struct {
> 	prefix netip.Prefix
> 	via    string
> }
>
> // lookup picks the matching route with the longest prefix, like a router does.
> func lookup(table []route, dst netip.Addr) route {
> 	best := route{prefix: netip.Prefix{}, via: "no route"}
> 	for _, r := range table {
> 		if r.prefix.Contains(dst) && r.prefix.Bits() > best.prefix.Bits() {
> 			best = r
> 		}
> 	}
> 	return best
> }
>
> func main() {
> 	for _, s := range []string{"10.20.1.15", "172.31.255.1", "192.168.1.10", "8.8.8.8", "127.0.0.1", "::1", "fd00::1", "2606:4700:10::6814:179a"} {
> 		a := netip.MustParseAddr(s)
> 		fmt.Printf("%-24s v6=%-5v private=%-5v loopback=%v\n", s, a.Is6(), a.IsPrivate(), a.IsLoopback())
> 	}
>
> 	p := netip.MustParsePrefix("10.20.1.0/24") // the job board's app subnet
> 	fmt.Println(p, "first", p.Masked().Addr(), "contains 10.20.1.200?", p.Contains(netip.MustParseAddr("10.20.1.200")), "contains 10.20.2.1?", p.Contains(netip.MustParseAddr("10.20.2.1")))
> 	fmt.Println("/24 holds", 1<<(32-p.Bits()), "addresses; /16 holds", 1<<(32-16))
>
> 	// A VPC route table: more specific routes win over the default route.
> 	table := []route{
> 		{netip.MustParsePrefix("0.0.0.0/0"), "internet via NAT gateway"},
> 		{netip.MustParsePrefix("10.20.0.0/16"), "local VPC"},
> 		{netip.MustParsePrefix("10.20.9.0/24"), "VPN to the office"},
> 	}
> 	for _, d := range []string{"10.20.1.15", "10.20.9.7", "203.0.113.10"} {
> 		r := lookup(table, netip.MustParseAddr(d))
> 		fmt.Printf("to %-14s -> %-15s (%s)\n", d, r.prefix, r.via)
> 	}
> }
> ```

### 2. NAT: many private devices, one public address
Private addresses (`192.168.x.x`, `10.x.x.x`) aren't routed on the Internet. **NAPT** (the usual home or café "NAT") maps "many network addresses and their TCP/UDP … ports … into a single network address and its TCP/UDP ports."[^2]

```mermaid
sequenceDiagram
  participant P as Phone 192.168.1.23:51734
  participant N as Café router (public 198.51.100.7)
  participant S as NGINX 203.0.113.10:443
  P->>N: src 192.168.1.23:51734 → dst 203.0.113.10:443
  Note over N: adds mapping 51734 ↔ 40001
  N->>S: src 198.51.100.7:40001 → dst 203.0.113.10:443
  S-->>N: dst 198.51.100.7:40001
  Note over N: looks up 40001, rewrites back
  N-->>P: dst 192.168.1.23:51734
```
*NAPT rewrites the source address and port on the way out, and keeps a table to reverse it on the way back. The port numbers here are illustrative.*[^2]

So from NGINX's point of view, every candidate in that café has the **same IP**. Keep that in mind when you rate-limit per IP ([[Networking NGINX in Production]]).
In the cloud, a **NAT gateway** does the same for private app servers that need to call out (to the Let's Encrypt API, say) without being reachable from outside.

### 3. Forward proxy vs reverse proxy
Both are HTTP **intermediaries**, programs that receive a request and send a new one on.[^3]

| | Forward proxy | Reverse proxy ("gateway") |
|---|---|---|
| Chosen by | the client ("usually via local configuration rules")[^3] | the site owner, invisible to the client |
| Acts for | the clients (an office's outgoing traffic) | the servers ("acts as an origin server for the outbound connection")[^3] |
| Used for | filtering, shared caching, egress control | TLS termination, load balancing, caching, one public entry point |
| Job board | not used | **NGINX** in front of `apps/web` and `apps/api` |

RFC 9110: gateways are used "to improve server performance through 'accelerator' caching, and to enable partitioning or load balancing of HTTP services across multiple machines."[^3]

### 4. Load balancers: L4 vs L7
A **load balancer** spreads requests over several copies of an app.

| | L4 (transport) | L7 (HTTP) |
|---|---|---|
| Sees | IPs and ports only | method, path, headers, cookies |
| Can route by path (`/api/` vs `/`) | no | yes |
| Ends TLS | no (passes bytes through) | usually yes |
| Example | a cloud "network load balancer", NGINX `stream` | NGINX `http` with `upstream` |

The job board uses NGINX as an L7 balancer: `/api/` goes to two `apps/api` copies, `/` to `apps/web`. Config in [[Networking NGINX in Production]].

### 5. Getting the real client IP back
NGINX opens a *new* TCP connection to the app, so the app's socket shows NGINX's address. NGINX passes the original one in headers instead.

**Pattern:** `$proxy_add_x_forwarded_for` is "the 'X-Forwarded-For' client request header field with the $remote_addr variable appended to it, separated by a comma."[^5]
```nginx
proxy_set_header X-Real-IP       $remote_addr;               # the peer NGINX actually saw
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for; # the incoming list + that peer
```

**In the job board:** a client sends a fake `X-Forwarded-For: 6.6.6.6`. What `apps/api` really received:
```text
"remoteAddr":    "127.0.0.1:59788"     ← the socket: NGINX, not the browser
"xForwardedFor": "6.6.6.6, 127.0.0.1"  ← the client's fake value, then what NGINX saw
"xRealIP":       "127.0.0.1"           ← in the lab the client was local; in production, the café's NAT IP
```
MDN: "the rightmost IP address is the IP address of the most recent proxy and the leftmost IP address is the address of the originating client (assuming well-behaved client and proxies)."[^6]
The leftmost entry is whatever the client typed. **Trust only entries added by proxies you run**, counting from the right.

> [!tip] The standard header
> RFC 7239 defines `Forwarded: for=198.51.100.7;proto=https`, a structured replacement for the `X-Forwarded-*` family.[^7] Most stacks still use `X-Forwarded-For`, `X-Forwarded-Proto` and `X-Real-IP`.

## Gotchas

> [!warning] Don't trust the header if the app is reachable directly
> "If the server can be directly connected to from the internet — even if it is also behind a trusted reverse proxy — **no part** of the X-Forwarded-For IP list can be considered trustworthy".[^6] Bind `apps/api` to `127.0.0.1` (or a private network) so only NGINX can reach it.

> [!warning] Per-IP limits hit whole offices
> Behind NAT, one public IP can be an entire café, office or mobile carrier. Set per-IP rate limits generously, and prefer per-user limits once a user is logged in.

## Check yourself

> [!question]- A router has routes for `10.0.0.0/8` and `10.20.0.0/16`. Where does a packet to `10.20.5.5` go?
> The `/16` route: both match, and the longest prefix wins.

> [!question]- Why does `apps/api` see `127.0.0.1` as the client?
> NGINX is a reverse proxy: it ends the browser's connection and opens its own to the app. The real IP only reaches the app through `X-Real-IP` or `X-Forwarded-For`.

> [!question]- Which entry of `X-Forwarded-For: 6.6.6.6, 198.51.100.7` do you trust, if NGINX is your only proxy?
> The rightmost one, `198.51.100.7`, which NGINX appended from the socket. The leftmost came from the client and may be fake.

> [!ai] Added context, not from a source
> The L4 vs L7 table, the cloud "NAT gateway" and "network load balancer" terms, and `traceroute` relying on TTL expiry are general knowledge, not from the fetched docs. The NAT port numbers in the sequence diagram are illustrative.

> [!ai] Verified (2026-11-29, Go 1.27.4, `nginx:1.31.10`)
> `ipdemo/main.go` passes `go vet` and the route lookups are real output. The `X-Forwarded-For` result is a real response from a Go backend behind NGINX 1.31.10, which received the spoofed header through `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for`.

## Related

[[Networking IP Addresses and Ports]] · [[Networking NGINX Basics]] · [[Networking NGINX in Production]] · [[_System Design|System Design]] · [[_Node Backend|Node Backend]]

[^1]: [[src 2026-11-29 networking docs]]: RFC 4632 §5.1 (longest-match forwarding)
[^2]: [[src 2026-11-29 networking docs]]: RFC 3022 (Traditional NAT, NAPT)
[^3]: [[src 2026-11-29 networking docs]]: RFC 9110 §3.7 (Intermediaries: proxy, gateway)
[^4]: [[src 2026-11-29 networking docs]]: RFC 791 (Time to Live)
[^5]: [[src 2026-11-29 networking docs]]: nginx proxy module, `$proxy_add_x_forwarded_for`
[^6]: [[src 2026-11-29 networking docs]]: MDN `X-Forwarded-For` (syntax, security and privacy concerns)
[^7]: [[src 2026-11-29 networking docs]]: RFC 7239 (Forwarded HTTP extension)

> [!lesson-nav] Networking · 5 of 9
> [[Networking DNS Resolution|← Previous]] · [[_Networking|Topic map]] · [[Networking TLS and Certificates|Next → TLS and Certificates]]
