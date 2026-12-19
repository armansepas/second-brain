---
type: map
status: draft
sources: ["[[src 2026-11-29 web-platform docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Web Platform, Web Platform map, HTTP and browser basics]
tags: [web, http, browser]
---

# Web Platform

> [!abstract] What this topic is
> The browser-and-HTTP ground floor every web app stands on: methods, status codes, headers, `fetch`, cookies, Web Storage, IndexedDB and CORS (MDN and WHATWG living standards, captured 2026-11-29; behaviour checked in Chrome 158).
> By the end you can design the job board's API routes and responses, call them with one solid `fetch` wrapper, keep the session in a safe cookie, store UI state in the right browser store, and make CORS work on purpose.

## The running example

**The job board** ([[_Job Board|Job Board]]): the page at `https://jobboard.example` (`apps/web`) talks to the API at `https://api.jobboard.example` (`apps/api`).
Each note adds one piece: the routes, their status codes and headers, the `api()` fetch wrapper, the `__Host-session` cookie, CORS between the two origins, "recently viewed jobs" in `localStorage`, the apply draft in `sessionStorage`, and offline saved jobs in IndexedDB.

## The journey

```mermaid
flowchart TB
  subgraph why["Why"]
    A["Web Platform Overview"]
  end
  subgraph http["HTTP"]
    B["Web Platform HTTP Methods"] --> C["Web Platform HTTP Status Codes"] --> D["Web Platform HTTP Headers"]
  end
  subgraph browser["The browser"]
    E["Web Platform Fetch API"] --> F["Web Platform Cookies"] --> G["Web Platform CORS and Preflight"]
  end
  subgraph store["Client storage"]
    H["Web Platform Web Storage"] --> I["Web Platform IndexedDB"]
  end
  A --> B
  D --> E
  G --> H
  class A,B,C,D,E,F,G,H,I internal-link
```
*Click a box to open that note. Read left to right.*

## Reading order

| # | Note | You'll learn | The job board gets… |
|---|---|---|---|
| 1 | [[Web Platform Overview]] | request/response, origin vs site, where state lives | the map of web ↔ api |
| 2 | [[Web Platform HTTP Methods]] | safe, idempotent, choosing a method, `QUERY` | its API routes |
| 3 | [[Web Platform HTTP Status Codes]] | the five classes, 401 vs 403, 400 vs 422, redirects | precise error responses and UI messages |
| 4 | [[Web Platform HTTP Headers]] | message anatomy, key headers, forbidden and exposed headers | `Location`, `Retry-After`, the right `Content-Type` |
| 5 | [[Web Platform Fetch API]] | `ok` checks, bodies, credentials, timeouts, error kinds | the `api()` wrapper every call uses |
| 6 | [[Web Platform Cookies]] | `HttpOnly`, `Secure`, `SameSite`, `Partitioned`, expiry, prefixes | the `__Host-session` cookie |
| 7 | [[Web Platform CORS and Preflight]] | simple vs preflighted, credentials rules, `Vary: Origin` | `apps/api/src/cors.ts` |
| 8 | [[Web Platform Web Storage]] | `localStorage` vs `sessionStorage`, limits, `storage` event, no tokens | recently viewed jobs, the apply draft |
| 9 | [[Web Platform IndexedDB]] | databases, versions, object stores, transactions | offline saved jobs |

## Practice

| Kind | Note | Trains |
|---|---|---|
| Scenario | [[Web Platform Scenario - Sign-In Works in Postman but Not in the Browser]] | Debugging a cross-origin sign-in: fetch credentials, credentialed CORS and preflight, HttpOnly __Host- session cookie, same-site vs same-origin, and an Origin guard against CSRF (vs proxy and localStorage-token alternatives) |

## Related topics

- [[_Caching|Caching]]: `Cache-Control`, `ETag`, `304` in depth (this topic only points there)
- [[_Auth Concepts|Auth Concepts]] and [[_Better Auth|Better Auth]]: sessions and tokens built on the cookie rules here
- [[_Hono|Hono]] and [[_Node Backend|Node Backend]]: where the API's routes, status codes and CORS headers are written
- [[_TanStack Query|TanStack Query]]: caching and retries on top of the `api()` wrapper
- [[_Next.js|Next.js]]: the `apps/web` app that calls the API
- [[_Zod|Zod]]: validating request and response bodies
- [[_TypeScript|TypeScript]]: the types used in the examples
- Playwright (*no topic yet*): drove Chrome to verify these notes · `idb` / Dexie.js (*no topic yet*): IndexedDB wrappers

## Not covered yet

HTTP caching in depth (owned by [[_Caching|Caching]]) · conditional requests and ETags · content negotiation · HTTP/2 and HTTP/3 · Content Security Policy · Fetch metadata (`Sec-Fetch-*`) · Service Workers and the Cache API · Cookie Store API · Storage Access API · streaming bodies in depth · `fetchLater()`

Source: [[src 2026-11-29 web-platform docs]]

> [!lesson-nav] Web Platform
> [[Networking NGINX in Production|← Previous]] · [[index|All topics]] · [[Web Platform Overview|Next → Overview]]
