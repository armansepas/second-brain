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
aliases: [TCP, UDP, three-way handshake, TCP vs UDP, TIME-WAIT, connection refused]
tags: [networking, tcp, udp, transport]
---

# Networking TCP and UDP

> [!abstract] In one breath
> **TCP** turns IP's unreliable packets into a reliable, in-order byte stream. It costs a handshake before any data and some state on both ends.
> **UDP** adds only ports and a checksum to IP. You get no handshake and no guarantees, and it's fast. QUIC (HTTP/3) builds its own reliability on top of UDP.

## The story

The candidate's browser must send `GET /api/jobs` to NGINX and get every byte of the JSON back, in order. If one packet is lost on café Wi-Fi, the JSON must not arrive with a hole in it.
Meanwhile the browser's DNS lookup is one small question and one small answer, and a handshake before it would double the wait.
Those two needs are why both protocols exist.

## The picture

```mermaid
sequenceDiagram
  participant A as Browser (client)
  participant B as NGINX :443 (server, LISTEN)
  A->>B: SYN, SEQ=100
  Note over A: SYN-SENT
  B->>A: SYN+ACK, SEQ=300, ACK=101
  Note over B: SYN-RECEIVED
  A->>B: ACK, SEQ=101, ACK=301
  Note over A,B: ESTABLISHED (both sides)
  A->>B: data, SEQ=101 (TLS ClientHello, then HTTP)
```
*The three-way handshake, using the RFC's own numbers. Each side picks a starting sequence number, and each ACK says "the next byte I expect".*[^1]

## How it works

### 1. TCP: a reliable, in-order byte stream
"TCP provides a reliable, in-order, byte-stream service to applications."[^2] It gets there with three tools:

| Tool | What it does | Field in the header |
|---|---|---|
| Sequence numbers | detect loss and reorder bytes | `SEQ`, `ACK` |
| Checksum | detect corrupted segments | `Checksum` |
| Retransmission | resend what wasn't acknowledged | timer |
[^2]

The **window** is "the number of data octets … that the sender of this segment is willing to accept", which is how a slow receiver stops a fast sender from flooding it (flow control).[^3]
TCP also runs **congestion control** to avoid overloading the network. The RFC makes it a requirement but defines the algorithms in companion documents.[^2]

### 2. Why a handshake at all
"The principal reason for the three-way handshake is to prevent old duplicate connection initiations from causing confusion."[^1]
Each side must learn the other's starting sequence number before data can be trusted. That costs one round trip (RTT) before the first byte of HTTP, and TLS adds more on top (see [[Networking TLS and Certificates]]).

### 3. The lifecycle, including TIME-WAIT

```mermaid
stateDiagram-v2
  [*] --> CLOSED
  CLOSED --> LISTEN: server listen()
  CLOSED --> SYN_SENT: client connect(), send SYN
  LISTEN --> SYN_RECEIVED: got SYN, send SYN+ACK
  SYN_SENT --> ESTABLISHED: got SYN+ACK, send ACK
  SYN_RECEIVED --> ESTABLISHED: got ACK
  ESTABLISHED --> FIN_WAIT: close() first (active close)
  ESTABLISHED --> CLOSE_WAIT: peer closed first
  FIN_WAIT --> TIME_WAIT: got peer's FIN, send ACK
  TIME_WAIT --> CLOSED: after 2 × MSL
  CLOSE_WAIT --> CLOSED: close(), last ACK
```
*Simplified from RFC 9293's state diagram. FIN-WAIT-1/2, CLOSING and LAST-ACK are merged here.*[^4]

The side that closes first sits in **TIME-WAIT** for 2 × MSL (Maximum Segment Lifetime). That way a late, duplicated segment from the old connection can't be mistaken for the new one.[^4] The RFC takes MSL to be 2 minutes.[^5]

### 4. UDP: datagrams and nothing more
UDP sends "messages to other programs with a minimum of protocol mechanism … delivery and duplicate protection are not guaranteed."[^6] Its header has only four fields: source port, destination port, length, checksum.[^6]

**Pattern (Go, `tcpudp/main.go`):** the same "echo" over both. These outputs are real.
```go
c, _ := net.Dial("tcp", "127.0.0.1:55001") // blocks until the 3-way handshake is done
fmt.Println(c.LocalAddr(), "->", c.RemoteAddr())
// 127.0.0.1:45354 -> 127.0.0.1:55001       // the client got an ephemeral port

_, err := net.Dial("tcp", "127.0.0.1:55009") // nobody listens there
// dial tcp 127.0.0.1:55009: connect: connection refused   (the peer sent RST)

u, err := net.Dial("udp", "127.0.0.1:55009")  // nobody listens there either
// err = <nil>    "Dial" sends nothing: UDP has no handshake
_, err = u.Write([]byte("anyone?"))
// err = <nil>    the datagram just leaves; nobody confirms anything
```

> [!example]- `tcpudp/main.go`: the full TCP vs UDP demo
> ```go
> package main
>
> import (
> 	"bufio"
> 	"fmt"
> 	"net"
> 	"time"
> )
>
> func main() {
> 	// --- TCP: a connection is a pair of sockets (ip:port on each side) ---
> 	ln, err := net.Listen("tcp", "127.0.0.1:55001") // server: fixed, known port
> 	if err != nil {
> 		panic(err)
> 	}
> 	go func() {
> 		c, _ := ln.Accept() // returns only after the 3-way handshake completes
> 		line, _ := bufio.NewReader(c).ReadString('\n')
> 		fmt.Fprintf(c, "echo: %s", line)
> 		c.Close()
> 	}()
> 	c, err := net.Dial("tcp", "127.0.0.1:55001") // client: OS picks an ephemeral port
> 	if err != nil {
> 		panic(err)
> 	}
> 	fmt.Println("TCP client", c.LocalAddr(), "->", c.RemoteAddr())
> 	fmt.Fprintf(c, "GET /api/jobs\n")
> 	reply, _ := bufio.NewReader(c).ReadString('\n')
> 	fmt.Print("TCP reply: ", reply)
> 	c.Close()
> 	ln.Close()
>
> 	// TCP to a port nobody listens on: the peer answers with RST, so Dial fails fast
> 	_, err = net.Dial("tcp", "127.0.0.1:55009")
> 	fmt.Println("TCP to closed port:", err)
>
> 	// --- UDP: no handshake, no connection, just datagrams ---
> 	srv, _ := net.ListenPacket("udp", "127.0.0.1:55002")
> 	go func() {
> 		buf := make([]byte, 1500)
> 		n, from, _ := srv.ReadFrom(buf)
> 		srv.WriteTo(append([]byte("echo: "), buf[:n]...), from)
> 	}()
> 	u, _ := net.Dial("udp", "127.0.0.1:55002") // "Dial" only sets a default destination
> 	fmt.Println("UDP client", u.LocalAddr(), "->", u.RemoteAddr())
> 	u.Write([]byte("ping"))
> 	buf := make([]byte, 1500)
> 	u.SetReadDeadline(time.Now().Add(time.Second))
> 	n, _ := u.Read(buf)
> 	fmt.Println("UDP reply:", string(buf[:n]))
> 	srv.Close()
>
> 	// UDP to a port nobody listens on: Write "succeeds", nothing comes back
> 	u2, err := net.Dial("udp", "127.0.0.1:55009")
> 	fmt.Println("UDP dial to closed port, err =", err)
> 	_, err = u2.Write([]byte("anyone?"))
> 	fmt.Println("UDP write to closed port, err =", err)
> 	u2.SetReadDeadline(time.Now().Add(300 * time.Millisecond))
> 	_, err = u2.Read(buf)
> 	fmt.Println("UDP read after that:", err)
> }
> ```
> Real output:
> ```text
> TCP client 127.0.0.1:45354 -> 127.0.0.1:55001
> TCP reply: echo: GET /api/jobs
> TCP to closed port: dial tcp 127.0.0.1:55009: connect: connection refused
> UDP client 127.0.0.1:37238 -> 127.0.0.1:55002
> UDP reply: echo: ping
> UDP dial to closed port, err = <nil>
> UDP write to closed port, err = <nil>
> UDP read after that: read udp 127.0.0.1:52257->127.0.0.1:55009: read: connection refused
> ```

### 5. Side by side

| | TCP | UDP |
|---|---|---|
| Setup | 3-way handshake (1 RTT) | none |
| Delivery | reliable, in order | best effort: may drop, duplicate, reorder |
| Unit | byte stream (no message edges) | datagram (one send = one message) |
| State | per connection, both ends | none |
| Job board uses | HTTP/1.1 and HTTP/2, PostgreSQL, NGINX → apps | DNS queries, QUIC (HTTP/3) |
[^2][^6]

## Use it when / skip it when

| Use TCP when | Use UDP when |
|---|---|
| every byte must arrive, in order (pages, JSON, DB queries) | small request/response where a retry is cheap (DNS) |
| you want the OS to handle loss for you | late data is useless (voice, games), or you build your own reliability (QUIC) |

## Gotchas

> [!warning] TCP is a stream, not messages
> Two `write()`s of 100 bytes can arrive as one `read()` of 200, or as 150 + 50. Protocols on top must frame their own messages. HTTP/1.1 does it with `Content-Length` or chunked encoding, HTTP/2 with frames.

> [!warning] "Connection refused" vs "timeout"
> *Refused* is fast: the machine answered with RST, so the host is up but no program listens on that port. *Timeout* is slow: nothing answered, which points at a firewall, a wrong IP or routing. They point to different fixes.

> [!warning] UDP errors arrive late, if ever
> In the demo, Linux reported `connection refused` only on the *next read* of a connected UDP socket. The write itself succeeded. On the open Internet you usually just get silence, so UDP code needs its own timeouts.

## Check yourself

> [!question]- Why does TCP need three messages to open, not two?
> Both sides pick a starting sequence number and each must be acknowledged: SYN (A's), SYN+ACK (B's, plus ack of A's), ACK (of B's). That protects against old duplicate SYNs being taken for new connections.

> [!question]- Who ends up in TIME-WAIT, and for how long?
> The side that closes first (active close), for 2 × MSL. The RFC takes MSL as 2 minutes.

> [!question]- HTTP/3 needs reliability. Why does it run on UDP?
> QUIC implements reliability, ordering and congestion control itself, per stream, in user space on top of UDP. See [[Networking HTTP Versions]].

> [!ai] Added context, not from a source
> The "refused vs timeout" reading, the stream-framing warning and the note that ICMP errors are often filtered on the open Internet are standard operating knowledge, not quotes from the RFCs.

> [!ai] Verified (2026-11-29, Go 1.27.4, Linux)
> `tcpudp/main.go` passes `go vet` and `gofmt`, and the output above is from `go run .`. The handshake numbers (SEQ=100/300) are RFC 9293's Figure 6, not a packet capture.

## Related

[[Networking IP Addresses and Ports]] · [[Networking HTTP Versions]] · [[Networking TLS and Certificates]] · [[_Go|Go]]

[^1]: [[src 2026-11-29 networking docs]]: RFC 9293 §3.5 (Establishing a Connection, Figure 6)
[^2]: [[src 2026-11-29 networking docs]]: RFC 9293 §2.2 (Key TCP Concepts), §2 (congestion control "is a TCP requirement")
[^3]: [[src 2026-11-29 networking docs]]: RFC 9293 §3.1 (Header Format, Window)
[^4]: [[src 2026-11-29 networking docs]]: RFC 9293 §3.3.2 (state diagram), §3.6 (TIME-WAIT, 2 × MSL)
[^5]: [[src 2026-11-29 networking docs]]: RFC 9293 §3.4.2 ("MSL is taken to be 2 minutes")
[^6]: [[src 2026-11-29 networking docs]]: RFC 768 (UDP), MDN glossary UDP

> [!lesson-nav] Networking · 3 of 9
> [[Networking IP Addresses and Ports|← Previous]] · [[_Networking|Topic map]] · [[Networking DNS Resolution|Next → DNS Resolution]]
