---
type: source
status: draft
sources: []
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Node Backend docs, Node.js docs]
tags: [node, backend, http]
---

# Node Backend docs

## Origin

- **What:** the official Node.js API docs and learn guides, plus the release schedule. The middleware pattern is not in the Node docs, so three framework guides (Express 5, Koa, Hono) were added as sources for that one concept.
- **Fetched:** 2026-11-29, as raw markdown from GitHub.
- **Version at capture:** Node.js **26.13.1 'Lithium' (LTS)**, released 2026-11-11 (security release). Bundled: npm 11.20.0, V8 14.6, undici 8.12.4.

| Part | Repo and path | Ref |
|---|---|---|
| API docs | `nodejs/node` → `doc/api/` (`process`, `cli`, `environment_variables`, `esm`, `packages`, `modules`, `typescript`, `http`, `errors`, `events`, `stream`, `globals`, `test`, `util`, `console`, `timers`, `async_context`) | tag `v26.13.1` (commit `e9c277643b`) |
| Changelog | `nodejs/node` → `doc/changelogs/CHANGELOG_V26.md` | `main`, 2026-11-29 |
| Release schedule | `nodejs/Release` → `README.md`, `schedule.json` | `main` (commit `6065a837c0`) |
| Releases page | `nodejs/nodejs.org` → `apps/site/pages/en/about/previous-releases.mdx` | `main` (commit `b994bf0862`) |
| Release list | https://nodejs.org/dist/index.json (latest per line: 27.0.0-alpha.0.2.0 on 2026-11-25, 26.13.1 'Lithium' and 24.22.3 'Krypton' on 2026-11-10, 22.23.5 'Jod' on 2026-11-11) | fetched 2026-11-29 |
| Learn guides | `nodejs/learn` → `pages/` (event loop, nextTick, don't block, env vars, HTTP transaction, streams, backpressure, fetch, test runner, mocking, dev vs prod, run TypeScript natively) | `main` (commit `3145b94069`) |
| Middleware | `expressjs/expressjs.com` → `src/content/docs/en/5x/guide/` (writing-middleware, using-middleware, error-handling) | `main` (commit `fd01e6bd58`) |
| Middleware | `koajs/koa` → `docs/guide.md`, `Readme.md` | `master` (commit `86b9b9dbe8`) |
| Middleware | `honojs/website` → `docs/guides/middleware.md` | `main` (commit `fdcb40a38c`) |

- **Sites:** https://nodejs.org/api/ · https://nodejs.org/learn · https://github.com/nodejs/release#release-schedule
- **Authors:** Node.js contributors (the learn guides list GitHub handles per page). Express, Koa and Hono contributors for the middleware guides.
- **Raw copy:** `raw/2026-11-29 node-backend-docs/` (safe to delete; the quotes below hold the key claims)

## Summary

Node.js runs JavaScript on one event-loop thread and hands slow I/O to the OS and a small thread pool. A server stays fast only while each callback is short.
The current production line is Node 26 'Lithium' (Active LTS since 2026-10-28). From Node 27 on, a line ships once a year: Alpha, then Current, then 30 months of LTS.
The docs cover ESM and type stripping, `.env` loading, the `node:http` request/response streams, error propagation, signals and exit codes, streams with `pipeline`, the undici-based `fetch`, and the stable `node:test` runner.

## Key quotes

**Releases**
- "Production applications should only use _Active LTS_ or _Maintenance LTS_ releases." (nodejs.org previous-releases)
- "Starting with Node.js 27, the release cycle will be annual and every major version will move to _LTS_ status after its six-month _Current_ phase (and six additional months of _Alpha_ phase)." (nodejs.org previous-releases)
- "Alpha releases (for example, `27.0.0-alpha.0.0.0`) are signed, tagged, and tested through [CITGM][], but their API and ABI may change between releases. They are intended for library authors and CI pipelines, not for production use." (Release README)
- "Every release line receives 30 months of Long Term Support, for a total of 36 months from its first Current release to End-of-Life." (Release README)
- "This release marks the transition of Node.js 26.x into Long Term Support (LTS) with the codename 'Lithium'. It will continue to receive updates through to the end of April 2029." (CHANGELOG_V26, 26.13.0)
- "Highlights include the Temporal API enabled by default, updates to the V8 JavaScript engine to 14.6, Undici to 8.0, and several important deprecations and removals" (CHANGELOG_V26, 26.0.0)
- Schedule (schedule.json): v22 Jod maintenance from 2025-10-21, end 2027-04-30 · v24 Krypton maintenance from 2026-10-20, end 2028-04-30 · v26 Lithium LTS from 2026-10-28, maintenance from 2027-10-20, end 2029-04-30 · v27 alpha from 2026-10-28, current 2027-04-22, LTS 2027-10-20, end 2030-04-30.

**Event loop**
- "The event loop is what allows Node.js to perform non-blocking I/O operations — despite the fact that a single JavaScript thread is used by default — by offloading operations to the system kernel whenever possible." (learn: event-loop-timers-and-nexttick)
- "Each phase has a FIFO queue of callbacks to execute." (learn: event loop)
- "Starting with libuv 1.45.0 (Node.js 20), timers are run after the **poll** phase in each event loop iteration." (learn: event loop)
- "if we run the following script which is not within an I/O cycle (i.e. the main module), the order in which the two timers are executed is non-deterministic" (learn: event loop, setImmediate vs setTimeout)
- "if you move the two calls within an I/O cycle, the immediate callback is always executed first" (learn: event loop)
- "`process.nextTick()` … Stability: 3 - Legacy: Use [`queueMicrotask()`][] instead." (process)
- "Within Node.js, every time the "next tick queue" is drained, the microtask queue is drained immediately after. So in CJS modules `process.nextTick()` callbacks are always run before `queueMicrotask()` ones. However since ESM modules are processed already as part of the microtask queue, there `queueMicrotask()` callbacks are always executed before `process.nextTick()` ones" (process)
- "_Node.js is fast when the work associated with each client at any given time is "small"_." (learn: dont-block-the-event-loop)
- "In Node.js there are two types of threads: one Event Loop (aka the main loop, main thread, event thread, etc.), and a pool of `k` Workers in a Worker Pool (aka the threadpool)." (learn: dont-block)
- Worker Pool users listed: "`dns.lookup()`", "All file system APIs except `fs.FSWatcher()` and those that are explicitly synchronous", "`crypto.pbkdf2()`, `crypto.scrypt()`, `crypto.randomBytes()`, `crypto.randomFill()`, `crypto.generateKeyPair()`", "All zlib APIs except those that are explicitly synchronous" (learn: dont-block)

**Modules and TypeScript**
- "Authors can tell Node.js to interpret JavaScript as an ES module via the `.mjs` file extension, the `package.json` [`"type"`][] field with a value `"module"`, or the [`--input-type`][] flag with a value of `"module"`." (esm, Enabling)
- "A file extension must be provided when using the `import` keyword to resolve relative or absolute specifiers." (esm)
- "These CommonJS variables are not available in ES modules. `__filename` and `__dirname` use cases can be replicated via [`import.meta.filename`][] and [`import.meta.dirname`][]." (esm)
- "The `with { type: 'json' }` syntax is mandatory" (esm, JSON modules)
- "If a top level `await` expression never resolves, the `node` process will exit with a `13` [status code][]." (esm)
- "The CommonJS module `require` currently only supports loading synchronous ES modules (that is, ES modules that do not use top-level `await`)." (esm) · `require(esm)` "is no longer experimental" since v25.4.0 (modules)
- "By default Node.js will execute TypeScript files that contains only erasable TypeScript syntax. Node.js will replace TypeScript syntax with whitespace, and no type checking is performed." (typescript) · Type stripping "is now stable" since v25.2.0 / v24.12.0 (typescript)
- "Node.js ignores `tsconfig.json` files" (typescript)
- "The most prominent features that require transformation are: `Enum` declarations, `namespace` with runtime code, parameter properties, import aliases" (typescript)
- "the `type` keyword is necessary to correctly strip type imports. Without the `type` keyword, Node.js will treat the import as a value import, which will result in a runtime error." (typescript)
- Recommended tsconfig: `"target": "esnext"`, `"module": "nodenext"`, `"rewriteRelativeImportExtensions": true`, `"erasableSyntaxOnly": true`, `"verbatimModuleSyntax": true` (typescript)
- "Entries in the `"imports"` field must always start with `#`" (packages, Subpath imports)

**Process and env**
- "If the same variable is defined in the environment and in the file, the value from the environment takes precedence." (cli, `--env-file`)
- "You can pass multiple `--env-file` arguments. Subsequent files override pre-existing variables defined in previous files." · "An error is thrown if the file does not exist." (cli)
- `--env-file` and `--env-file-if-exists`: "no longer experimental" since v24.10.0 / v22.21.0 (cli)
- "when parsed by Node.js all values are interpreted as text, meaning that any value will result in a JavaScript string inside Node.js." (environment_variables)
- "Assigning a property on `process.env` will implicitly convert the value to a string. **This behavior is deprecated.**" (process)
- "**There is no difference between development and production in Node.js**" · "setting `NODE_ENV` to anything but `production` is considered an _antipattern_." (learn: dev vs prod)
- "Calling `process.exit()` will force the process to exit as quickly as possible even if there are still asynchronous operations pending … including I/O operations to `process.stdout` and `process.stderr`." (process)
- "Rather than calling `process.exit()` directly, the code _should_ set the `process.exitCode` and allow the process to exit naturally" (process)
- "`'SIGTERM'` and `'SIGINT'` have default handlers on non-Windows platforms that reset the terminal mode before exiting with code `128 + signal number`. If one of these signals has a listener installed, its default behavior will be removed." (process, Signal events)
- "`'SIGTERM'` is not supported on Windows, it can be listened on." (process)

**HTTP**
- "The function that's passed in to [`createServer`][] is called once for every HTTP request that's made against that server, so it's called the request handler." (learn: anatomy of an HTTP transaction)
- "all headers are represented in lower-case only, regardless of how the client actually sent them." (learn: HTTP transaction)
- "The `request` object that's passed in to a handler implements the [`ReadableStream`][] interface." (learn: HTTP transaction)
- "**If you don't have a listener for that event, the error will be _thrown_, which could crash your Node.js program.**" (learn: HTTP transaction, request errors)
- "It's important to set the status and headers _before_ you start writing chunks of data to the body." (learn: HTTP transaction)
- `server.close()`: "Stops the server from accepting new connections and closes all connections connected to this server which are not sending a request or waiting for a response." (http)
- `server.closeAllConnections()`: "This is a forceful way of closing all connections and should be used with caution. Whenever using this in conjunction with `server.close`, calling this _after_ `server.close` is recommended" (http)
- `server.closeIdleConnections()`: "Starting with Node.js 19.0.0, there's no need for calling this method in conjunction with `server.close` to reap `keep-alive` connections." (http)
- `server.headersTimeout` default: "The minimum between [`server.requestTimeout`][] or `60000`." · `server.requestTimeout` default `300000` · `server.keepAliveTimeout` default `5000` (http)
- `'clientError'`: "Default behavior is to try close the socket with an HTTP '400 Bad Request'" · "The socket **must be closed or destroyed** before the listener ends." (http)
- `server[Symbol.asyncDispose]()`: "Calls [`server.close()`][] and returns a promise that fulfills when the server has closed." (http, v24.2.0)

**Errors**
- "The [`error.message`][] property of errors raised by Node.js may be changed in any versions. Use [`error.code`][] to identify an error instead." (errors)
- "Any use of the JavaScript `throw` mechanism will raise an exception that _must_ be handled or the Node.js process will exit immediately." (errors)
- "If an `EventEmitter` does _not_ have at least one listener registered for the `'error'` event, and an `'error'` event is emitted, the error is thrown, a stack trace is printed, and the Node.js process exits." (events)
- "Using `async` functions with event handlers is problematic, because it can lead to an unhandled rejection in case of a thrown exception" (events)
- `--unhandled-rejections` "`throw`: Emit [`unhandledRejection`][]. If this hook is not set, raise the unhandled rejection as an uncaught exception. This is the default." (cli)
- "`'uncaughtException'` is a crude mechanism for exception handling intended to be used only as a last resort." · "**It is not safe to resume normal operation after `'uncaughtException'`.**" · "The correct use of `'uncaughtException'` is to perform synchronous cleanup of allocated resources (e.g. file descriptors, handles, etc) before shutting down the process." (process)
- "`error.cause` … It is used when catching an error and throwing a new one with a different message or code in order to still have access to the original error." (errors)

**Logging**
- "Writes may be synchronous depending on what the stream is connected to … Files: _synchronous_ on Windows and POSIX · TTYs (Terminals): _asynchronous_ on Windows, _synchronous_ on POSIX · Pipes (and sockets): _synchronous_ on Windows, _asynchronous_ on POSIX" (process, A note on process I/O)
- "consider this particularly careful when doing production logging to the process output streams." (process)
- "The following example uses `AsyncLocalStorage` to build a simple logger that assigns IDs to incoming HTTP requests and includes them in messages logged within each request." (async_context)

**Streams**
- "There are four fundamental stream types within Node.js: [`Writable`][] … [`Readable`][] … [`Duplex`][] … [`Transform`][]" (stream)
- "Once the size of the internal buffer reaches or exceeds the `highWaterMark`, `false` will be returned." (stream, Buffering)
- "The `highWaterMark` option is a threshold, not a limit" (stream)
- `getDefaultHighWaterMark`: "Defaults to `16` for `objectMode`. For byte streams, it defaults to `65536` (64 KiB) on non-Windows platforms and `16384` (16 KiB) on Windows." (stream)
- "One important caveat is that if the `Readable` stream emits an error during processing, the `Writable` destination _is not closed_ automatically." (stream, `readable.pipe`)
- "`stream.pipeline()` will call `stream.destroy(err)` on all streams except: `Readable` streams which have emitted `'end'` or `'close'`. `Writable` streams which have emitted `'finish'` or `'close'`." (stream)

**Fetch**
- "A browser-compatible implementation of the [`fetch()`][] function." · "The implementation is based upon [undici](https://undici.nodejs.org), an HTTP/1.1 client written from scratch for Node.js." · `fetch` "No longer experimental" since v21.0.0 (globals)
- `AbortSignal.timeout(delay)`: "Returns a new `AbortSignal` which will be aborted in `delay` milliseconds." · `AbortSignal.any(signals)`: "Returns a new `AbortSignal` which will be aborted if any of the provided signals are aborted." (globals)

**Test runner**
- "`node:test` … Stability: 2 - Stable" · "This module is only available under the `node:` scheme." (test)
- Default file patterns include "`**/*.test.{cjs,mjs,js}`" … "`**/test/**/*.{cjs,mjs,js}`", and with type stripping "`**/*.test.{cts,mts,ts}`" … (test)
- "When process-level test isolation is enabled, each matching test file is executed in a separate child process." (test)
- Code coverage: "Stability: 1 - Experimental", enabled with `--experimental-test-coverage` (test)

**Middleware (frameworks)**
- "_Middleware_ functions are functions that have access to the [request object](/api/request) (`req`), the [response object](/api/response) (`res`), and the `next` function in the application's request-response cycle." (Express 5, writing-middleware)
- "If the current middleware function does not end the request-response cycle, it must call `next()` to pass control to the next middleware function. Otherwise, the request will be left hanging." (Express 5)
- "The order of middleware loading is important: middleware functions that are loaded first are also executed first." (Express 5)
- "Starting with Express 5, middleware functions that return a Promise will call `next(value)` when they reject or throw an error." (Express 5)
- "error-handling functions have four arguments instead of three: `(err, req, res, next)`" · "You define error-handling middleware last, after other `app.use()` and routes calls" (Express 5, error-handling)
- "So when you add a custom error handler, you must delegate to the default Express error handler, when the headers have already been sent to the client" (Express 5, error-handling)
- "Koa's middleware stack flows in a stack-like manner, allowing you to perform actions downstream then filter and manipulate the response upstream." (Koa Readme)
- "When the furthest downstream middleware executes `next();`, it's really yielding to a noop function" (Koa guide)
- "Middleware that decide to respond to a request and wish to bypass downstream middleware may simply omit `next()`." (Koa guide)
- "The process before the `next` of the first registered Middleware is executed first, and the process after the `next` is executed last." (Hono middleware guide)
- "if the handler or any middleware throws, hono will catch it and either pass it to [your app.onError() callback] … or automatically convert it to a 500 response" (Hono)

## Disagreements inside the source

- The learn guide on env vars still says "Node.js 20 introduced **experimental** support for .env files", while the v26.13.1 API docs say `--env-file` is no longer experimental since v24.10.0. The API docs are newer and versioned; the notes follow them.

## Notes created

[[_Node Backend|Node Backend]] (entry) · [[Node Backend Overview]] · [[Node Backend Event Loop]] · [[Node Backend Modules and TypeScript]] · [[Node Backend Process and Config]] · [[Node Backend HTTP Server]] · [[Node Backend Middleware]] · [[Node Backend Error Handling]] · [[Node Backend Structured Logging]] · [[Node Backend Graceful Shutdown]] · [[Node Backend Streams]] · [[Node Backend Fetch]] · [[Node Backend Testing]]

## Not captured yet (still on nodejs.org)

worker_threads · cluster · permission model · `node:sqlite` · diagnostics (`diagnostics_channel`, inspector, heap snapshots) · single executable apps · http2 · `--run` and config files
