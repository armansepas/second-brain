---
type: concept
status: draft
sources: ["[[src 2026-11-29 system-design docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [Vertical scaling, Horizontal scaling, Scale up vs scale out, Load balancer, Stateless servers]
tags: [system-design, scalability, load-balancing, nginx]
---

# System Design Scaling and Load Balancing

> [!abstract] In one breath
> **Vertical scaling** buys a bigger machine; **horizontal scaling** adds more machines. Horizontal needs two things: servers that keep no user state in memory (**stateless**), and a **load balancer** that spreads requests over them and stops sending to the dead ones.

## The story

The job board's single API server peaks at ~1,000 read QPS (from [[System Design Requirements and Estimates]]). A bigger VM would cope today.
But a bigger VM is still **one** VM: a kernel patch or a crashed process takes the site down.
So we run the API on several smaller servers behind nginx, and any one of them can die without users noticing.

## The picture

```mermaid
flowchart TB
  U["Browser"] -->|"DNS: api.jobboard.example"| LB["nginx load balancer"]
  LB -->|"least connections"| A1["API server 1"]
  LB --> A2["API server 2"]
  LB -.->|"skipped after max_fails"| A3["API server 3 (down)"]
  A1 & A2 --> DB[("Postgres")]
  A1 & A2 --> R[("Redis: sessions, cache")]
```
*The servers hold no session state; it lives in Redis or a signed cookie, so any server can answer any request.*[^1]

## How it works

### 1. Vertical vs horizontal

| | Vertical (scale up) | Horizontal (scale out) |
|---|---|---|
| How | more CPU/RAM on one box | more boxes behind a load balancer |
| Ceiling | the biggest machine you can buy | roughly linear, until a shared part (the DB) saturates |
| Failure | one box = one point of failure | one box down = a fraction of capacity lost |
| Code changes | none | servers must be stateless |
| Best for | databases (hard to split), early stage | stateless API and web servers |

AWS Well-Architected says: "Replace one large resource with multiple small resources to reduce the impact of a single failure".[^2] Relational databases, per the DynamoDB docs, find it "easiest to scale up with faster hardware".[^3]

> [!ai] Added context, not from a source
> The common real-world shape: scale **app servers out** and the **database up** (plus read replicas) for as long as possible. Scaling the database out (sharding) is the expensive last step.

### 2. Stateless servers
**Stateless** means a server keeps nothing between requests that another server would need: no in-memory sessions, no local file uploads.

**In the job board:** sessions go to a shared store or a signed cookie ([[_Auth Concepts|Auth Concepts]]), CV uploads go to object storage, not `/tmp`. Then the load balancer can send each request anywhere.

### 3. Load-balancing methods (nginx)

| Method | How it picks | Use it when |
|---|---|---|
| round-robin (default) | each server in turn | requests cost about the same |
| `least_conn` | fewest active connections | some requests are slow (report exports, search) |
| `ip_hash` | hash of the client IP | you need "sticky" sessions (avoid if you can) |

nginx defaults to round-robin when no method is set.[^4] `least_conn` "is passed to the server with the least number of active connections, taking into account weights", with ties broken by weighted round-robin.[^5]

**Pattern**
```nginx
upstream api {
    least_conn;                 # pick the least busy server
    server app1:80;
    server app2:80;
}
```

**In the job board** (`infra/nginx/lb.conf`, the load balancer in front of `apps/api`)
```nginx
upstream jobboard_api {
    zone jobboard_api 64k;                        # share state across nginx worker processes
    least_conn;                                   # search requests vary in cost
    server app1:80 max_fails=3 fail_timeout=10s;  # 3 failures in 10 s → skip it for 10 s
    server app2:80 max_fails=3 fail_timeout=10s;
}
server {
    listen 80;
    location / {
        proxy_pass http://jobboard_api;
        proxy_next_upstream error timeout http_502 http_503; # try the other server
        proxy_connect_timeout 1s;                            # never wait forever on a dead box
        proxy_read_timeout 5s;
        proxy_set_header X-Request-Id $request_id;           # one ID per request for logs/traces
    }
}
```

### 4. Health checks
Open-source nginx does **passive** health checks: if a response fails, it marks the server failed and avoids it for a while. `max_fails` defaults to 1, and `fail_timeout` sets both the counting window and how long the server stays marked down.[^4]

> [!ai] Added context, not from a source
> Many managed load balancers (cloud LBs, Kubernetes) also do **active** checks: they call `/health` every few seconds. Make `/health` cheap and honest. If it checks the database, a DB blip marks *every* server unhealthy at once.

### 5. DNS: the layer before the load balancer
The simplest global balancing returns several `A`/`AAAA` records. But resolvers cache answers, so "DNS records need a relatively low TTL", and that TTL limits how fast a change reaches users.[^6]

## Gotchas

> [!warning] Without `zone`, each nginx worker balances alone
> In our docker test, `least_conn` without `zone` sent 6 of 6 sequential requests to `app1`; with `zone` it split 4/4. The `zone` directive keeps the group's "run-time state that are shared between worker processes".[^5] The 6/6 result is our observation, not a documented guarantee.

> [!warning] Sticky sessions hide state bugs
> `ip_hash` keeps a user on one server, so in-memory sessions "work", until that server dies and everyone on it is logged out. Also, many users behind one office NAT land on one server. Fix the state instead.

## Check yourself

> [!question]- Why must servers be stateless to scale horizontally?
> The load balancer may send the next request to any server. If the session lives in one server's memory, the others can't serve that user.

> [!question]- When is `least_conn` better than round-robin?
> When request costs vary a lot. Round-robin keeps sending to a server stuck on slow requests; `least_conn` routes around it.

> [!question]- Why is "scale the DB vertically" often the right call?
> Splitting a relational database across machines is costly and complex. A bigger box plus replicas usually lasts a long time.

> [!ai] Verified (2026-11-29, nginx 1.31.10 docker image)
> Ran the job-board config with two backend containers: `nginx -t` passed; requests split 4/4 with `zone`; with `app2` stopped, 6/6 requests still returned 200 (via `proxy_next_upstream`) and the log showed "upstream server temporarily disabled". Containers were removed afterwards.

## Related

[[System Design Caching and CDNs]] · [[System Design Reliability Patterns]] · [[_Networking|Networking]] · [[_Node Backend|Node Backend]] · nginx (*no topic yet*)

[^1]: [[src 2026-11-29 system-design docs]]: nginx load balancing (methods, health checks); AWS Well-Architected reliability design principles
[^2]: [[src 2026-11-29 system-design docs]]: AWS Well-Architected, reliability pillar design principles ("Scale horizontally…")
[^3]: [[src 2026-11-29 system-design docs]]: DynamoDB docs, "Choosing between relational (SQL) and NoSQL" (Scaling row)
[^4]: [[src 2026-11-29 system-design docs]]: nginx, "Using nginx as HTTP load balancer" (methods, Health checks)
[^5]: [[src 2026-11-29 system-design docs]]: nginx `ngx_http_upstream_module` (`least_conn`, `zone`)
[^6]: [[src 2026-11-29 system-design docs]]: SRE book ch. 19 (Load Balancing Using DNS)

> [!lesson-nav] System Design · 3 of 13
> [[System Design Requirements and Estimates|← Previous]] · [[_System Design|Topic map]] · [[System Design Caching and CDNs|Next → Caching and CDNs]]
