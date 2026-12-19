---
type: concept
status: draft
sources: ["[[src 2026-11-29 web-platform docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [localStorage, sessionStorage, Web Storage API, storage event, localStorage vs sessionStorage]
tags: [web, browser, storage, security]
---

# Web Platform Web Storage

> [!abstract] In one breath
> `localStorage` and `sessionStorage` are synchronous string key/value stores scoped to an **origin**. `localStorage` is shared by every tab and survives restarts; `sessionStorage` belongs to one tab and dies with it. Any script on the page can read both, so they're for UI conveniences, **never for tokens**.

## The story

The job board wants two small comforts. A "Recently viewed jobs" strip that survives closing the browser and updates in every open tab. And a half-filled application that survives an accidental reload, without leaking into a second tab where the candidate applies to another job.
Neither needs the server, and neither belongs in a cookie, which would be sent on every request.[^1]

## The picture

```mermaid
flowchart TB
  subgraph origin["Origin https://jobboard.example"]
    LS[("localStorage<br/>one per origin, survives restart")]
    subgraph tabA["Tab A"]
      SA[("sessionStorage A")]
    end
    subgraph tabB["Tab B"]
      SB[("sessionStorage B")]
    end
  end
  tabA <--> LS
  tabB <--> LS
  tabA -. "setItem → 'storage' event fires in Tab B, not in A" .-> tabB
  OTHER["https://api.jobboard.example<br/>(other origin)"] -. "no access" .-x LS
```
*One `localStorage` per origin shared by all tabs; one `sessionStorage` per tab and origin.*[^2]

## How it works

### 1. localStorage vs sessionStorage

| | `localStorage` | `sessionStorage` |
|---|---|---|
| Scope | origin | origin **+ tab** (top-level browsing context) |
| Lifetime | until cleared (no expiry) | until the tab closes; survives reloads and restores |
| New tab, same site | same data | a new, empty session (a tab opened from another copies its opener's data once) |
| Size | 5 MiB per origin | 5 MiB per origin |
| `storage` event | other tabs of the origin | only other frames in the **same** tab |
| Private browsing | behaves like `sessionStorage` | cleared with the private session |
[^2][^3][^4]

Both are **synchronous**: big reads and writes block the main thread.[^2] Over the limit, `setItem` throws `QuotaExceededError`.[^3]
`http://` and `https://` versions of a site get separate stores, because they're separate origins.[^5]

### 2. Strings only
Keys and values are always strings. Serialise with JSON and validate on the way out.[^6]

**Pattern:**
```ts
localStorage.setItem("key", JSON.stringify(value));    // write
const raw = localStorage.getItem("key");               // string | null (null = missing)
const value = raw ? JSON.parse(raw) : fallback;        // read
```
Use `setItem`/`getItem`, not `localStorage.key = …`: property access can collide with built-ins like `clear` and invites prototype pollution.[^6]

**In the job board** (`apps/web/src/features/jobs/recently-viewed.ts`):
```ts
const KEY = "jobboard:recentlyViewed";   // prefix keys: every page on the origin shares one store
const MAX = 10;

export function readRecentlyViewed(): string[] {
  try {
    const raw = localStorage.getItem(KEY);          // null when the key doesn't exist
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];                                      // storage disabled, or corrupted JSON
  }
}

export function markViewed(jobId: string): void {
  const next = [jobId, ...readRecentlyViewed().filter((id) => id !== jobId)].slice(0, MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(next)); // values are strings: serialize yourself
  } catch (e) {
    if (e instanceof DOMException && e.name === "QuotaExceededError") return; // a nice-to-have, drop it
    throw e;
  }
}
```

### 3. Sync tabs with the `storage` event
The event fires in **other** documents that share the storage area, never in the one that wrote.[^7] It carries `key`, `oldValue`, `newValue`, `url` and `storageArea`.[^6]
After `clear()`, the key is `null`, and clearing an already empty store fires nothing (the HTML spec's `clear()` steps).[^8]

```ts
export function onRecentlyViewedChange(cb: (ids: string[]) => void): () => void {
  const handler = (e: StorageEvent) => {
    if (e.storageArea === localStorage && (e.key === KEY || e.key === null)) cb(readRecentlyViewed()); // key null = clear()
  };
  window.addEventListener("storage", handler);
  return () => window.removeEventListener("storage", handler); // call on unmount
}
```

### 4. The draft: per tab
```ts
export const draftKey = (jobId: string) => `jobboard:applyDraft:${jobId}`;
export function saveDraft(jobId: string, draft: Record<string, string>): void {
  sessionStorage.setItem(draftKey(jobId), JSON.stringify(draft));  // gone when this tab closes
}
```
Why `sessionStorage` and not `localStorage`: two tabs applying to two jobs keep separate drafts, and a shared computer doesn't keep the draft once the tab closes.

## Never store tokens here

> [!danger] Session IDs, access tokens, refresh tokens: not in Web Storage
> OWASP: "Do not store session identifiers in local storage as the data is always accessible by JavaScript. Cookies can mitigate this risk using the `httpOnly` flag." and "A single Cross Site Scripting can be used to steal all the data in these objects".[^9]
> The HTML spec adds that user agents should treat stored data as "potentially sensitive", and there's no way to restrict access by path.[^8]
> **In the job board:** the session lives in an `HttpOnly` cookie (see [[Web Platform Cookies]]). Web Storage holds only job IDs and drafts that are harmless if read.

| Put it in… | When |
|---|---|
| `HttpOnly` cookie | anything that proves who the user is |
| `localStorage` | small, non-secret preferences and history |
| `sessionStorage` | small, non-secret, per-tab state |
| [[Web Platform IndexedDB]] | larger or structured data, offline copies |

## Gotchas

> [!warning] Storing an object stores `"[object Object]"`
> `setItem("obj", { a: 1 })` silently saves the string `"[object Object]"` (real Chrome 158 result). Always `JSON.stringify`.

> [!warning] It can throw even when it "exists"
> Private modes or settings can make storage unusable while `window.localStorage` exists. Wrap reads and writes in `try/catch`.[^6]

> [!warning] Same origin = shared store
> Two apps on one origin share one `localStorage`. Prefix keys (`jobboard:`), or host apps on separate subdomains.[^8][^9]

## Check yourself

> [!question]- A candidate opens a job in a new tab. Does it see the other tab's `sessionStorage` draft?
> No. A new tab starts its own session. (A tab opened *by* the page gets a one-time copy of its opener's data.)

> [!question]- Why doesn't the tab that called `setItem` receive the `storage` event?
> By design: the event exists to tell *other* documents. The writer already knows.

> [!question]- Why not keep the access token in `localStorage` "for convenience"?
> Any script on the origin, including an injected one, can read it. An `HttpOnly` cookie can't be read by JS at all.

> [!ai] Verified (2026-11-29, Chrome 158 via Playwright 1.65.1, TypeScript 7.0.2)
> `recently-viewed.ts` passes `tsc --strict` and ran in Chrome: `markViewed` j1, j2, j1 gave `["j1","j2"]`; corrupted JSON gave `[]`. A second tab's listener received the change (key `jobboard:recentlyViewed`, with `oldValue`/`newValue`/`url`), then `null` for `clear()`, then nothing for a second `clear()`. The writing tab got no event. `sessionStorage` from tab A was `null` in tab B. `localStorage.setItem(42, 7)` stored the key `"42"` and value `"7"`. A 4 M-character string was stored and a 6 M-character string threw `QuotaExceededError: Failed to execute 'setItem' on 'Storage': Setting the value of 'big' exceeded the quota.`

## Related

[[Web Platform IndexedDB]] · [[Web Platform Cookies]] · [[Web Platform Overview]] · [[_Auth Concepts|Auth Concepts]] · [[_React|React]]

[^1]: [[src 2026-11-29 web-platform docs]]: Using HTTP cookies (Data storage); HTML spec, Web storage introduction
[^2]: [[src 2026-11-29 web-platform docs]]: Web Storage API (Concepts and usage, Private Browsing)
[^3]: [[src 2026-11-29 web-platform docs]]: Storage quotas and eviction criteria (Web Storage); Storage Standard quota table
[^4]: [[src 2026-11-29 web-platform docs]]: Window.sessionStorage
[^5]: [[src 2026-11-29 web-platform docs]]: Window.localStorage
[^6]: [[src 2026-11-29 web-platform docs]]: Using the Web Storage API (Basic concepts, Testing for availability, Responding to storage changes)
[^7]: [[src 2026-11-29 web-platform docs]]: Window: storage event
[^8]: [[src 2026-11-29 web-platform docs]]: HTML spec, Web storage (clear() steps, 12.3.2 Sensitivity of data, 12.4.2 Cross-directory attacks)
[^9]: [[src 2026-11-29 web-platform docs]]: OWASP HTML5 Security Cheat Sheet (Local Storage)

> [!lesson-nav] Web Platform · 8 of 10
> [[Web Platform CORS and Preflight|← Previous]] · [[_Web Platform|Topic map]] · [[Web Platform IndexedDB|Next → IndexedDB]]
