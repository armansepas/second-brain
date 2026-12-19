---
type: concept
status: draft
sources: ["[[src 2026-11-29 web-platform docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior]
aliases: [web platform basics, origin vs site, same-origin policy]
tags: [web, http, browser]
---

# Web Platform Overview

> [!abstract] In one breath
> Every click on a web app becomes an **HTTP request** that the browser builds, sends and polices. The browser decides what JavaScript may read, which cookies go along, and where data may be stored, using two ideas: **origin** and **site**.

## The story

You're building **the job board**. The page lives at `https://jobboard.example` (`apps/web`) and the API at `https://api.jobboard.example` (`apps/api`).
A candidate searches jobs, opens one, saves it, signs in and applies. Each step is an HTTP exchange.
On the first deploy, half of it breaks: the console shows CORS errors, the session cookie never arrives, and a teammate wants to put the login token in `localStorage`.

All of these are web platform rules. This topic teaches them in the order you hit them.

## The picture

```mermaid
flowchart LR
  subgraph browser["Browser (origin https://jobboard.example)"]
    JS["Page JavaScript"]
    Jar[("Cookie jar")]
    LS[("localStorage / sessionStorage")]
    IDB[("IndexedDB")]
  end
  API["API<br/>https://api.jobboard.example"]
  JS -- "fetch() request" --> API
  Jar -. "Cookie header, if rules allow" .-> API
  API -- "response + CORS headers" --> JS
  API -. "Set-Cookie" .-> Jar
  JS <--> LS
  JS <--> IDB
```
*JavaScript asks, the browser adds cookies and checks CORS, and the storage boxes are reachable only from the page's own origin.*[^1]

## How it works

### 1. HTTP is request → response
The client sends a **method** (what it wants), a URL, **headers** (metadata) and maybe a body. The server answers with a **status code** (how it went), headers and maybe a body.[^2]

**Pattern:**
```http
GET /jobs?tag=react HTTP/1.1          # method, target, version
Host: api.jobboard.example            # headers: one per line
Accept: application/json
                                      # empty line ends the head
```

**In the job board:** the API's answer to that search.
```http
HTTP/1.1 200 OK                       # status line
Content-Type: application/json        # what the body is
Access-Control-Allow-Origin: https://jobboard.example

[{"id":"j1","title":"Frontend Engineer","tags":["react"],"remote":true}]
```

### 2. Origin: who may read what
An **origin** is scheme + host + port. Two URLs are same-origin only when all three match.[^3]
The browser lets a page read responses only from its own origin, unless the other server opts in with **CORS** (see [[Web Platform CORS and Preflight]]).

### 3. Site: which cookies travel
A **site** is the *registrable domain* (the part you buy, like `jobboard.example`), usually with the scheme. The port doesn't count.[^4]
Cookies' `SameSite` rule uses *site*, not origin (see [[Web Platform Cookies]]).

| URL pair | Same origin? | Same site? | What it means for the job board |
|---|---|---|---|
| `https://jobboard.example` vs `https://jobboard.example/jobs/j1` | yes | yes | no CORS, all cookies |
| `https://jobboard.example` vs `https://api.jobboard.example` | **no** (host differs) | **yes** | CORS needed, `SameSite=Lax` cookies still sent |
| `https://jobboard.example` vs `https://acme.example` (a company embedding our widget) | no | **no** | CORS needed, only `SameSite=None` cookies |
| `http://jobboard.example` vs `https://jobboard.example` | no (scheme) | no, if the scheme counts | never mix them |
[^3][^4]

### 4. Where each piece of state lives

| Job board data | Mechanism | Why | Note |
|---|---|---|---|
| Who is signed in | `HttpOnly` cookie | the browser sends it, JS can't read it | [[Web Platform Cookies]] |
| "Recently viewed jobs" | `localStorage` | small, per origin, survives restarts | [[Web Platform Web Storage]] |
| Half-filled apply form | `sessionStorage` | per tab, gone when the tab closes | [[Web Platform Web Storage]] |
| Saved jobs, readable offline | IndexedDB | structured, large, async | [[Web Platform IndexedDB]] |
| The job list itself | HTTP response | the server owns it; caching is its own topic | [[_Caching\|Caching]] |
[^5]

## Gotchas

> [!warning] CORS is enforced by the browser, not the server
> A cross-origin request without CORS headers still **reaches** the server. The browser only hides the response from JavaScript. So CORS is not a server-side access control. Real check: in Chrome 158 the API logged the `GET` even though `fetch()` rejected.

> [!warning] "Same site" is looser than "same origin"
> `api.jobboard.example` and `jobboard.example` are different origins but the same site. That's why CORS still applies while `SameSite=Lax` cookies still flow.

## Check yourself

> [!question]- Are `https://jobboard.example` and `https://jobboard.example:8443` the same origin? The same site?
> Different origins (the port differs) but the same site (the port is ignored for site).

> [!question]- Which rule decides whether JS can read a cross-origin response, and which decides whether a cookie is sent?
> Reading is the same-origin policy plus CORS (origin-based). Sending cookies is `SameSite` (site-based) plus `fetch`'s `credentials` option.

> [!ai] Verified (2026-11-29, Chrome 158.0.8127.36 via Playwright 1.65.1, Node 24.22.3)
> A local API on `localhost:4001` and pages on `localhost:4000` (same site, cross-origin) and `127.0.0.1:4002` (cross-site) reproduced the table: cross-origin reads needed CORS, `SameSite=Lax` cookies went to the same-site API but not from the cross-site page, and a no-CORS `GET` reached the server while `fetch()` rejected with `TypeError: Failed to fetch`.

## Related

[[_Web Platform|Web Platform]] · [[Web Platform HTTP Methods]] · [[Web Platform CORS and Preflight]] · [[Web Platform Cookies]] · [[_Job Board|Job Board]]

[^1]: [[src 2026-11-29 web-platform docs]]: CORS guide (intro), Web Storage API, storage quotas ("How do browsers separate data")
[^2]: [[src 2026-11-29 web-platform docs]]: HTTP messages (Anatomy of an HTTP message)
[^3]: [[src 2026-11-29 web-platform docs]]: glossary/origin
[^4]: [[src 2026-11-29 web-platform docs]]: glossary/site
[^5]: [[src 2026-11-29 web-platform docs]]: cookies guide (Data storage), Web Storage API, IndexedDB API

> [!lesson-nav] Web Platform · 1 of 10
> [[_Web Platform|← Previous]] · [[_Web Platform|Topic map]] · [[Web Platform HTTP Methods|Next → HTTP Methods]]
