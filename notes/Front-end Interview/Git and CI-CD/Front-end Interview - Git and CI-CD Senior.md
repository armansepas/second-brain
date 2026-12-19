---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[Networking NGINX in Production]]"]
questions: 2
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [senior]
aliases: []
tags: [interview, front-end-interview, git-and-ci-cd]
---

# Front-end Interview - Git and CI-CD Senior

> [!abstract] What this covers
> How environment config gets into a frontend build, and how to containerize a Next.js app. Tapsell's nice-to-haves include Docker and GitLab CI, and Azki and SnappShop name CI/CD ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q6 · hard · How do environment variables work in frontend builds? #level/senior

> [!success]- Answer
> **Short answer:** Browser code has no `process.env` at runtime. Bundlers **replace the variables with literal values at build time**. Only explicitly public variables get inlined (`NEXT_PUBLIC_*` in Next.js, `VITE_*` through `import.meta.env` in Vite). Anything inlined is visible to everyone in the JS bundle, so **never put secrets there**. Server-only variables (no prefix) stay on the server.
>
> **Why:** Inlining at build time means one build equals one environment. Building once and promoting the same image from staging to production then needs **runtime config**:
> - Read the variables on the server (Server Components, route handlers) and pass only the safe values down as props.
> - Or serve a `/config.json` or inline `window.__CONFIG__` from the server at request time.
> - Or template `index.html` at container start for static SPAs (envsubst in the Nginx entrypoint).
>
> ```ts
> // Next.js
> const apiUrl = process.env.API_URL;              // server-only; undefined in client bundle
> const sentryDsn = process.env.NEXT_PUBLIC_SENTRY_DSN; // inlined into client JS at build
> // Vite
> const base = import.meta.env.VITE_API_BASE;
> ```
>
> Pitfalls: dynamic access (`process.env[name]`) isn't replaced; changing a `NEXT_PUBLIC_` value needs a **rebuild**; `.env.local` must be in `.gitignore`; validate the env at startup with a schema so a missing variable fails fast.
>
> **Example: one image, two environments: the bug and the fix**
>
> ```tsx
> # ✗ Bug: build once on staging, promote the same image to production
> $ docker build --build-arg NEXT_PUBLIC_API_URL=https://staging-api.example.ir -t web:1.4.0 .
> $ docker run -e NEXT_PUBLIC_API_URL=https://api.example.ir web:1.4.0
> # production browsers still call staging-api: the value was baked in at build
> $ docker run --rm web:1.4.0 grep -rl "staging-api.example.ir" .next/static/chunks
> .next/static/chunks/app/layout-3f2a1c9b.js
>
> // ✓ Fix: read config at request time on the server, pass it down
> // app/layout.tsx (Server Component)
> import { connection } from "next/server";
> export default async function RootLayout({ children }: { children: React.ReactNode }) {
>   await connection();                     // render per request, so env is read at runtime
>   const config = { apiUrl: process.env.API_URL!, sentryDsn: process.env.SENTRY_DSN };
>   return (
>     <html lang="fa" dir="rtl">
>       <body><ConfigProvider value={config}>{children}</ConfigProvider></body>
>     </html>
>   );
> }
> # now: docker run -e API_URL=https://api.example.ir web:1.4.0  → calls production
> ```
>
> `NEXT_PUBLIC_*` values become string literals in the JS chunks during `next build`. Runtime `-e` flags can't change them, but they do reach server code.
>
> **Common wrong answer:** "Put the API key in `.env` and it's hidden." If client code reads it, it's in the bundle.
>
> **Follow-ups:** "How does a frontend call a paid API with a secret key?" → Through a server or BFF route that adds the key.
>
> **Learn it:** _No vault lesson yet._

### Q7 · hard · How do you Dockerize a Next.js app? #level/senior

> [!success]- Answer
> **Short answer:** Use a multi-stage build. Install dependencies with the lockfile, build with `output: 'standalone'` (Next traces only the files the server needs), then copy `.next/standalone`, `.next/static` and `public` into a slim Node runtime image and run `node server.js` as a non-root user. Put a CDN or Nginx in front for static assets and TLS.
>
> **Why:** Standalone output gives an image far smaller than copying all of `node_modules`, starts faster and has less attack surface.
>
> ```dockerfile
> FROM node:22-alpine AS deps
> WORKDIR /app
> COPY package.json pnpm-lock.yaml ./
> RUN corepack enable && pnpm install --frozen-lockfile
>
> FROM node:22-alpine AS build
> WORKDIR /app
> COPY --from=deps /app/node_modules ./node_modules
> COPY . .
> RUN corepack enable && pnpm build          # next.config: output: 'standalone'
>
> FROM node:22-alpine AS run
> WORKDIR /app
> ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
> RUN addgroup -S app && adduser -S app -G app
> COPY --from=build /app/public ./public
> COPY --from=build /app/.next/standalone ./
> COPY --from=build /app/.next/static ./.next/static
> USER app
> EXPOSE 3000
> CMD ["node", "server.js"]
> ```
>
> Senior details: a `.dockerignore` (node_modules, .git, .env); build args only for public variables, with secrets supplied at runtime; a health check endpoint for Kubernetes probes; **multiple replicas** need a shared ISR or data cache handler and a consistent build ID; sharp for image optimization in the runtime image, or an external image loader; graceful shutdown on SIGTERM.
>
> **Example: .dockerignore, build and run, plus the "unstyled page" bug**
>
> ```bash
> # .dockerignore
> node_modules
> .next
> .git
> .env*
> coverage
>
> $ docker build -t shop-web:1.4.0 .
> $ docker images shop-web
> REPOSITORY   TAG     SIZE
> shop-web     1.4.0   ~230MB      # single-stage with full node_modules: often 1GB+
>
> $ docker run -p 3000:3000 -e API_URL=https://api.example.ir shop-web:1.4.0
>    ▲ Next.js 15.3.2
>    - Local:        http://localhost:3000
>  ✓ Ready in 140ms
>
> # ✗ Bug seen in the browser: page has no CSS, Network tab shows
> #   GET /_next/static/css/a1b2c3.css 404
> # Cause: the Dockerfile copied .next/standalone but forgot
> #   COPY --from=build /app/.next/static ./.next/static
> # (standalone output does not include static/ or public/)
> ```
>
> Without `.dockerignore`, `COPY . .` sends your local `node_modules` and `.env` files into the build context, which makes builds slower and can leak secrets into the image. The missing-`static` 404 is the most common standalone mistake.
>
> **Common wrong answer:** A single-stage `COPY . . && npm install && npm run dev` image.
>
> **Follow-ups:** "Static export instead?" → `output: 'export'` gives a plain static site behind Nginx, but loses SSR, ISR, route handlers and middleware.
>
> **Learn it:** [[Networking NGINX in Production]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Git and CI-CD Basics]] · [[Front-end Interview - Git and CI-CD Intermediate]] · [[Front-end Interview - Git and CI-CD Expert]]

> [!lesson-nav] Front-end Interview · 47 of 63
> [[Front-end Interview - Git and CI-CD Intermediate|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Git and CI-CD Expert|Next → Git and CI-CD Expert]]
