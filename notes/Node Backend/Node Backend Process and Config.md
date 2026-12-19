---
type: howto
status: draft
sources: ["[[src 2026-11-29 node-backend docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [--env-file, process.env, .env in Node, loadEnvFile, NODE_ENV, exit codes, process.exitCode]
tags: [node, backend, config, env]
---

# Node Backend Process and Config

> [!abstract] In one breath
> Config comes in through `process.env`. Node 26 loads `.env` files itself (`--env-file`), so you don't need the `dotenv` package. Every value is a **string**, so validate and convert it once at startup and fail fast.

## The story

The job board API needs a port, a log level, a shutdown timeout and, later, a partner feed URL. Locally they live in `.env`; in production the platform sets real environment variables.
Two classic bugs: `if (process.env.REMOTE_ONLY)` is true for the string `"false"`, and a typo in `PORT` only shows up when the first request fails.
Both go away when one module turns the environment into a typed, validated `Config`.

## The picture

```mermaid
flowchart LR
  A[".env file<br/>(--env-file)"] --> M["process.env<br/>all strings"]
  B[".env.local<br/>(later --env-file wins)"] --> M
  C["real environment<br/>(shell, container)"] -->|"beats any file"| M
  M --> V["loadConfig()<br/>Zod: coerce + validate"]
  V -->|valid| CFG["Config object<br/>numbers, enums, defaults"]
  V -->|invalid| X["log the fields,<br/>exit 1 before listening"]
```
*Real environment variables beat the file, later files beat earlier ones, and nothing reaches your app code without passing `loadConfig()`.*[^1][^2]

## How it works

### 1. Load `.env` with a flag
**Pattern:**
```bash
node --env-file=.env app.js                          # error if .env is missing
node --env-file=.env --env-file=.env.local app.js    # later file overrides earlier
node --env-file-if-exists=.env app.js                # missing file is fine
```
Both flags are stable since v24.10 / v22.21.[^1]

**In the job board API** (`apps/api/.env`, git-ignored, read by the `dev` script):
```bash
PORT=3000
LOG_LEVEL=debug          # comments after a value are allowed
SHUTDOWN_TIMEOUT_MS=10000
```
The `dev` script uses `--env-file-if-exists`, so CI and production, which have no `.env`, still start.

| Rule (real behaviour on 26.13.1) | Result |
|---|---|
| shell has `PORT=5000`, file has `PORT=3000` | `'5000'`: the environment wins[^1] |
| `--env-file=.env --env-file=.env.local` | `.env.local` values override[^1] |
| `--env-file=.missing` | `node: .missing: not found`, exit code **9** |
| `--env-file-if-exists=.missing` | `.missing not found. Continuing without it.` |
| `export GREETING="hi # not a comment"` | `export` ignored, `#` inside quotes kept[^3] |

From code: `process.loadEnvFile('.env')` loads a file into `process.env`, and `util.parseEnv(text)` parses one without touching it.[^3]

### 2. Every value is a string
"All values are interpreted as text."[^3] So `REMOTE_ONLY=true` gives `'true'`, and `PORT=3000` gives `'3000'`.

**In the job board API** (`src/config.ts`, the only file that reads `process.env`):
```ts
import * as z from 'zod'

const Env = z.object({
  PORT: z.coerce.number().int().min(0).max(65535).default(3000),   // '3000' → 3000
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  SHUTDOWN_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
  PARTNER_FEED_URL: z.url().optional(),
})
export type Config = z.infer<typeof Env>

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const result = Env.safeParse(env)
  if (!result.success) {
    console.error('Invalid environment:', z.flattenError(result.error).fieldErrors)
    process.exit(1)   // OK here: nothing is running yet, nothing to flush
  }
  return result.data
}
```
With `PORT=abc` it prints `Invalid environment: { PORT: [ 'Invalid input: expected number, received NaN' ] }` and exits 1. The schema tools come from [[_Zod|Zod]] ([[Zod Basics]]).

*Why Zod and not hand-written `Number(...)` checks:* one schema gives conversion, defaults, error messages and the `Config` type. Hand-written checks drift from the type.

> [!warning] `z.coerce.boolean()` is a trap for env flags
> It turns any non-empty string into `true`, so `'false'` becomes `true`. For a flag, use `z.enum(['true', 'false']).transform((v) => v === 'true')`.

### 3. `NODE_ENV`: only ever `production`
"There is no difference between development and production in Node.js." Some libraries read `NODE_ENV`, so always run with `NODE_ENV=production`. Branching your own code on other values (`development`, `staging`) is called an antipattern, because then staging no longer tests what production runs.[^4]
Use explicit settings instead (`LOG_LEVEL=debug`, not `if (NODE_ENV === 'development')`).

### 4. Exit codes and `process.exit`
- A Node process **exits by itself** when the event loop has nothing left to do.[^2]
- `process.exit(code)` stops *now*, even if writes to stdout or a pipe haven't finished. Prefer `process.exitCode = 1` and let the process end naturally.[^2]
- Codes worth knowing: `0` success, `1` uncaught error, `9` invalid argument (e.g. a missing `--env-file`), `13` a top-level `await` that never settled, `128 + n` killed by signal `n` (130 for SIGINT, 143 for SIGTERM).[^2][^5]

**In the job board API:** startup failures (bad config) may call `process.exit(1)`, because nothing is in flight. Everything after `listen()` sets `process.exitCode` instead (see [[Node Backend Graceful Shutdown]]).

### 5. Dev loop: `--watch`
`node --watch src/main.ts` restarts the process when the entry file or anything it imports changes (stable since v22).[^1] No nodemon needed.

## Gotchas

> [!warning] Assigning non-strings to `process.env` is deprecated
> `process.env.X = undefined` stores the string `'undefined'`. Use `delete process.env.X`.[^2]

> [!warning] `NODE_OPTIONS` in `.env`
> With `--env-file`, Node-config variables such as `NODE_OPTIONS` in the file *are* applied. With `process.loadEnvFile()` they have no effect, because Node has already started.[^1][^2]

> [!conflict] Is `--env-file` experimental?
> [[src 2026-11-29 node-backend docs]] (learn guide on env vars) still says ".env support is **experimental**"; the same source's v26.13.1 API docs (newer, versioned) say it is "no longer experimental" since v24.10.0. This note follows the API docs.

## Check yourself

> [!question]- The shell sets `PORT=5000` and `.env` has `PORT=3000`. Which one wins with `--env-file=.env`?
> `5000`. Real environment variables take precedence over the file.

> [!question]- Why is `if (process.env.REMOTE_ONLY)` a bug?
> The value is a string, and any non-empty string (including `'false'`) is truthy. Parse it once in `loadConfig()`.

> [!question]- When is `process.exit(1)` fine, and when should you set `process.exitCode` instead?
> Fine before the server starts, when nothing is pending. After that, set `process.exitCode` so pending writes and shutdown work can finish.

> [!ai] Verified (2026-11-29, Node 26.13.1, zod 4.6.7, TypeScript 7.0.2)
> All rows of the `.env` table are real runs in a scratch folder, including precedence, multiple files, exit code 9 and the "Continuing without it" message. `util.parseEnv` and `process.loadEnvFile()` returned the documented values. `loadConfig()` with `PORT=abc` printed the error shown and exited 1. The `z.coerce.boolean()` warning is from Zod's coercion rules ([[src 2026-11-29 zod docs]]), not from the Node docs.

## Related

[[Node Backend Modules and TypeScript]] · [[Node Backend Graceful Shutdown]] · [[Node Backend Structured Logging]] · [[_Zod|Zod]] · [[Zod Primitives and Strings]]

[^1]: [[src 2026-11-29 node-backend docs]]: cli (`--env-file`, `--env-file-if-exists`, `--watch`)
[^2]: [[src 2026-11-29 node-backend docs]]: process (`process.env`, `process.loadEnvFile`, `process.exit`, `process.exitCode`, Signal events)
[^3]: [[src 2026-11-29 node-backend docs]]: environment_variables (DotEnv)
[^4]: [[src 2026-11-29 node-backend docs]]: learn "Node.js, the difference between development and production"
[^5]: [[src 2026-11-29 node-backend docs]]: esm (Top-level await, exit code 13)

> [!lesson-nav] Node Backend · 4 of 12
> [[Node Backend Modules and TypeScript|← Previous]] · [[_Node Backend|Topic map]] · [[Node Backend HTTP Server|Next → HTTP Server]]
