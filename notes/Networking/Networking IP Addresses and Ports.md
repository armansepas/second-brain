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
aliases: [IP address, CIDR, private IP ranges, port numbers, ephemeral ports, socket, 0.0.0.0 vs 127.0.0.1]
tags: [networking, ip, ports]
---

# Networking IP Addresses and Ports

> [!abstract] In one breath
> An **IP address** names a machine's network interface. A **port** names one program on it. A connection is the pair `client ip:port ↔ server ip:port`.
> Most "it works on localhost but not from outside" bugs come down to one of three things: the wrong address range, a server bound to the wrong address, or a port nobody listens on.

## The story

The job board's `apps/api` runs fine on your laptop at `http://localhost:4000`. You put it in a Docker container, publish port 4000, and `curl` from the host gets *connection reset*.
The process is up and the port is published. The bug is one word in the code: the server listens on `127.0.0.1`, not `0.0.0.0`. To see why, you need addresses, ports and sockets.

## The picture

```mermaid
flowchart LR
  C["Browser<br/>198.51.100.7 : 51734<br/>(ephemeral port, picked by the OS)"]
  S["NGINX<br/>203.0.113.10 : 443<br/>(well-known port)"]
  C -- "TCP connection = this pair of sockets" --> S
```
*A connection is identified by both ends: two addresses and two ports.*[^1]

## How it works

### 1. IP addresses: IPv4 and IPv6
- **IPv4** is 32 bits, written as four numbers: `203.0.113.10`.
- **IPv6** is 128 bits, written as hex groups: `2606:4700:10::6814:179a` (`::` stands for a run of zero groups).[^2]

A real lookup returns both kinds: `example.com` had two A (IPv4) and two AAAA (IPv6) records on 2026-11-29 (see [[Networking DNS Resolution]]).

### 2. CIDR: an address block is a prefix
**CIDR** (Classless Inter-Domain Routing) writes a block of addresses as `address/prefix-length`. The prefix length is how many leading bits are fixed.

**Pattern:** `/24` fixes 24 bits and leaves 8 free, so it holds 2⁸ = 256 addresses. `/16` holds 65,536. `/0` matches everything.

**In the job board:** the cloud network (VPC) is `10.20.0.0/16`, and the app servers live in the subnet `10.20.1.0/24`. Real output from Go's `net/netip`:
```go
p := netip.MustParsePrefix("10.20.1.0/24")       // the app subnet
p.Contains(netip.MustParseAddr("10.20.1.200"))    // true: same /24
p.Contains(netip.MustParseAddr("10.20.2.1"))      // false: next /24 over
```
Routers pick between overlapping blocks by the longest match. See [[Networking Routing NAT and Proxies]].[^3]

### 3. Special ranges you meet every day

| Range | Meaning | You see it |
|---|---|---|
| `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` | **private** (RFC 1918): never routed on the public Internet[^4] | home Wi-Fi, office LAN, cloud VPCs, Docker networks |
| `fc00::/7` | IPv6 private (unique local)[^5] | IPv6 LANs |
| `127.0.0.0/8`, `::1` | **loopback**: this machine only[^2] | `localhost` |
| `0.0.0.0` (when binding) | "every local address" | a server that should be reachable from outside |
| `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24` | documentation examples | these notes |

Real output of Go's `IsPrivate()` and `IsLoopback()`:
```text
10.20.1.15    private=true   loopback=false
172.31.255.1  private=true   loopback=false
8.8.8.8       private=false  loopback=false
127.0.0.1     private=false  loopback=true
::1           private=false  loopback=true
fd00::1       private=true   loopback=false
```

### 4. Ports: which program
A port is a 16-bit number (0–65535) in the TCP or UDP header. TCP "uses port numbers to identify application services and to multiplex distinct flows between hosts".[^1]

| Range | Name | Use |
|---|---|---|
| 0–1023 | System / well-known | 53 DNS, 80 HTTP, 443 HTTPS |
| 1024–49151 | User / registered | 5432 PostgreSQL, 3000 or 4000 for dev servers (by habit, not by assignment) |
| 49152–65535 | Dynamic / ephemeral | client side of outgoing connections |
[^6]

> [!warning] Linux uses its own ephemeral range
> IANA's dynamic range is 49152–65535, but this Linux machine's `/proc/sys/net/ipv4/ip_local_port_range` is `32768 60999`. A client socket got port **45354**.
> If you pick a listen port inside that range, it can clash with a random outgoing connection. That actually happened while building this lab: NGINX failed with `bind() to 0.0.0.0:58082 failed (98: Address already in use)`, and the fix was ports below 32768.

### 5. Sockets: a connection is a pair
A **socket** is one `ip:port` endpoint. "A connection is defined by a pair of sockets."[^1]
That's why one server port (443) can serve thousands of browsers at once: each connection differs in the *client's* address or port.

### 6. Binding: `127.0.0.1` vs `0.0.0.0`
**Pattern:** a server listens on a local address *and* a port.
```go
http.ListenAndServe("127.0.0.1:4000", mux) // loopback only: same machine (or same container)
http.ListenAndServe("0.0.0.0:4000", mux)   // every interface: reachable from outside
```

**In the job board:** `apps/api` in a container with `-p 127.0.0.1:4000:8000`. Real `curl` results:
```text
server binds 127.0.0.1  -> 000 (curl exit 56: connection reset)
server binds 0.0.0.0    -> 200
```
Inside a container, `127.0.0.1` is the *container's* loopback. Docker's port forward arrives on the container's network interface, where nothing listens.

## Gotchas

> [!warning] Private ≠ secure
> Go's docs say it plainly: `IsPrivate` "does not describe a security property of addresses, and should not be used for access control."[^5] Anyone on the same network, including a compromised neighbour container, can reach a private address.

> [!warning] Ports below 1024 need privileges
> On Linux, binding to 80 or 443 needs root or the `CAP_NET_BIND_SERVICE` capability. That's one reason apps listen on 3000 or 4000 and NGINX takes 80 and 443.

## Check yourself

> [!question]- Your app works with `curl localhost:4000` inside the container but not from the host. First thing to check?
> The listen address. `127.0.0.1` only accepts connections from inside the container. Bind to `0.0.0.0` (or `::`).

> [!question]- How many addresses are in `10.20.1.0/24`, and is `10.20.2.5` one of them?
> 256 (2^(32−24)). No, `10.20.2.5` is in the next /24.

> [!question]- Why can one NGINX on port 443 serve 10,000 browsers?
> Each TCP connection is the pair (client ip:port, server ip:port). The client side differs for every connection, so the pairs never collide.

> [!ai] Added context, not from a source
> The privileged-port rule (`CAP_NET_BIND_SERVICE`) and the Docker explanation for the bind failure are standard Linux and Docker behaviour, not from the fetched docs. Docker has *no topic yet*.

> [!ai] Verified (2026-11-29, Go 1.27.4, Docker + `nginx:1.31.10` image, Linux)
> The `netip` outputs, the CIDR checks and the ephemeral port 45354 are real program output. The bind test ran a Go server inside a container with `-p 127.0.0.1:28090:8000`: `127.0.0.1` gave curl exit 56, `0.0.0.0` gave HTTP 200. The `bind() … 58082 … Address already in use` error is real NGINX output.

## Related

[[Networking Overview]] · [[Networking TCP and UDP]] · [[Networking Routing NAT and Proxies]] · [[_Go|Go]] · [[_Node Backend|Node Backend]]

[^1]: [[src 2026-11-29 networking docs]]: RFC 9293 §2.2 (ports), §3.4.1 ("pair of sockets")
[^2]: [[src 2026-11-29 networking docs]]: RFC 4291 §2 (IPv6 128-bit addresses, `::1` loopback)
[^3]: [[src 2026-11-29 networking docs]]: RFC 4632 §5.1 (longest-match forwarding)
[^4]: [[src 2026-11-29 networking docs]]: RFC 1918 §3 (private address space)
[^5]: [[src 2026-11-29 networking docs]]: Go `net/netip.Addr.IsPrivate` docs (RFC 1918 and RFC 4193 ranges, "not a security property")
[^6]: [[src 2026-11-29 networking docs]]: RFC 6335 §6 (port number ranges)

> [!lesson-nav] Networking · 2 of 9
> [[Networking Overview|← Previous]] · [[_Networking|Topic map]] · [[Networking TCP and UDP|Next → TCP and UDP]]
