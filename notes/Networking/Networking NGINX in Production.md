---
type: howto
status: draft
sources: ["[[src 2026-11-29 networking docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [nginx upstream, nginx load balancing, TLS termination, proxy_cache, limit_req, add_header, HSTS, nginx keepalive]
tags: [networking, nginx, load-balancing, tls, caching, rate-limiting]
---

# Networking NGINX in Production

> [!abstract] In one breath
> In production, NGINX takes on five more jobs on top of routing. It **balances** requests over app copies (`upstream`), **terminates TLS** with HTTP/2 and HTTP/3, **caches** API responses, **rate-limits** per client and **adds security headers**.
> Each has one trap that only shows up under real traffic, and this note shows all five with real output.

## The story

Launch week. The job board's `/api/jobs` gets hammered by a job-alert bot, so you run **two** `apps/api` copies. Search results only change every half minute, so the API shouldn't recompute them for every visitor. HTTPS is mandatory.
You set it all up, and then see three surprises: "round-robin" sends everything to one server, the HSTS header is missing on API responses, and when both API copies crash, visitors get a 502 instead of the last known jobs list.
This note builds the config that avoids all three.

## The picture

```mermaid
flowchart TB
  B["Browser"] -->|"HTTPS: h2 over TCP 443<br/>or h3 over UDP 443"| N
  B -->|"HTTP :80"| R["redirect 301 to https<br/>(except /.well-known/acme-challenge/)"]
  subgraph N["NGINX: server jobs.example.com"]
    direction TB
    T["TLS termination<br/>+ HSTS, Alt-Svc headers"] --> RL["limit_req<br/>5 r/s per IP, burst 10"]
    RL --> C{"proxy_cache<br/>HIT?"}
  end
  C -->|"HIT / STALE"| B
  C -->|"MISS"| U["upstream api<br/>(round-robin, shared zone)"]
  U --> A1["apps/api :4001"]
  U --> A2["apps/api :4002"]
  N -->|"location /"| W["apps/web :3000"]
```
*TLS ends at NGINX. Rate limiting runs before the cache, and only cache misses reach the API copies.*[^1][^2][^3]

## How it works

### 1. Load balancing with `upstream`
**Pattern:** name a group of servers, then `proxy_pass` to the name.
```nginx
upstream api {
    zone api 64k;                                    # share balancer state between workers (see trap)
    server 127.0.0.1:4001 max_fails=3 fail_timeout=10s;
    server 127.0.0.1:4002 max_fails=3 fail_timeout=10s;
}
location /api/ { proxy_pass http://api; }            # no URI: /api/jobs stays /api/jobs
```
"By default, requests are distributed between the servers using a weighted round-robin balancing method."[^1]

| Method | Directive | Picks | Use when |
|---|---|---|---|
| weighted round-robin | (default) | next server in turn, by `weight=` | identical, stateless copies (the job board API) |
| least connections | `least_conn;` | fewest active connections | requests vary a lot in duration |
| IP hash | `ip_hash;` | hash of the client IP | crude stickiness (breaks behind NAT) |
| generic hash | `hash $key [consistent];` | hash of any key | cache affinity, e.g. by URL |
| random | `random [two];` | random, or the better of two | many NGINX nodes sharing one upstream |
| sticky | `sticky …;` (1.29.6+) | session affinity | stateful apps (avoid if you can) |
| least time | `least_time …;` (1.31.0+ mainline) | fastest response | dated: mainline only as of 2026-11 |
[^1][^4]

> [!warning] Round-robin is per worker unless you add `zone`
> With `worker_processes auto` (12 workers in the lab) and no `zone`, each worker balances on its own and starts at the first server. Six new connections, each to a different worker, gave `api-1 api-1 api-1 api-1`. Six requests on *one* connection alternated correctly.
> After `zone api 64k;` (a "shared memory zone that keeps the group's configuration and run-time state that are shared between worker processes"[^1]), six new connections gave `api-1 api-2 api-1 api-2 api-1 api-2`.

### 2. Passive health checks and failover
Open-source NGINX checks health *in band*: "If the response from a particular server fails with an error, nginx will mark this server as failed, and will try to avoid selecting this server for subsequent inbound requests for a while."[^5]
`max_fails=3 fail_timeout=10s` means 3 failures within 10 s take the server out for 10 s. Then NGINX "will start to gracefully probe the server with the live client's requests."[^5]

**In the job board:** with `api-2` killed, real results:
```text
"servedBy":"api-1"  200      ← the failed attempt on api-2 was retried on api-1
"servedBy":"api-1"  200
[error] … connect() failed (111: Connection refused) while connecting to upstream
```
The user never saw an error. Only NGINX's log did. With **both** copies down, an uncached URL got `502`.

### 3. Keepalive to the apps is on by default now (dated: since 1.29.7, March 2026)
Older guides say to add `proxy_http_version 1.1;` and `proxy_set_header Connection "";` to reuse connections to upstreams. Since 1.29.7 you don't need either: "ngx_http_proxy_module supports keepalive by default; the default value for 'proxy_http_version' is '1.1'; the 'Connection' proxy header is not sent by default anymore."[^6] The `upstream` default is now `keepalive 32 local;`.[^1]
Real view from `apps/api`: `"proto":"HTTP/1.1"`, `"connection":""`. Both 1.30.x stable and 1.31.x mainline have this.

### 4. TLS termination, HTTP/2 and HTTP/3
NGINX holds the certificate, decrypts, and talks plain HTTP to the apps on localhost ([[Networking TLS and Certificates]]).
```nginx
server {
    listen 443 ssl;                          # TCP: HTTP/1.1 and HTTP/2
    listen 443 quic reuseport;               # UDP: HTTP/3, same port number "for better compatibility"
    http2 on;
    server_name jobs.example.com;

    ssl_certificate     /etc/nginx/pki/fullchain.pem;   # leaf first, then intermediate
    ssl_certificate_key /etc/nginx/pki/jobs.key;
    # ssl_protocols defaults to TLSv1.2 TLSv1.3, which is what you want

    add_header Alt-Svc 'h3=":443"; ma=86400' always;    # tell browsers HTTP/3 exists
    add_header Strict-Transport-Security "max-age=63072000" always;
}
```
[^7][^8]

- **HSTS** (`Strict-Transport-Security`) tells browsers to use only HTTPS for this host from now on. It must be sent over HTTPS, since "Browsers ignore the header if sent over HTTP".[^9] `max-age=63072000` is two years.
- Port 80 does two things: answer ACME HTTP-01 challenges and redirect everything else.
```nginx
server {
    listen 80;
    server_name jobs.example.com;
    location /.well-known/acme-challenge/ { root /var/www/acme; }   # certbot's webroot
    location / { return 301 https://$host$request_uri; }
}
```
- A default `server` on 443 with `ssl_reject_handshake on;` refuses unknown SNI names ([[Networking NGINX Basics]]).

### 5. Caching API responses
**Pattern:** declare a cache on disk with a shared-memory key index, then switch it on per location.
```nginx
proxy_cache_path /var/cache/nginx/jobs levels=1:2 keys_zone=jobs_cache:10m
                 max_size=100m inactive=10m use_temp_path=off;   # in http {}

location /api/ {
    proxy_cache jobs_cache;
    proxy_cache_use_stale error timeout updating http_502 http_503;  # serve old data if the API is down
    proxy_cache_lock on;            # on a miss, one request fills the cache and the rest wait
    add_header X-Cache-Status $upstream_cache_status always;         # MISS / HIT / STALE … for debugging
}
```
How long to cache comes from the app's response: `apps/api` sends `Cache-Control: public, max-age=30`. NGINX also offers `proxy_cache_valid` for responses that don't say.[^2]
`$upstream_cache_status` "can be either 'MISS', 'BYPASS', 'EXPIRED', 'STALE', 'UPDATING', 'REVALIDATED', or 'HIT'."[^1]

**In the job board**, real responses for `/api/jobs?tag=react`:
```text
x-cache-status: MISS    body hit=3 servedBy=api-1     ← went to the API
x-cache-status: HIT     body hit=3 servedBy=api-1     ← same body, the API wasn't called
x-cache-status: HIT     body hit=3 servedBy=api-1
… both API copies stopped, 32 s later (past max-age) …
HTTP/2 200  x-cache-status: STALE                    ← proxy_cache_use_stale saved the page
uncached URL -> 502
```
The full theory of what to cache and for how long lives in [[_Caching|Caching]].

### 6. Rate limiting
"The limitation is done using the 'leaky bucket' method."[^3] You declare a **zone** keyed by something (the client IP), with a rate, then apply it.
```nginx
limit_req_zone $binary_remote_addr zone=api_per_ip:10m rate=5r/s;   # in http {}

location /api/ {
    limit_req zone=api_per_ip burst=10 nodelay;   # allow a burst of 10 extra, without queueing them
    limit_req_status 429;                         # the default is 503, which looks like an outage
}
```
- `burst=10`: up to 10 requests over the rate are accepted. Without `nodelay` they're *delayed* to fit the rate, and with it they're served at once.
- Past the burst, requests are rejected.[^3]

**In the job board**, 20 back-to-back requests from one IP (real):
```text
200 200 200 200 200 200 200 200 200 200 200 429 429 429 429 429 429 429 429 429
```
That's 1 + 10 burst = 11 accepted, then `429 Too Many Requests` until the bucket drains at 5 per second. Remember NAT ([[Networking Routing NAT and Proxies]]): one IP can be a whole office.

### 7. Response headers and the inheritance trap
`add_header` adds a header only to success and redirect codes (200, 201, 204, 206, 301, 302, 303, 304, 307, 308), unless you add `always`.[^10]
And the trap: `add_header` directives "are inherited from the previous configuration level if and only if there are no add_header directives defined on the current level."[^10]

**In the job board:** the `server` sets HSTS, `Alt-Svc` and `X-Content-Type-Options`, and `location /api/` adds one header, `X-Cache-Status`. Real response from `/api/jobs` before the fix:
```text
cache-control: public, max-age=30
x-cache-status: MISS
                         ← no strict-transport-security, no alt-svc, no x-content-type-options
```
**Fix (dated: NGINX 1.29.3+):** `add_header_inherit merge;` in the location appends the outer headers to the inner ones.[^10] After the fix, `/api/jobs` returned `x-cache-status`, `strict-transport-security`, `alt-svc` and `x-content-type-options`.
On older NGINX, repeat the headers in each location, or `include` a shared snippet.

## Real implementation

> [!example]- `conf.d/jobboard.conf`: the whole production config
> ```nginx
> upstream api {
>     zone api 64k;                                  # balancer state shared by all workers
>     server 127.0.0.1:4001 max_fails=3 fail_timeout=10s;
>     server 127.0.0.1:4002 max_fails=3 fail_timeout=10s;
> }
> upstream web {
>     server 127.0.0.1:3000;
> }
>
> proxy_cache_path /var/cache/nginx/jobs levels=1:2 keys_zone=jobs_cache:10m
>                  max_size=100m inactive=10m use_temp_path=off;
> limit_req_zone $binary_remote_addr zone=api_per_ip:10m rate=5r/s;
>
> # Port 80: ACME challenges + redirect
> server {
>     listen 80 default_server;
>     server_name jobs.example.com;
>     location /.well-known/acme-challenge/ { root /var/www/acme; }
>     location / { return 301 https://$host$request_uri; }
> }
>
> # Unknown SNI on 443: refuse the handshake
> server {
>     listen 443 ssl default_server;
>     ssl_reject_handshake on;
> }
>
> server {
>     listen 443 ssl;
>     listen 443 quic reuseport;
>     http2 on;
>     server_name jobs.example.com;
>
>     ssl_certificate     /etc/nginx/pki/fullchain.pem;
>     ssl_certificate_key /etc/nginx/pki/jobs.key;
>
>     add_header Strict-Transport-Security "max-age=63072000" always;
>     add_header Alt-Svc 'h3=":443"; ma=86400' always;
>     add_header X-Content-Type-Options nosniff always;
>
>     location = /healthz { default_type text/plain; return 200 "ok\n"; }
>
>     location /api/ {
>         limit_req zone=api_per_ip burst=10 nodelay;
>         limit_req_status 429;
>
>         proxy_pass http://api;
>         proxy_set_header Host              $host;
>         proxy_set_header X-Real-IP         $remote_addr;
>         proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
>         proxy_set_header X-Forwarded-Proto $scheme;
>
>         proxy_cache jobs_cache;
>         proxy_cache_use_stale error timeout updating http_502 http_503;
>         proxy_cache_lock on;
>         add_header_inherit merge;                  # keep the server-level headers (1.29.3+)
>         add_header X-Cache-Status $upstream_cache_status always;
>     }
>
>     location / {
>         proxy_pass http://web;
>         proxy_set_header Host            $host;
>         proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
>     }
> }
> ```

## Gotchas

> [!warning] `limit_req_status` defaults to 503
> Clients and monitoring read 503 as "the server is down". Set `limit_req_status 429;` so the client knows it was throttled.[^3]

> [!warning] Don't cache personalised responses
> A shared cache serves the same body to everyone. Cache only public data (`/api/jobs`), never `/api/me` or anything that depends on a cookie or `Authorization` header. Have the app send `Cache-Control: private` or `no-store` there.

> [!warning] HSTS is sticky
> Once browsers have seen `max-age=63072000`, they refuse plain HTTP for two years. Start with a short `max-age` while you test, and add `includeSubDomains` only when every subdomain has HTTPS.[^9]

## Check yourself

> [!question]- You configured two upstream servers but the logs show only one getting traffic. What do you check?
> Whether the `upstream` has a `zone`. Without it each worker balances separately, starting at the first server. Also check `max_fails` hasn't marked the other one as failed.

> [!question]- Why did `/api/jobs` lose the HSTS header?
> `location /api/` has its own `add_header`, so the `server`-level ones aren't inherited. Use `add_header_inherit merge;` (1.29.3+) or repeat them.

> [!question]- `rate=5r/s burst=10 nodelay`: how many of 20 instant requests succeed?
> 11: one at the rate plus a burst of 10, served immediately because of `nodelay`. The rest get `limit_req_status` (429 here).

> [!ai] Added context, not from a source
> The "Use when" column of the balancing table, the advice to start HSTS with a short `max-age`, and the warning about caching personalised responses are general practice, not quotes. `/var/www/acme` as a certbot webroot is an example path.

> [!ai] Verified (2026-11-29, `nginx:1.31.10` Docker image with host networking, two Go backends as `apps/api`, curl 8.23.0)
> The full config above passed `nginx -t` and ran, on ports 28080/28443 with backends on 54001/54002/53000 instead of 80/443/4001/4002/3000. Real results: round-robin without `zone` (all api-1) and with `zone` (alternating); failover with api-2 killed; MISS → HIT → STALE, and 502 for an uncached URL with both backends down; 11×200 then 9×429; HSTS missing under `location /api/` until `add_header_inherit merge`; upstream requests arriving as HTTP/1.1 with no `Connection` header.

## Related

[[Networking NGINX Basics]] · [[Networking TLS and Certificates]] · [[Networking HTTP Versions]] · [[Networking Routing NAT and Proxies]] · [[_Caching|Caching]] · [[_System Design|System Design]] · [[_Hono|Hono]] · [[_Job Board|Job Board]]

[^1]: [[src 2026-11-29 networking docs]]: nginx upstream module (`upstream`, `server`, `zone`, `keepalive`, `$upstream_cache_status`)
[^2]: [[src 2026-11-29 networking docs]]: nginx proxy module (`proxy_cache_path`, `proxy_cache_valid`, `proxy_cache_use_stale`, `proxy_cache_lock`)
[^3]: [[src 2026-11-29 networking docs]]: nginx limit_req module (`limit_req`, `limit_req_zone`, `limit_req_status`)
[^4]: [[src 2026-11-29 networking docs]]: nginx CHANGES (1.29.6 sticky, 1.31.0 least_time); nginx "Load balancing"
[^5]: [[src 2026-11-29 networking docs]]: nginx "Load balancing" (Health checks)
[^6]: [[src 2026-11-29 networking docs]]: nginx CHANGES 1.29.7 (2026-03-24); proxy module `proxy_http_version`
[^7]: [[src 2026-11-29 networking docs]]: nginx ssl module (`ssl_protocols` default); "Configuring HTTPS servers"
[^8]: [[src 2026-11-29 networking docs]]: nginx v2 module (`http2 on`), v3 module (`listen … quic`, `Alt-Svc` example)
[^9]: [[src 2026-11-29 networking docs]]: MDN `Strict-Transport-Security`
[^10]: [[src 2026-11-29 networking docs]]: nginx headers module (`add_header`, `add_header_inherit`)

> [!lesson-nav] Networking · 9 of 9
> [[Networking NGINX Basics|← Previous]] · [[_Networking|Topic map]] · [[_Web Platform|Next → Web Platform]]
