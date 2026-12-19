---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[React State and Rendering]]", "[[React Components and Props]]", "[[React Actions and Forms]]", "[[React Effects]]"]
questions: 4
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [junior]
aliases: []
tags: [interview, front-end-interview, react]
---

# Front-end Interview - React Basics

> [!abstract] What this covers
> The first rung of React: what re-renders, keys, controlled inputs and effects. SnappBox, Azki, SnappShop and Hamrah Mechanic require React. Tapsell lists it as a skill but builds its SDKs with SolidJS. See [[src 2026-12-06 jobinja frontend postings]].

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q1 · easy · What causes a component to re-render?

> [!success]- Answer
> **Short answer:** Three triggers: its own state changes (`setState` with a new value), its parent re-renders, or a context it reads changes. Props changing isn't a separate trigger; props only change because the parent re-rendered.
>
> **Why:** Rendering means React calls your component function again to get new JSX, then compares it with the previous result and updates only the DOM that changed.
>
> ```tsx
> function Parent() {
>   const [count, setCount] = useState(0);
>   return (
>     <>
>       <button onClick={() => setCount(c => c + 1)}>+</button>
>       <Child />          {/* re-renders on every click, even with no props */}
>       <MemoChild />      {/* React.memo: skipped, its props didn't change */}
>     </>
>   );
> }
> const MemoChild = React.memo(function MemoChild() { return <p>static</p>; });
> ```
>
> Details:
> - Setting state to the same value (by `Object.is`) bails out.
> - A re-render is not a DOM update. Re-rendering is usually cheap; it only matters when the component is expensive or there are many of them.
> - Mutating state in place (`items.push(x); setItems(items)`) doesn't re-render, because the reference is the same.
> - React Compiler can skip re-renders automatically by memoizing components and values.
>
> **Example:**
>
> ```tsx
> // Product page: the "Add to cart" click re-renders more than you think
> function ProductPage({ product }: { product: Product }) {
>   const [qty, setQty] = useState(1);
>   return (
>     <>
>       <Gallery images={product.images} />            {/* 30 <img>, no props changed */}
>       <QuantityPicker value={qty} onChange={setQty} />
>       <Reviews productId={product.id} />             {/* 200 reviews, no props changed */}
>     </>
>   );
> }
> // Click "+" on the quantity picker. React DevTools Profiler shows:
> //   ProductPage ✔  QuantityPicker ✔  Gallery ✔  Reviews ✔   (all 4 rendered)
>
> const Reviews = memo(function Reviews({ productId }: { productId: string }) { /* … */ });
> const Gallery = memo(function Gallery({ images }: { images: string[] }) { /* … */ });
> // Click "+" again: ProductPage ✔  QuantityPicker ✔  Gallery ✖  Reviews ✖
> ```
>
> Only the component that owns `qty` and its children re-render. `memo` works here because `product.images` and `product.id` keep the same reference between renders. An even simpler fix: move `qty` into `QuantityPicker` so `ProductPage` never re-renders at all.
>
> **Common wrong answer:** "A component re-renders only when its props change." Without `memo`, it re-renders whenever its parent does.
>
> **Follow-ups:** "How do you see why something re-rendered?" → React DevTools Profiler with "Record why each component rendered".
>
> **Learn it:** [[React State and Rendering]]

### Q2 · easy · Why do lists need `key`, and why is the index a bad key?

> [!success]- Answer
> **Short answer:** Keys let React match items between renders, so it knows which item moved, was added or was removed, and keeps each item's state and DOM with the right item. Index keys break when the list is reordered, filtered or has items inserted: state, input values and focus stay at the position, not with the item. Use a stable ID from the data.
>
> **Why:**
>
> ```tsx
> // Bug: type in the first row's input, then add an item at the top.
> // Your text now appears in the new first row.
> {todos.map((t, i) => <TodoRow key={i} todo={t} />)}
>
> // Correct: identity follows the data
> {todos.map(t => <TodoRow key={t.id} todo={t} />)}
> ```
>
> Rules:
> - Keys must be unique among siblings, not globally.
> - Don't generate keys during render (`key={Math.random()}` or `crypto.randomUUID()`): every render creates new components and wipes their state.
> - Index is acceptable only for static lists that never reorder and have no state.
> - Keys also work outside lists: changing `key` on a component forces React to unmount it and mount a fresh one. That's the clean way to reset a form when the selected user changes: `<Profile key={userId} />`.
>
> **Example:**
>
> ```tsx
> // Cart page: each row has a quantity <input> the user can edit
> function CartRow({ item, onRemove }: { item: CartItem; onRemove: () => void }) {
>   const [qty, setQty] = useState(item.qty);        // local state per row
>   return (
>     <li>
>       {item.title}
>       <input type="number" value={qty} onChange={e => setQty(+e.target.value)} />
>       <button onClick={onRemove}>Remove</button>
>     </li>
>   );
> }
>
> // ❌ Bug: key={index}
> {cart.map((item, i) => <CartRow key={i} item={item} onRemove={() => remove(item.id)} />)}
> // Cart: [Shoes qty 1, Hat qty 1]. Change Hat's qty to 5, then remove Shoes.
> // Screen: [Hat qty 1]  ← the qty 5 belonged to row index 1, which no longer exists
>
> // ✅ Fix: key={item.id}
> {cart.map(item => <CartRow key={item.id} item={item} onRemove={() => remove(item.id)} />)}
> // Same steps → Screen: [Hat qty 5]
> ```
>
> With index keys React thinks you deleted the *last* row and changed the first row's props, so the Shoes row's state (qty 1) is reused for Hat.
>
> **Common wrong answer:** "Keys are for performance only." They're mainly for correctness of state.
>
> **Follow-ups:** "No ID in the data?" → create one when the item is created (on the client or in the API), not during render.
>
> **Learn it:** [[React Components and Props]] · [[React State and Rendering]]

### Q3 · easy · Controlled vs uncontrolled inputs?

> [!success]- Answer
> **Short answer:** In a controlled input, React state holds the value: `value={x}` plus `onChange` that updates `x`. In an uncontrolled input, the DOM holds the value; you set `defaultValue` and read it through a ref or `FormData` on submit. Controlled is good for instant validation, formatting and dependent fields. Uncontrolled is simpler and cheaper for plain forms, especially with React 19 form Actions.
>
> **Why:**
>
> ```tsx
> // Controlled: every keystroke re-renders, but you can transform input live
> function Phone() {
>   const [v, setV] = useState("");
>   return <input value={v} onChange={e => setV(e.target.value.replace(/\D/g, ""))} />;
> }
>
> // Uncontrolled + Action: read values on submit
> function Signup() {
>   async function action(formData: FormData) {
>     await createUser(formData.get("email") as string);
>   }
>   return (
>     <form action={action}>
>       <input name="email" type="email" defaultValue="" required />
>       <button>Sign up</button>
>     </form>
>   );
> }
> ```
>
> Pitfalls:
> - Switching between controlled and uncontrolled (`value={undefined}` then a string) triggers a warning. Initialize with `""`, not `undefined`.
> - `value` without `onChange` makes a read-only input.
> - Big forms where every field is controlled can feel slow. Form libraries (TanStack Form, React Hook Form) subscribe per field to avoid re-rendering the whole form.
>
> **Common wrong answer:** "Uncontrolled inputs are bad practice." They're the platform default and often the simplest choice.
>
> **Follow-ups:** "File inputs?" → always uncontrolled, because their value can't be set from JS.
>
> **Learn it:** [[React Actions and Forms]]

### Q4 · easy · How do `useEffect` dependencies and cleanup work?

> [!success]- Answer
> **Short answer:** The effect runs after React commits to the DOM. It runs again when any value in the dependency array changed (compared with `Object.is`). Before each re-run and on unmount, React calls the cleanup function the previous run returned. With `[]` it runs once after mount; with no array it runs after every render. In development, Strict Mode mounts, unmounts and mounts again to expose missing cleanup.
>
> **Why:**
>
> ```tsx
> function ChatRoom({ roomId }: { roomId: string }) {
>   useEffect(() => {
>     const conn = connect(roomId);      // setup
>     return () => conn.disconnect();    // cleanup: runs before the next roomId, and on unmount
>   }, [roomId]);                        // every reactive value the effect reads
>   return <Messages roomId={roomId} />;
> }
> ```
>
> Sequence when `roomId` changes from "a" to "b": render with "b" → commit → cleanup for "a" → setup for "b".
>
> Rules:
> - List every prop, state or function from the component that the effect uses. The `react-hooks/exhaustive-deps` lint rule enforces this; silencing it causes stale-value bugs.
> - Objects and functions created during render are new every render. As dependencies, they make the effect run every time. Move them inside the effect, or memoize them.
> - Effects are for syncing with external systems (sockets, timers, browser APIs, non-React widgets). Computing data from props or responding to clicks doesn't need an effect.
> - For data fetching, guard against races: use an `ignore` flag or `AbortController` in the cleanup. Better, use a query library.
>
> **Example:**
>
> ```tsx
> // Order tracking page: one live connection per open order
> function OrderTracker({ orderId }: { orderId: string }) {
>   const [status, setStatus] = useState("connecting…");
>   useEffect(() => {
>     console.log("open", orderId);
>     const es = new EventSource(`/api/orders/${orderId}/events`);
>     es.onmessage = e => setStatus(JSON.parse(e.data).status);
>     return () => { console.log("close", orderId); es.close(); };
>   }, [orderId]);
>   return <p>Order {orderId}: {status}</p>;
> }
> // Console when the user opens order 41, then switches to order 42, then leaves:
> //   open 41
> //   close 41     ← cleanup of the previous run
> //   open 42
> //   close 42     ← unmount
> // Without the cleanup: 41's stream keeps running and can overwrite 42's status.
> ```
>
> The cleanup always runs with the *old* `orderId`, so each run closes exactly what it opened.
>
> **Common wrong answer:** "`[]` means componentDidMount, so I can leave dependencies out." Leaving out a value you read gives you its stale first-render value.
>
> **Follow-ups:** "`useLayoutEffect`?" → runs synchronously after DOM changes, before paint; use it only to measure layout and avoid flicker.
>
> **Learn it:** [[React Effects]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - React Intermediate]] · [[Front-end Interview - React Senior]] · [[Front-end Interview - React Expert]]

> [!lesson-nav] Front-end Interview · 13 of 63
> [[Front-end Interview - HTML and CSS Expert|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - React Intermediate|Next → React Intermediate]]
