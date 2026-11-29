---
type: source
status: draft
sources: []
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Web Platform docs, MDN HTTP docs, WHATWG Fetch]
tags: [web, http, browser]
---

# Web Platform docs

## Origin

- **What:** MDN reference and guide pages on HTTP, the Fetch API, cookies, Web Storage, IndexedDB and CORS, plus the WHATWG specs behind them. One OWASP cheat sheet adds the security guidance on tokens in storage.
- **MDN:** `mdn/content` on GitHub → `files/en-us/…/index.md` (raw markdown), branch `main`, commit `f57bb8c446bc` (2026-11-28). Site: https://developer.mozilla.org
  - HTTP: `web/http/reference/methods` (+ `query`, `patch`, `options`), `web/http/reference/status` (+ 201, 204, 304, 401, 403, 409, 422, 429), `web/http/reference/headers` (+ `set-cookie`, `cookie`, `content-type`, `cache-control`, `vary`, `origin`, `location`, `retry-after`, `access-control-*`), `web/http/guides/overview`, `web/http/guides/messages`, `web/http/guides/cookies`, `web/http/guides/cors`
  - Glossary: `safe/http`, `idempotent`, `site`, `origin`, `preflight_request`, `cors-safelisted_request_header`, `cors-safelisted_response_header`, `forbidden_request_header`
  - APIs: `web/api/fetch_api` (+ `using_fetch`), `web/api/window/fetch`, `web/api/response/ok`, `web/api/request/request`, `web/api/abortsignal/timeout_static`, `web/api/web_storage_api` (+ `using_the_web_storage_api`), `web/api/window/localstorage`, `web/api/window/sessionstorage`, `web/api/window/storage_event`, `web/api/storage_api/storage_quotas_and_eviction_criteria`, `web/api/indexeddb_api` (+ `using_indexeddb`, `basic_terminology`), `web/api/document/cookie`
  - Privacy and security: `web/privacy/guides/third-party_cookies` (+ `partitioned_cookies`), `web/security/practical_implementation_guides/cookies`, `web/security/attacks/csrf`
- **WHATWG Fetch Standard:** `whatwg/fetch` → `fetch.bs`, commit `d7fc0fdb1bdc` (2026-11-20). https://fetch.spec.whatwg.org
- **WHATWG HTML, Web storage chapter:** https://html.spec.whatwg.org/multipage/webstorage.html, "Living Standard — Last Updated 27 November 2026" (repo commit `30f7046075a1`)
- **WHATWG Storage Standard:** `whatwg/storage` → `storage.bs`, commit `115691c51583` (2026-10-19). https://storage.spec.whatwg.org
- **OWASP HTML5 Security Cheat Sheet:** `OWASP/CheatSheetSeries` → `cheatsheets/HTML5_Security_Cheat_Sheet.md`, commit `f9bd7a92563e`
- **Author:** MDN contributors (Mozilla); WHATWG editors; OWASP contributors
- **Version at capture:** living standards, no package version. Behaviour was checked in **Google Chrome 158.0.8127.36** (driven by Playwright 1.65.1) and Node 24.22.3.
- **Raw copy:** `raw/2026-11-29 web-platform-docs/` (safe to delete; the quotes below hold the key claims; `MANIFEST.md` lists every file)

## Summary

HTTP is a request/response protocol: a method says what the client wants, a status code says how it went, and headers carry the metadata (types, caching, cookies, CORS).
`fetch()` is the browser's promise-based HTTP client. It rejects only on network-level failure, never on a 4xx/5xx status, and it applies CORS and cookie rules on every cross-origin call.
Cookies are server-set, sent automatically, and scoped by `Domain`/`Path`/`SameSite`. Web Storage and IndexedDB are origin-scoped stores that only JavaScript reads, so they're the wrong place for session tokens.

## Key quotes

**HTTP methods and status codes**
- "HTTP defines a set of **request methods** to indicate the purpose of the request and what is expected if the request is successful." (methods)
- "An HTTP method is **safe** if it doesn't alter the state of the server. In other words, a method is safe if it leads to a read-only operation." (glossary/safe)
- "In particular, an application should not allow GET requests to alter its state." (glossary/safe)
- "An HTTP method is **idempotent** if the intended effect on the server of making a single request is the same as the effect of making several identical requests." (glossary/idempotent)
- "A client can safely retry a request that uses an idempotent method" (glossary/idempotent)
- "the first call of a DELETE will likely return a 200, while successive ones will likely return a 404." (glossary/idempotent)
- Methods table: GET, QUERY, HEAD = safe, idempotent, cacheable; OPTIONS, TRACE = safe, idempotent; PUT, DELETE = idempotent, not safe; POST, PATCH = neither, "Conditional" cacheable; CONNECT = neither. (methods)
- "The `QUERY` method initiates a server-side query. It requests that the target resource process the request content in a safe and idempotent manner" (methods/query; spec URL rfc10008)
- "When a query is small enough to fit in the URI, `GET` remains a good choice: it produces a URL that can be bookmarked, linked to, and cached without extra work." (methods/query)
- "Historically, clients following a 301 or 302 redirect have been allowed to change a `POST` request into a `GET` request." (methods/query, Redirection)
- "Responses are grouped in five classes" 100–199, 200–299, 300–399, 400–499, 500–599. (status)
- "201 Created … a new resource was created as a result. This is typically the response sent after POST requests" (status)
- "204 No Content: There is no content to send for this request, but the headers are useful." (status)
- "Although the HTTP standard specifies 'unauthorized', semantically this response means 'unauthenticated'." (status, 401)
- "403 Forbidden … Unlike `401 Unauthorized`, the client's identity is known to the server." (status)
- "409 Conflict: This response is sent when a request conflicts with the current state of the server." (status)
- "422 Unprocessable Content: The request was well-formed but was unable to be followed due to semantic errors." (status) · "Clients that receive a `422` response should expect that repeating the request without modification will fail with the same error." (status/422)
- "429 Too Many Requests: The user has sent too many requests in a given amount of time" (status)
- "307 … the user agent _must not_ change the HTTP method used" · "303 See Other … to get the requested resource at another URI with a GET request." (status)
- "An ok status is a status in the range 200 to 299, inclusive." · "A null body status is a status that is 101, 103, 204, 205, or 304." (Fetch spec)

**Headers and messages**
- "In HTTP/1.X, a header is a case-insensitive name followed by a colon" · "In HTTP/2 and above, headers are displayed in lowercase when viewed in developer tools" (headers)
- "Custom proprietary headers have historically been used with an `X-` prefix, but this convention was deprecated in 2012" (headers)
- Message anatomy: "A start-line … An optional set of HTTP headers … An empty line … An optional body" (messages)
- "Many headers are set automatically by the browser and can't be set by a script: these are called Forbidden request headers." (using_fetch)
- Fetch spec forbidden request-header names include `Cookie`, `Host`, `Origin`, `Referer`, `Content-Length`, `Set-Cookie`, plus any name starting with `proxy-` or `sec-`. (Fetch spec)
- CORS-safelisted response headers: "Cache-Control, Content-Language, Content-Length, Content-Type, Expires, Last-Modified, Pragma" · "Additional headers can be added to the safelist using Access-Control-Expose-Headers." (glossary)

**fetch**
- "A `fetch()` promise only rejects when the request fails, for example, because of a badly-formed request URL or a network error. A `fetch()` promise _does not_ reject if the server responds with HTTP status codes that indicate errors (`404`, `504`, etc.)." (window/fetch)
- "As soon as the browser has received the response status and headers from the server (and potentially before the response body itself has been received), the promise returned by `fetch()` is fulfilled with a Response object." (using_fetch)
- "request bodies are streams, and making the request reads the stream, so if a request contains a body, you can't make it twice" · "it's not possible to read the same response (or request) body more than once" (using_fetch)
- "By default, credentials are only included in same-origin requests." · `omit`, `same-origin` (the default), `include` (using_fetch)
- "Note that if a cookie's SameSite attribute is set to Strict or Lax, then the cookie will not be sent cross-site, even if `credentials` is set to `include`." (using_fetch)
- "For fetch requests the default value of `mode` is `cors`" · "Most of the time a website should not use `no-cors`" (using_fetch)
- "The signal aborts with a `TimeoutError` DOMException on timeout." (AbortSignal.timeout)

**Cookies**
- "A **cookie** … is a small piece of data a server sends to a user's web browser." (cookies)
- "`HttpOnly`: Forbids JavaScript from accessing the cookie … a cookie that has been created with `HttpOnly` will still be sent with JavaScript-initiated requests" (set-cookie)
- "`Secure`: … the cookie is sent to the server only when a request is made with the `https:` scheme (except on localhost)" (set-cookie)
- "`Max-Age` … A zero or negative number will expire the cookie immediately. If both `Expires` and `Max-Age` are set, `Max-Age` has precedence." (set-cookie)
- "If unspecified, the cookie becomes a **session cookie**." · "Many web browsers have a _session restore_ feature … Session cookies will also be restored" (set-cookie)
- "If omitted, the cookie is returned only to the host that sent it (i.e., it becomes a 'host-only cookie')." (set-cookie, Domain)
- `SameSite=Strict`: "Send the cookie only for requests originating from the same site that set the cookie." · `Lax`: also for cross-site requests that are a "top-level navigation" with a "safe method" · `None`: "The `Secure` attribute must also be set" (set-cookie)
- "Some browsers use `Lax` as the default value if `SameSite` is not specified" (set-cookie)
- "`Partitioned` … Note that if this is set, the Secure directive must also be set." (set-cookie)
- "Cookies marked `Partitioned` are double-keyed: by the origin that sets them _and_ the origin of the top-level page." (partitioned_cookies)
- "The partition key is based on the site, including the scheme, of the top-level URL the browser was visiting when the request was made to the URL endpoint that set the cookie." (partitioned_cookies)
- "`__Host-`: … must be set with the `Secure` attribute … must not have a `Domain` attribute specified, and the `Path` attribute must be set to `/`." (set-cookie)
- "Browsers block frontend JavaScript code from accessing the `Set-Cookie` header" (set-cookie)
- "browsers will ignore `Set-Cookie` headers present in the server's response unless the request includes credentials." (set-cookie)
- "a maximum size per cookie (usually 4KB)" · "Cookies are sent with every request, so they can worsen performance" (cookies)
- "To immediately remove a cookie, set the cookie again with the same name, path, and domain (if specified), and set its `Expires` attribute to a date in the past or its `Max-Age` attribute to `0` or negative." (cookies)
- "Cookies that persist user sessions for example should have the `HttpOnly` attribute set" (cookies)
- "Set the `SameSite` attribute to `Strict` or `Lax` … This is a partial defense against CSRF" (security guide, cookies)

**Origin and site**
- "Web content's **origin** is defined by the _scheme_ (protocol), _hostname_ (domain), and _port_ of the URL used to access it." (glossary/origin)
- "a site is determined by the _registrable domain_ portion of the domain name" · "the port number is ignored when determining the site" (glossary/site)

**CORS**
- "**Cross-Origin Resource Sharing** (CORS) is an HTTP-header based mechanism that allows a server to indicate any origins (domain, scheme, or port) other than its own from which a browser should permit loading resources." (cors)
- A simple request uses GET, HEAD or POST, only CORS-safelisted request headers, and a `Content-Type` of only "`application/x-www-form-urlencoded`, `multipart/form-data`, `text/plain`". (cors)
- "for 'preflighted' requests the browser first sends an HTTP request using the OPTIONS method to the resource on the other origin, in order to determine if the actual request is safe to send." (cors)
- "CORS failures result in errors but for security reasons, specifics about the error _are not available to JavaScript_." (cors)
- "The server **must not** specify the `*` wildcard for the `Access-Control-Allow-Origin` response-header value [for credentialed requests], but must instead specify an explicit origin" (cors)
- "CORS-preflight requests must never include credentials." (cors) · "a CORS-preflight request never includes credentials." (Fetch spec)
- "the server should also include `Origin` in the Vary response header" (cors)
- `Access-Control-Max-Age`: "Firefox caps this at 24 hours (86400 seconds)" · "Chromium (starting in v76) caps at 2 hours (7200 seconds)" · "The default value is 5 seconds." (access-control-max-age)
- "It needs to be an opt-in mechanism to prevent leaking data from responses behind a firewall (intranets)." (Fetch spec, CORS protocol)
- "if a resource cannot be accessed from a random device connected to the web using curl and wget the aforementioned header is not to be included." (Fetch spec, Basic safe CORS protocol setup)
- "If value's length is greater than 128, then return false." (Fetch spec, CORS-safelisted request-header)

**Web Storage**
- "`sessionStorage` is partitioned by browser tabs and by origin." · "`localStorage` is partitioned by origin only." (web_storage_api)
- "Both `sessionStorage` and `localStorage` in Web Storage are synchronous in nature." (web_storage_api)
- "The keys and the values are always strings" (using_the_web_storage_api)
- "`localStorage` data **is specific to the protocol of the document**." (localstorage)
- "Opening a page in a new tab or window creates a new session with the value of the top-level browsing context, which differs from how session cookies work." (sessionstorage)
- "The event is _not_ fired on the window that made the change." (storage_event)
- "Browsers can store up to 5 MiB of local storage, and 5 MiB of session storage per origin." · "Once this limit is reached, browsers throw a `QuotaExceededError` exception" (storage quotas)
- Storage Standard quota table: `localStorage` and `sessionStorage` "5 × 2^20 (i.e., 5 mebibytes)"; `indexedDB` null. (storage.bs)
- "In private mode, `localStorage` is treated like `sessionStorage`." (web_storage_api)
- "If this's map is empty, then return. Clear this's map. Broadcast this with null, null, and null." (HTML spec, `clear()`)
- "User agents should treat persistently stored data as potentially sensitive" (HTML spec, 12.3.2)
- "There is no feature to restrict the access by pathname." (HTML spec, 12.4.2)
- "Do not store session identifiers in local storage as the data is always accessible by JavaScript. Cookies can mitigate this risk using the `httpOnly` flag." (OWASP)
- "A single Cross Site Scripting can be used to steal all the data in these objects" (OWASP)

**IndexedDB**
- "IndexedDB is a low-level API for client-side storage of significant amounts of structured data, including files/blobs." (indexeddb_api)
- "Operations performed using IndexedDB are done asynchronously, so as not to block applications." (indexeddb_api)
- "Transactions have three available modes: `readonly`, `readwrite`, and `versionchange`." (using_indexeddb)
- "If you make a transaction and return to the event loop without using it then the transaction will become inactive." (using_indexeddb)
- "Version numbers are integers, so the values passed are subject to rounding" (using_indexeddb)
- "Best-effort: this is the way that data is stored by default." · "navigator.storage.persist()" for persistent storage (storage quotas)

**CSRF, `Origin` and credentialed CORS** (added for [[Web Platform Scenario - Sign-In Works in Postman but Not in the Browser]])
- "a website that uses `fetch()` or `XMLHttpRequest` can defend against CSRF by ensuring that the state-changing requests that it issues are never simple requests." (web/security/attacks/csrf, Avoiding simple requests)
- "your website will be vulnerable to a CSRF attack from a particular origin if its response to a state-changing request includes: The `Access-Control-Allow-Origin` response header, and the header lists the sender's origin; The `Access-Control-Allow-Credentials` response header." (csrf, Non-simple requests and CORS)
- "Effectively, if you rely on same-site protection, you have to trust all your site's subdomains." (csrf, Defense in depth: SameSite cookies)
- "user agents add the `Origin` request header to: cross origin requests. same-origin requests except for GET or HEAD requests" · `null` in cases including "Certain Referrer-Policy values, for requests that use neither GET nor HEAD and aren't made in cors mode (e.g., basic form posts)." (headers/origin)
- "CORS-preflight requests must never include credentials. The _response_ to a preflight request must specify `Access-Control-Allow-Credentials: true` to indicate that the actual request can be made with credentials." (cors, Preflight requests and credentials)
- "By default, credentials are only included in same-origin requests. To customize this behavior, as well as to control whether the browser respects any **`Set-Cookie`** response headers, set the `credentials` option" (using_fetch)
- "If your site authenticates users, it should regenerate and resend session cookies, even ones that already exist, whenever a user authenticates." (cookies guide)
- "415 Unsupported Media Type: The media format of the requested data is not supported by the server, so the server is rejecting the request." (status)

**Storage details and the theme cookie** (added for [[Web Platform Capstone - Remembered Job Search]])
- "Various browsers offer settings that disable the storage API, without hiding the global object. So a browser may _support_ `localStorage`, but not make it _available_ to the scripts on the page." (using_the_web_storage_api, Testing for availability)
- "A page session lasts as long as the tab or the browser is open, and survives over page reloads and restores." (sessionstorage)
- `setItem` steps: "If this's map[key] exists: Set oldValue to this's map[key]. If oldValue is value, then return." · "Broadcast this with key, oldValue, and value." · `removeItem` "Broadcast this with key, oldValue, and null." (HTML spec, 12.2.1)
- "Unfortunate as it is, iteration order is not defined and can change upon most mutations." (HTML spec, 12.2.1)
- "A single Cross Site Scripting can be used to load malicious data into these objects too, so don't consider objects in these to be trusted." · "every object is shared within an origin and protected with the Same Origin Policy. Avoid hosting multiple applications on the same origin, all of them would share the same localStorage object" (OWASP, Local Storage)
- "**Personalization**: User preferences such as display language and UI theme." (cookies guide, uses)
- `Path`: "If omitted, this attribute defaults to the path component of the request URL. For example, if a cookie is set by a request to `https://example.com/docs/Web/HTTP/index.html`, the default path would be `/docs/Web/HTTP/`." (set-cookie)
- "A string containing a semicolon-separated list of all cookies (i.e., `key=value` pairs). Note that each _key_ and _value_ may be surrounded by whitespace … some user agents may not abide by this." · "you can only set/update a single cookie at a time using this method" · "`;max-age=max-age-in-seconds`: … (e.g., `60*60*24*365` or 31536000 for a year)" (document/cookie)
- "Including a `Vary` header ensures that responses are separately cached based on the headers listed in the `Vary` field." (vary) · "The `private` response directive indicates that the response can be stored only in a private cache (e.g., local caches in browsers)." (cache-control)

## Notes created

[[_Web Platform|Web Platform]] (entry) · [[Web Platform Overview]] · [[Web Platform HTTP Methods]] · [[Web Platform HTTP Status Codes]] · [[Web Platform HTTP Headers]] · [[Web Platform Fetch API]] · [[Web Platform Cookies]] · [[Web Platform CORS and Preflight]] · [[Web Platform Web Storage]] · [[Web Platform IndexedDB]]

## Not captured yet (still on MDN / the specs)

HTTP caching in depth (owned by the Caching topic) · conditional requests and ETags · content negotiation · Content Security Policy · Service Workers and the Cache API · Cookie Store API · Storage Access API · Fetch metadata headers (`Sec-Fetch-*`) · `fetchLater()` · streams in depth
