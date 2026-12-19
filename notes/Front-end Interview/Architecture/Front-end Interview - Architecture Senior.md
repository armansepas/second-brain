---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[Project Architectures Monolith vs Microservices vs Serverless]]", "[[Project Architectures Dependency Direction and Boundaries]]"]
questions: 3
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [senior]
aliases: []
tags: [interview, front-end-interview, architecture]
---

# Front-end Interview - Architecture Senior

> [!abstract] What this covers
> Design systems, micro-frontends and enforcing boundaries between modules. Azki (micro-frontends, module federation, Storybook), Tapsell (design system, micro-frontends) and SnappBox (shared libraries) ask about these ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q5 · hard · How do you build and run a design system? #level/senior

> [!success]- Answer
> **Short answer:** Build it in layers: **tokens** (color, type, spacing, radius, motion) → **primitives** (Box, Text, Stack) → **components** (Button, Select, Dialog) → **patterns** (forms, empty states). Version it with semver and a changelog, document it in Storybook, make a11y and RTL part of "done", and treat it as a product with consumers, adoption metrics and a contribution process.
>
> **Why:** A design system only works if teams *choose* to use it. That takes good docs, fast fixes, clear rules on what goes in it, and stable APIs.
>
> Key decisions:
> - **Tokens as the source of truth**, shared with designers (Figma variables) and exported to CSS variables and TS with a tool like Style Dictionary.
> - **Headless vs styled:** build on accessible headless primitives (Radix, React Aria) and add your own styles, or wrap MUI with your theme (Hamrah Mechanic uses MUI).
> - **API design:** composition over endless props (`<Dialog><Dialog.Title/>`), consistent `size`/`variant` names, typed props, and forwarding refs and native attributes.
> - **What goes in:** add things that are used by several teams and are stable. One-off components stay in product code.
> - **Releases:** Changesets and semver, codemods for breaking changes, and a deprecation period.
> - **Quality gates:** visual regression, axe, keyboard tests, RTL stories.
>
> **Example: one design-system component and its release**
>
> ```tsx
> // packages/ui/src/button/Button.tsx
> type ButtonProps = React.ComponentPropsWithRef<"button"> & {
>   variant?: "primary" | "secondary" | "danger";
>   size?: "sm" | "md";
>   loading?: boolean;
> };
> export function Button({ variant = "primary", size = "md", loading, disabled, children, ...rest }: ButtonProps) {
>   return (
>     <button {...rest} disabled={disabled || loading} aria-busy={loading || undefined}
>       className={cx("ds-btn", `ds-btn--${variant}`, `ds-btn--${size}`)}>
>       {loading && <Spinner aria-hidden />}
>       {children}
>     </button>
>   );
> }
> /* button.css uses tokens only:  .ds-btn--primary { background: var(--color-action); } */
>
> // .changeset/brave-dogs-sing.md, created with `pnpm changeset`
> // ---
> // "@acme/ui": minor
> // ---
> // Button: add `loading` (shows a spinner, sets aria-busy, blocks double submits).
>
> // On release: @acme/ui 3.4.0, CHANGELOG.md updated, consumers upgrade safely
> ```
>
> Spreading native props and `ref` means product teams never need a fork for `type` or `onClick`. The changeset turns each PR into a semver bump and a changelog entry, and that predictability is what earns adoption.
>
> **Common wrong answer:** "A design system is a component library." Without tokens, guidelines, docs, governance and design-team alignment, it's just a shared folder.
>
> **Follow-ups:** "How do you measure adoption?" → Scan the codebase for design-system imports vs custom duplicates, and track the share of screens using tokens.
>
> **Learn it:** _No vault lesson yet._

### Q6 · hard · When are micro-frontends worth it? #level/senior

> [!success]- Answer
> **Short answer:** When several **independent teams** need to build and **deploy separately** on one product surface, and the organization can pay for the overhead. For one team or a few teams, a well-bounded monorepo is cheaper. The costs are duplicated dependencies, version skew, inconsistent UX, harder performance work and a more complex local setup.
>
> **Why:** Micro-frontends solve an organizational problem (teams blocked on one release train), not a technical one. Integration options:
> - **Build-time** (npm packages): simple, but it's not independent deployment.
> - **Runtime with module federation** (webpack 5, Rspack, Module Federation 2.0): a host loads remote entries at runtime and shares singletons like React.
> - **Route-level split** behind a reverse proxy: each app owns URL prefixes. This is the simplest kind of independence.
> - **Web components or iframes:** strong isolation and good for mixing frameworks, but awkward for shared state and UX.
>
> ```js
> // host webpack config (module federation)
> new ModuleFederationPlugin({
>   name: 'shell',
>   remotes: { orders: 'orders@https://cdn.example.com/orders/remoteEntry.js' },
>   shared: { react: { singleton: true, requiredVersion: '^19.0.0' } },
> });
> ```
>
> Guardrails if you use them: a shared design system and tokens, a shared auth/session contract, typed contracts between host and remotes, a performance budget per remote, and a version policy for shared singletons.
>
> **Example: the remote side, a version clash, and a safe fallback**
>
> ```ts
> // orders/webpack.config.js (owned and deployed by the orders team)
> new ModuleFederationPlugin({
>   name: "orders",
>   filename: "remoteEntry.js",
>   exposes: { "./OrdersPage": "./src/OrdersPage" },
>   shared: { react: { singleton: true, requiredVersion: "^19.0.0" },
>             "react-dom": { singleton: true, requiredVersion: "^19.0.0" } },
> });
>
> // ✗ Shell still on React 18 → console warning, then hook errors:
> //   Unsatisfied version 18.3.1 from shell of shared singleton module react
> //   (required ^19.0.0)
>
> // Shell: load the remote lazily, with a fallback if its CDN is down
> const OrdersPage = lazy(() =>
>   import("orders/OrdersPage").catch(() => ({ default: OrdersUnavailable })));
>
> // Cross-app communication without a shared store
> window.dispatchEvent(new CustomEvent("cart:add", { detail: { sku: "TIRE-205-55R16", qty: 4 } }));
> window.addEventListener("cart:add", (e) => cart.add((e as CustomEvent).detail));
> ```
>
> The version warning is the main cost of micro-frontends: shared singletons have to be upgraded together across independently deployed apps. The `.catch` fallback means one team's outage doesn't white-screen the shell.
>
> **Common wrong answer:** "Micro-frontends make the app faster." They usually add JS and network requests. The benefit is team autonomy.
>
> **Follow-ups:** "How do micro-frontends communicate?" → Through URL state, custom events or a small event bus. Avoid shared global stores.
>
> **Learn it:** [[Project Architectures Monolith vs Microservices vs Serverless]]

### Q7 · hard · How do you enforce boundaries between modules? #level/senior

> [!success]- Answer
> **Short answer:** Make the rules machine-checked: Nx's `@nx/enforce-module-boundaries` with project tags, or `eslint-plugin-boundaries` or dependency-cruiser in non-Nx repos. Expose each module only through its public API (`index.ts` or the `exports` field), ban deep imports, and fail CI on violations.
>
> **Why:** Rules that live only in people's heads erode within months. Circular dependencies and features reaching into each other are what make big frontends impossible to refactor.
>
> ```jsonc
> // .eslintrc (Nx)
> "@nx/enforce-module-boundaries": ["error", {
>   "depConstraints": [
>     { "sourceTag": "type:app",     "onlyDependOnLibsWithTags": ["type:feature", "type:ui", "type:util"] },
>     { "sourceTag": "type:feature", "onlyDependOnLibsWithTags": ["type:ui", "type:data", "type:util"] },
>     { "sourceTag": "type:ui",      "onlyDependOnLibsWithTags": ["type:util"] },
>     { "sourceTag": "scope:courier","onlyDependOnLibsWithTags": ["scope:courier", "scope:shared"] }
>   ]}]
> ```
>
> Also: `no-restricted-imports` for banned paths (`@acme/ui/src/*`), detecting cycles (`import/no-cycle` or madge), CODEOWNERS on public APIs, and the package `exports` field, which Node and bundlers enforce.
>
> **Example: dependency-cruiser in a repo without Nx**
>
> ```js
> // .dependency-cruiser.cjs
> module.exports = { forbidden: [
>   { name: "no-circular", severity: "error", from: {}, to: { circular: true } },
>   { name: "shared-must-not-import-features", severity: "error",
>     from: { path: "^src/shared" }, to: { path: "^src/features" } },
>   { name: "feature-public-api-only", severity: "error",
>     from: { path: "^src/features/([^/]+)/" },
>     to:   { path: "^src/features/[^/]+/.+",
>             pathNot: ["^src/features/$1/", "^src/features/[^/]+/index\\.ts$"] } },
> ]};
>
> $ npx depcruise src --config .dependency-cruiser.cjs
>   error feature-public-api-only: src/features/checkout/ui/Summary.tsx
>         → src/features/cart/model/cart.store.ts
>   error no-circular: src/shared/lib/price.ts → src/shared/lib/currency.ts
>         → src/shared/lib/price.ts
>
> ✘ 2 dependency violations (2 errors, 0 warnings). 214 modules, 530 dependencies cruised.
> ```
>
> `$1` refers to the feature the import comes from, so a feature can use its own internals but only other features' `index.ts`. Add the command to CI and the rules are enforced on every PR.
>
> **Common wrong answer:** "Code review catches it." It doesn't, consistently, at scale.
>
> **Follow-ups:** "How do you fix an existing cycle?" → Extract the shared part into a lower module, or invert the dependency through an interface or callback.
>
> **Learn it:** [[Project Architectures Dependency Direction and Boundaries]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Architecture Basics]] · [[Front-end Interview - Architecture Intermediate]] · [[Front-end Interview - Architecture Expert]]

> [!lesson-nav] Front-end Interview · 51 of 63
> [[Front-end Interview - Architecture Intermediate|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Architecture Expert|Next → Architecture Expert]]
