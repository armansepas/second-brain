---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[React Overview]]", "[[React Actions and Forms]]", "[[React Compiler]]", "[[React Components and Props]]", "[[TypeScript Generics]]"]
questions: 4
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [senior]
aliases: []
tags: [interview, front-end-interview, react]
---

# Front-end Interview - React Expert

> [!abstract] What this covers
> The top rung: Server Components, hydration, designing a typed component API, and what React 19 changed. Azki, SnappShop and Hamrah Mechanic use Next.js, so RSC and hydration questions are likely there. SnappBox's design-system work makes the API-design question relevant. See [[src 2026-12-06 jobinja frontend postings]].

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q15 · expert · How are Server Components different from SSR? #level/senior

> [!success]- Answer
> **Short answer:** SSR takes components that will also run in the browser, renders them to HTML on the server, then ships their JS and hydrates them. React Server Components run only on the server (at build or request time). Their code never ships to the browser, they can be `async` and read data directly, and their output is a serialized React tree (the RSC payload), not just HTML. Client components (`'use client'`) are still SSR'd and hydrated. The two work together.
>
> **Why:**
>
> ```tsx
> // app/orders/page.tsx: Server Component (default in the App Router)
> import { db } from "@/server/db";           // never bundled for the client
> import { OrderFilters } from "./OrderFilters";
>
> export default async function OrdersPage() {
>   const orders = await db.order.findMany({ take: 20 });
>   return (
>     <>
>       <OrderFilters initial="all" />          {/* client island */}
>       <ul>{orders.map(o => <li key={o.id}>{o.code}</li>)}</ul>
>     </>
>   );
> }
>
> // OrderFilters.tsx
> "use client";
> export function OrderFilters({ initial }: { initial: string }) { /* useState, onClick… */ }
> ```
>
> The boundary rules:
> - Props from a server to a client component must be serializable: plain data, Dates, Promises and Server Functions are allowed; class instances and ordinary functions are not.
> - Client components can't import server components, but they can receive them as `children`/props. That's how you put server content inside a client layout.
> - Mutations go through Server Functions (`'use server'`). Treat each one as a public HTTP endpoint: check auth and validate input inside it.
>
> Benefits: less client JS (heavy formatting or markdown libraries stay on the server), data fetching close to the data with no client waterfalls, and secrets kept on the server. Costs: a new mental model, caching complexity, and you need a framework (Next.js) to use them.
>
> **Common wrong answer:** "RSC is just SSR renamed." SSR is about the first HTML; RSC is about which components ever reach the client at all, and it also applies to client-side navigations.
>
> **Follow-ups:** "Can a Server Component use `useState`?" → no; no state, effects or browser APIs.
>
> **Learn it:** [[React Overview]] · [[React Actions and Forms]]

### Q16 · expert · What causes hydration mismatches, and how do you fix them? #level/senior

> [!success]- Answer
> **Short answer:** Hydration attaches React to server-rendered HTML, assuming the first client render produces the same output. Mismatches happen when it doesn't: `Date.now()`, `Math.random()`, `typeof window` branches during render, locale and time-zone formatting, `localStorage` reads, browser extensions injecting markup, or invalid HTML nesting (`<div>` inside `<p>`, `<a>` inside `<a>`) that the parser "fixes". Fix by rendering the same output on both sides, and moving client-only values into an effect or a client-only component.
>
> **Why:**
>
> ```tsx
> // ❌ Server (UTC) and browser (Asia/Tehran) render different text
> <span>{new Date(order.createdAt).toLocaleString()}</span>
>
> // ✅ Fixed format + time zone on both sides
> <span>{new Intl.DateTimeFormat("fa-IR", { timeZone: "Asia/Tehran" }).format(new Date(order.createdAt))}</span>
>
> // ✅ Client-only value: render a stable placeholder first, then update
> function CartBadge() {
>   const [count, setCount] = useState<number | null>(null);
>   useEffect(() => setCount(readCartFromStorage()), []);
>   return <span>{count ?? "–"}</span>;
> }
> ```
>
> Other tools:
> - `useSyncExternalStore` with `getServerSnapshot` for browser values (online status, media queries).
> - `next/dynamic(() => import(...), { ssr: false })` for widgets that can't render on the server (maps, some charts).
> - `useId` for IDs that must match between server and client (never `Math.random()` IDs).
> - `suppressHydrationWarning` on a single element whose text legitimately differs (a timestamp). It only works one level deep; it's an escape hatch.
>
> React 19 shows a diff of the mismatch in development, which makes these much easier to find. In production, React recovers by re-rendering on the client, which costs performance and can cause layout shift.
>
> **Common wrong answer:** "Wrap everything in `useEffect`." That removes the SSR benefit for that content and causes layout shift.
>
> **Follow-ups:** "Theme flash with dark mode?" → set the class with a tiny inline script before hydration, and add `suppressHydrationWarning` on `<html>`.
>
> **Learn it:** [[React Overview]]

### Q17 · expert · Design the API of a generic, typed DataTable component. #level/senior

> [!success]- Answer
> **Short answer:** Make it generic over the row type: `DataTable<T>` with `data: T[]`, `columns: ColumnDef<T>[]` (header, accessor, optional `cell` renderer, sort comparator) and `getRowId`. Support controlled and uncontrolled modes for sorting, pagination and selection. Virtualize long lists. Keep real `<table>` semantics for a11y. For unusual layouts, expose the logic as a headless hook (like TanStack Table).
>
> **Why:**
>
> ```tsx
> type ColumnDef<T> = {
>   id: string;
>   header: ReactNode;
>   accessor: (row: T) => unknown;              // or keyof T for simple cases
>   cell?: (row: T) => ReactNode;               // custom render
>   sortFn?: (a: T, b: T) => number;
>   align?: "start" | "end";                    // logical: works in RTL
> };
>
> type SortState = { columnId: string; dir: "asc" | "desc" } | null;
>
> type DataTableProps<T> = {
>   data: T[];
>   columns: ColumnDef<T>[];
>   getRowId: (row: T) => string;
>   sort?: SortState;                           // controlled…
>   defaultSort?: SortState;                    // …or uncontrolled
>   onSortChange?: (s: SortState) => void;
>   emptyState?: ReactNode;
>   loading?: boolean;
> };
>
> export function DataTable<T>(props: DataTableProps<T>) { /* ... */ }
>
> // Usage: T is inferred from data, so accessor/cell are fully typed
> <DataTable data={orders} getRowId={o => o.id} columns={[
>   { id: "code", header: "Code", accessor: o => o.code },
>   { id: "total", header: "Total", accessor: o => o.total, align: "end",
>     cell: o => formatRial(o.total) },
> ]} />
> ```
>
> Decisions to talk through:
> - **Server vs client sorting/paging:** for big data, the table only emits state changes (`onSortChange`, `onPageChange`) and the query library refetches. Put the state in the URL so it can be shared.
> - **Performance:** `getRowId` gives stable keys. Memoize rows, virtualize above a few hundred rows, and keep `columns` stable (define them outside the component or memoize them).
> - **a11y:** `<table>`, `<th scope="col">`, `aria-sort` on sorted headers, buttons inside headers for sorting, keyboard focus for selection, `aria-busy` while loading.
> - **Extensibility:** slots for the toolbar and empty state. Avoid a prop for every feature.
>
> **Common wrong answer:** Building it with `any` row types or `div` grids with no semantics.
>
> **Follow-ups:** "Why not just use MUI DataGrid?" → often the right call; discuss license, bundle size and customization needs.
>
> **Learn it:** [[React Components and Props]] · [[TypeScript Generics]]

### Q18 · expert · What changed in React 19 that you use? #level/senior

> [!success]- Answer
> **Short answer:** Actions (async functions passed to `<form action>` or run in transitions) with `useActionState` for pending, error and result state, `useFormStatus`, and `useOptimistic` for instant UI. `use()` to read promises and context, even conditionally. `ref` as a regular prop (no `forwardRef`). `<Context>` as a provider. Native `<title>`/`<meta>` tags hoisted to `<head>`. Ref cleanup functions. Better hydration error diffs. React Compiler 1.0 shipped separately and memoizes automatically.
>
> **Why:**
>
> ```tsx
> function RenameForm({ name }: { name: string }) {
>   const [optimisticName, setOptimisticName] = useOptimistic(name);
>   const [error, submit, isPending] = useActionState(
>     async (_prev: string | null, formData: FormData) => {
>       const next = String(formData.get("name"));
>       setOptimisticName(next);                       // UI updates instantly
>       const res = await rename(next);                // server call
>       return res.ok ? null : res.error;              // returned value = new state
>     },
>     null
>   );
>   return (
>     <form action={submit}>
>       <title>{`Profile · ${optimisticName}`}</title>  {/* hoisted to <head> */}
>       <input name="name" defaultValue={name} />
>       <button disabled={isPending}>Save</button>
>       {error && <p role="alert">{error}</p>}
>     </form>
>   );
> }
> ```
>
> What this replaces: hand-written `isLoading`/`error` state for each form, `forwardRef` wrappers, react-helmet for simple metadata, and a lot of manual `useMemo`/`useCallback` if you adopt the Compiler.
>
> The 19.x minor releases added more (for example, `useEffectEvent` and `<Activity>` became stable in 19.2). Name the version the team runs and what you actually used rather than listing features.
>
> **Common wrong answer:** Listing features without a use case. Interviewers want "we replaced X with Y and got Z".
>
> **Follow-ups:** "Migration pain points?" → removed legacy APIs (string refs, `propTypes` checks, legacy context), stricter types in `@types/react` 19, and libraries that hadn't updated yet.
>
> **Learn it:** [[React Actions and Forms]] · [[React Compiler]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - React Basics]] · [[Front-end Interview - React Intermediate]] · [[Front-end Interview - React Senior]]

> [!lesson-nav] Front-end Interview · 16 of 63
> [[Front-end Interview - React Senior|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - State and Data Fetching Basics|Next → State and Data Fetching Basics]]
