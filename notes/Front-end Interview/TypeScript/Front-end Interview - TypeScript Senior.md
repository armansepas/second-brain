---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[TypeScript Mapped and Conditional Types]]", "[[TypeScript satisfies and as const]]", "[[TypeScript Unions and Narrowing]]"]
questions: 4
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [senior]
aliases: []
tags: [interview, front-end-interview, typescript]
---

# Front-end Interview - TypeScript Senior

> [!abstract] What this covers
> Type-level programming you'd use when building shared libraries: conditional types with `infer`, mapped types with key remapping, `satisfies`, and exhaustive checks. Azki asks for "advanced proficiency" and Tapsell builds SDKs in TS ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q8 · hard · Explain conditional types and `infer`. #level/senior

> [!success]- Answer
> **Short answer:** `T extends U ? X : Y` picks a type based on whether `T` is assignable to `U`. `infer` declares a type variable inside the `extends` clause and captures part of the matched type. When `T` is a bare type parameter, the conditional *distributes* over each member of a union.
>
> **Why:** This is how built-ins like `ReturnType`, `Awaited` and `NonNullable` are written.
>
> ```ts
> type ElementOf<T> = T extends readonly (infer U)[] ? U : never
> type A = ElementOf<string[]>                  // string
>
> type MyReturnType<F> = F extends (...args: any[]) => infer R ? R : never
> type B = MyReturnType<() => Promise<number>>  // Promise<number>
>
> // distribution over unions
> type ToArray<T> = T extends unknown ? T[] : never
> type C = ToArray<string | number>             // string[] | number[]
>
> // turn distribution off by wrapping both sides in a tuple
> type ToArrayNoDist<T> = [T] extends [unknown] ? T[] : never
> type D = ToArrayNoDist<string | number>       // (string | number)[]
>
> // infer from template literal types
> type RouteParam<S> = S extends `${string}:${infer P}` ? P : never
> type E = RouteParam<'/jobs/:id'>              // 'id'
> ```
>
> Watch out: `never` distributes to `never` (an empty union), so `ToArray<never>` is `never`, not `never[]`. Deeply recursive conditional types slow the checker and have depth limits.
>
> **Example:**
>
> ```ts
> // Derive the data type from the API function instead of writing it twice
> type ApiResult<F> = F extends (...a: any[]) => Promise<infer R> ? R : never;
>
> async function fetchUser(id: string) {
>   const res = await fetch(`/api/users/${id}`);
>   return (await res.json()) as { id: string; name: string; roles: string[] };
> }
> type User = ApiResult<typeof fetchUser>;   // { id: string; name: string; roles: string[] }
>
> function UserBadge({ user }: { user: User }) { /* … */ }
> ```
>
> Change `fetchUser` and every component typed with `User` updates. The built-in `Awaited<ReturnType<typeof fetchUser>>` does the same.
>
> **Common wrong answer:** Thinking `extends` here means class inheritance. It means "is assignable to".
>
> **Follow-ups:** "Write `Awaited`-lite." → `type Un<T> = T extends Promise<infer U> ? Un<U> : T`. · "Why does `IsString<string | number>` give `boolean`?" → Distribution: `true | false`.
>
> **Learn it:** [[TypeScript Mapped and Conditional Types]]

### Q9 · hard · What are mapped types with key remapping? #level/senior

> [!success]- Answer
> **Short answer:** A mapped type iterates over keys (`[K in keyof T]`) to build a new object type. The `as` clause renames each key, for example into getter names with a template literal type. Remapping a key to `never` filters it out.
>
> **Why:** It lets you derive whole APIs from one model.
>
> ```ts
> type Getters<T> = {
>   [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K]
> }
> type Job = { title: string; remote: boolean }
> type JobGetters = Getters<Job>
> // { getTitle: () => string; getRemote: () => boolean }
>
> // filter: keep only function-valued keys
> type Methods<T> = {
>   [K in keyof T as T[K] extends (...a: any[]) => any ? K : never]: T[K]
> }
>
> // modifiers: remove readonly and optional
> type Mutable<T>   = { -readonly [K in keyof T]: T[K] }
> type Concrete<T>  = { [K in keyof T]-?: T[K] }
> ```
>
> `string & K` is needed because `keyof T` can include `number` and `symbol`, and `Capitalize` only accepts strings. Mapped types over `keyof T` are *homomorphic*: they keep the original `readonly` and `?` modifiers unless you change them.
>
> **Example:**
>
> ```tsx
> type PlayerEvents = { play: { at: number }; pause: { at: number }; ended: void };
>
> type PlayerProps = {
>   [K in keyof PlayerEvents as `on${Capitalize<K>}`]?: (e: PlayerEvents[K]) => void;
> };
> // { onPlay?: (e: { at: number }) => void; onPause?: …; onEnded?: (e: void) => void }
>
> function VideoPlayer(props: PlayerProps) { /* call props.onPlay?.({ at: video.currentTime }) */ }
>
> <VideoPlayer onPlay={(e) => analytics.track('play', e.at)} />;  // ✓ e is typed
> <VideoPlayer onPlya={() => {}} />;                               // ✗ typo is an error
> ```
>
> One event map drives the props. Add `seek` to `PlayerEvents` and `onSeek` appears with the right type.
>
> **Follow-ups:** "Build typed event handlers `onClick`, `onChange` from an event map." → a mapped type over `keyof E` that remaps each key `K` to the template literal type on + `Capitalize<K & string>`, with value `(e: E[K]) => void`.
>
> **Learn it:** [[TypeScript Mapped and Conditional Types]] · [[TypeScript Utility Types]]

### Q10 · hard · What does `satisfies` give you over a type annotation? #level/senior

> [!success]- Answer
> **Short answer:** `satisfies` checks that a value matches a type but keeps the value's own, narrower inferred type. An annotation widens the value to the annotated type. So a route map can be checked against `Record<string, Route>` and still keep its exact literal keys.
>
> **Why:**
>
> ```ts
> type Route = { path: string; auth?: boolean }
>
> const annotated: Record<string, Route> = {
>   home: { path: '/' },
>   jobs: { path: '/jobs', auth: true },
> }
> annotated.hme        // no error: any string key is allowed
>
> const routes = {
>   home: { path: '/' },
>   jobs: { path: '/jobs', auth: true },
> } satisfies Record<string, Route>
> routes.hme           // error: property 'hme' does not exist
> type RouteName = keyof typeof routes  // 'home' | 'jobs'
>
> // with as const you also keep the literal values
> const colors = { primary: '#0f6b8f' } as const satisfies Record<string, `#${string}`>
> ```
>
> Use `satisfies` for config objects, theme tokens, route tables and lookup maps, wherever you want both validation and precise inference.
>
> **Common wrong answer:** "It's the same as `as`." No: `as` *asserts* and can lie; `satisfies` *checks* and errors when the value doesn't match.
>
> **Learn it:** [[TypeScript satisfies and as const]]

### Q11 · hard · How do you make a `switch` exhaustive? #level/senior

> [!success]- Answer
> **Short answer:** In the `default` branch, assign the value to a `never`-typed variable (or pass it to `assertNever(x: never)`). When someone adds a new member to the union, every switch that forgot it fails to compile.
>
> **Why:**
>
> ```ts
> type OrderStatus = 'pending' | 'picked' | 'delivered'
>
> function assertNever(x: never): never {
>   throw new Error(`Unhandled value: ${String(x)}`)
> }
>
> function label(s: OrderStatus) {
>   switch (s) {
>     case 'pending':   return 'Waiting for courier'
>     case 'picked':    return 'On the way'
>     case 'delivered': return 'Delivered'
>     default:          return assertNever(s) // s is never here
>   }
> }
> // add 'cancelled' to OrderStatus → compile error at assertNever(s)
> ```
>
> The runtime `throw` also protects you when bad data arrives from an API that TS couldn't check. Alternatives: a `Record<OrderStatus, string>` lookup (missing keys are an error), or `satisfies never`. ESLint's `switch-exhaustiveness-check` rule catches it too.
>
> **Common wrong answer:** Relying on a `default` that returns a fallback string. It compiles forever and hides the missing case.
>
> **Learn it:** [[TypeScript Unions and Narrowing]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - TypeScript Basics]] · [[Front-end Interview - TypeScript Intermediate]] · [[Front-end Interview - TypeScript Expert]]

> [!lesson-nav] Front-end Interview · 7 of 63
> [[Front-end Interview - TypeScript Intermediate|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - TypeScript Expert|Next → TypeScript Expert]]
