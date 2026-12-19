---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[JavaScript Collections and Immutability]]", "[[Programming Fundamentals Recursion and Dynamic Programming]]"]
questions: 2
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [junior]
aliases: []
tags: [interview, front-end-interview, live-coding]
---

# Front-end Interview - Live Coding Basics

> [!abstract] What this covers
> Warm-up coding tasks: plain data transformations you should write in a few minutes without a library. Any of the five postings (SnappBox, Azki, SnappShop, Tapsell, Hamrah Mechanic) may open a live-coding round with one of these. See [[src 2026-12-06 jobinja frontend postings]].

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Set a timer (about 10 minutes for these), write the solution yourself, then compare. Say your thinking out loud as you would in the interview.

### Q1 · easy · Write `groupBy(array, keyFn)` without using `Object.groupBy`.

> [!success]- Answer
> **Short answer:** Loop once and push each item into a bucket chosen by `keyFn(item)`. Return a plain object for string keys, or a `Map` when keys can be objects or you need insertion order and no prototype keys. Then mention that the language now has `Object.groupBy` and `Map.groupBy`.
>
> **Why:**
>
> ```ts
> function groupBy<T, K extends PropertyKey>(items: T[], keyFn: (item: T) => K): Record<K, T[]> {
>   const out = {} as Record<K, T[]>;
>   for (const item of items) {
>     const k = keyFn(item);
>     (out[k] ??= []).push(item);       // create the bucket on first use
>   }
>   return out;
> }
>
> // Map version: any key type, no prototype pitfalls (e.g., a key named "__proto__")
> function groupByMap<T, K>(items: T[], keyFn: (item: T) => K): Map<K, T[]> {
>   const out = new Map<K, T[]>();
>   for (const item of items) {
>     const k = keyFn(item);
>     const bucket = out.get(k);
>     bucket ? bucket.push(item) : out.set(k, [item]);
>   }
>   return out;
> }
>
> groupBy(orders, o => o.status); // { pending: [...], delivered: [...] }
> ```
>
> Points that impress the interviewer:
> - It's O(n) time, one pass. Calling `filter` once per distinct key is O(n·k).
> - With `reduce`, use the accumulator as is; don't spread a new object each step (`{...acc}`), which turns it into O(n²).
> - Use `Object.create(null)` or a `Map` when keys come from user data.
> - TypeScript: constrain `K extends PropertyKey` so it can be an object key.
>
> **Example:** status columns on a dashboard
>
> ```ts
> // Courier dashboard: one column per order status, with a count in each header
> const orders = [
>   { id: "A12", status: "pending", total: 120_000 },
>   { id: "B07", status: "delivered", total: 80_000 },
>   { id: "C33", status: "pending", total: 45_000 },
> ];
> const columns = groupBy(orders, o => o.status);
> // { pending: [A12, C33], delivered: [B07] }
> Object.entries(columns).map(([status, list]) => `${status} (${list.length})`);
> // ["pending (2)", "delivered (1)"]
> ```
>
> The slow version people write under pressure is `statuses.map(s => orders.filter(o => o.status === s))`. That's O(n·k) and runs again on every render. Group once, inside `useMemo(() => groupBy(orders, …), [orders])`.
>
> **Follow-ups:** "Count instead of group?" → same loop, `out[k] = (out[k] ?? 0) + 1`.
>
> **Learn it:** [[JavaScript Collections and Immutability]]

### Q2 · easy · Flatten a nested array to any depth.

> [!success]- Answer
> **Short answer:** Recursively: for each element, if it's an array, flatten it and add its items; otherwise add the element. For very deep nesting, use an explicit stack to avoid recursion limits. The built-in is `arr.flat(Infinity)`.
>
> **Why:**
>
> ```ts
> type Nested<T> = T | Nested<T>[];
>
> // Recursive
> function flatten<T>(arr: Nested<T>[]): T[] {
>   const out: T[] = [];
>   for (const x of arr) {
>     if (Array.isArray(x)) out.push(...flatten(x));
>     else out.push(x);
>   }
>   return out;
> }
>
> // Iterative with a stack: no recursion depth limit, keeps order
> function flattenIter<T>(arr: Nested<T>[]): T[] {
>   const stack: Nested<T>[] = [...arr].reverse();
>   const out: T[] = [];
>   while (stack.length) {
>     const x = stack.pop()!;
>     if (Array.isArray(x)) for (let i = x.length - 1; i >= 0; i--) stack.push(x[i]);
>     else out.push(x);
>   }
>   return out;
> }
>
> flatten([1, [2, [3, [4]]], 5]); // [1, 2, 3, 4, 5]
> [1, [2, [3]]].flat(Infinity);    // [1, 2, 3]
> ```
>
> Details:
> - `out.push(...bigArray)` can hit the argument limit for huge arrays; a loop of pushes is safer.
> - Add a `depth` parameter to match `flat(depth)`: recurse only while `depth > 0`.
> - `flat` skips holes in sparse arrays (`[1, , 3].flat()` → `[1, 3]`).
>
> **Example:** category filter tree → query string
>
> ```ts
> // The filter sidebar sends back the selected categories as a tree
> const selected = ["engine", ["oil", ["5w30", "10w40"]], ["brakes", ["pads"]]];
> const ids = flatten(selected);
> // ["engine", "oil", "5w30", "10w40", "brakes", "pads"]
> fetch(`/api/products?cat=${ids.join(",")}`);
> // GET /api/products?cat=engine,oil,5w30,10w40,brakes,pads
> ```
>
> Depth-first order is kept, so the query string matches the order of the tree. Use the iterative version if a CMS can produce trees thousands of levels deep.
>
> **Follow-ups:** "Flatten a nested object into dot paths (`{a:{b:1}}` → `{'a.b':1}`)?" → same recursion, carrying a key prefix; it's common for form errors and i18n keys.
>
> **Learn it:** [[Programming Fundamentals Recursion and Dynamic Programming]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Live Coding Intermediate]] · [[Front-end Interview - Live Coding Senior]] · [[Front-end Interview - Live Coding Expert]]

> [!lesson-nav] Front-end Interview · 53 of 63
> [[Front-end Interview - Architecture Expert|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Live Coding Intermediate|Next → Live Coding Intermediate]]
