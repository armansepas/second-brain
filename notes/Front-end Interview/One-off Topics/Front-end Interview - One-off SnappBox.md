---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: []
questions: 5
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [SnappBox flashcards]
tags: [interview, front-end-interview, flashcards, snappbox]
---

# Front-end Interview - One-off SnappBox

> [!abstract] What this covers
> The topics only SnappBox asks for: Angular, migrating between frameworks, and AI (AI coding tools, LLM features, agents and MCP). See [[src 2026-12-06 jobinja frontend postings#SnappBox]].

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] Flashcard mode
> Read the card, answer out loud, then click **Flip**.

> [!question] Card 1 · Angular · medium #level/mid
> **Explain Angular's core ideas to an interviewer.**
>
>> [!success]- Flip
>> - **Components** (standalone by default in recent versions) with templates, directives (`@if`, `@for` control flow; `ngClass`) and pipes.
>> - **Dependency injection:** services are `@Injectable` and provided at root or component level. `inject()` is the modern alternative to constructor injection.
>> - **RxJS** observables for async streams (HTTP, forms, router events), and `async` pipe to subscribe and unsubscribe in templates.
>> - **Change detection:** historically zone.js patches async APIs and checks the tree. `OnPush` limits checks to input changes and events. **Signals** (`signal`, `computed`, `effect`) bring fine-grained reactivity, and newer versions support zoneless apps.
>> - Router, reactive forms, `HttpClient` with interceptors (good for auth tokens).
>>
>> **React comparison:** DI vs context/props, RxJS vs hooks + query libraries, template syntax vs JSX.
>>
>> **Example:** a modern Angular component
>>
>> ```ts
>> @Component({
>>   selector: "app-order-list",
>>   changeDetection: ChangeDetectionStrategy.OnPush,
>>   template: `
>>     @for (o of orders(); track o.id) { <p>{{ o.id }} · {{ o.status }}</p> }
>>     @empty { <p>No orders yet</p> }
>>     <p>Pending: {{ pending() }}</p>`,
>> })
>> export class OrderListComponent {
>>   private api = inject(OrdersApi);                              // DI, not props
>>   orders = toSignal(this.api.list$(), { initialValue: [] });    // RxJS → signal
>>   pending = computed(() => this.orders().filter((o) => o.status === "pending").length);
>> }
>> ```
>>
>> The service is injected instead of passed down, the HTTP observable becomes a signal, and `computed` acts like a memo with no dependency array. The component is standalone, which is the default in recent versions.

> [!question] Card 2 · Angular → React · expert #level/senior
> **How do you migrate a large Angular app to React (SnappBox names this explicitly)?**
>
>> [!success]- Flip
>> **Strangler fig pattern:** never a big-bang rewrite.
>> 1. **Shell:** both frameworks run side by side, either through route-level splitting (a shell that mounts Angular or React per route) or through micro-frontends with module federation.
>> 2. **Interop:** wrap React components as custom elements (web components) to use them inside Angular templates, or mount React into a host element from an Angular component (`createRoot(el).render(...)` in `ngAfterViewInit`, `unmount` in `ngOnDestroy`).
>> 3. **Share:** design tokens and CSS, the auth/session, the API client and types (generated from OpenAPI), and an event bus or shared store for cross-framework state.
>> 4. **Order:** new features go in React. Migrate leaf screens first, then shared layouts. Each move goes behind a feature flag.
>> 5. **Measure:** Web Vitals, error rates and bundle size per route, before and after each move.
>> 6. **Finish:** delete Angular code as you go, and track the % of routes migrated.
>>
>> **Risks to name:** two runtimes shipped together (bundle size), duplicated components drifting apart, and a team skills gap. Plan training and pairing.
>>
>> **Example:** React inside an Angular screen
>>
>> ```ts
>> // Angular wrapper that hosts a migrated React widget
>> @Component({ selector: "app-react-cart", template: `<div #host></div>` })
>> export class ReactCartComponent implements AfterViewInit, OnChanges, OnDestroy {
>>   @ViewChild("host") host!: ElementRef<HTMLDivElement>;
>>   @Input() userId!: string;
>>   private root?: Root;
>>   ngAfterViewInit() { this.root = createRoot(this.host.nativeElement); this.render(); }
>>   ngOnChanges() { this.render(); }               // Angular input → React prop
>>   ngOnDestroy() { this.root?.unmount(); }        // no leaked React tree
>>   private render() { this.root?.render(createElement(Cart, { userId: this.userId })); }
>> }
>> // Any Angular template: <app-react-cart [userId]="user.id" />
>> ```
>>
>> The rest of the Angular app doesn't know the cart is React. Move screens one at a time like this, and delete the wrapper once the parent screen is migrated too.

> [!question] Card 3 · AI-assisted dev · medium #level/mid
> **How do you validate AI-generated code before merging it?**
>
>> [!success]- Flip
>> Review it the way you'd review a new junior's PR:
>> - **Correctness:** read the diff line by line. Check for invented APIs, wrong library versions and missing edge cases (empty, null, error, race).
>> - **Security:** injection, unsafe HTML, secrets in code, licenses of pasted code.
>> - **Tests:** ask for tests, then check that they really test the behavior and don't just mirror the implementation.
>> - **CI:** typecheck, lint and tests must pass. Don't merge code you can't explain.
>> - Where it helps: boilerplate, tests, migrations, codemods, exploring an unfamiliar codebase, first drafts of docs.
>>
>> **Example:** a real AI-generated bug
>>
>> ```tsx
>> // AI suggestion: looks right, written for TanStack Query v4
>> const { data } = useQuery({
>>   queryKey: ["cart"], queryFn: getCart,
>>   onSuccess: (cart) => setBadge(cart.items.length), // removed in v5
>> });
>> // Our app uses v5: TypeScript flags it, and in plain JS it silently never runs.
>>
>> // Fix: derive the value instead of syncing it in a callback
>> const { data: cart } = useQuery({ queryKey: ["cart"], queryFn: getCart });
>> const badge = cart?.items.length ?? 0;
>> ```
>>
>> This is a typical AI mistake: an API from an older version. Check `package.json` versions, let typecheck and tests run, and only merge code you can explain line by line.

> [!question] Card 4 · LLM features · hard #level/senior
> **How do you add an LLM feature to a web app?**
>
>> [!success]- Flip
>> - **Server-side calls only.** The API key never reaches the browser. Use a route handler or BFF.
>> - **Stream** tokens to the client (SSE or a `ReadableStream` response) and render them as they arrive. Support **cancel** with `AbortController` end to end.
>> ```ts
>> const res = await fetch('/api/chat', { method: 'POST', body, signal });
>> const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
>> for (let r = await reader.read(); !r.done; r = await reader.read()) append(r.value);
>> ```
>> - **Structured output:** ask for JSON and validate it with a schema (e.g. Zod), with retry and fallback.
>> - **UX states:** thinking, partial, done, error and rate-limited. Show where the content came from.
>> - **Safety:** prompt injection when user or web content reaches tools, logging without personal data, cost and rate limits per user.
>>
>> **Example:** server route that streams an LLM
>>
>> ```ts
>> // app/api/summarize/route.ts: the API key never leaves the server
>> export async function POST(req: Request) {
>>   const { report } = await req.json();
>>   if (report.length > 20_000) return new Response("Too long", { status: 413 });
>>   const upstream = await fetch(process.env.LLM_URL!, {
>>     method: "POST",
>>     headers: { authorization: `Bearer ${process.env.LLM_API_KEY}`, "content-type": "application/json" },
>>     body: JSON.stringify({ stream: true, messages: [{ role: "user", content: `Summarize this car inspection:\n${report}` }] }),
>>     signal: req.signal,               // user clicks Stop → upstream call is cancelled too
>>   });
>>   return new Response(upstream.body, { headers: { "content-type": "text/event-stream" } });
>> }
>> ```
>>
>> The server holds the key, limits input size (which caps cost), streams the provider's response straight through, and passes cancellation down. The client reads `res.body` and appends tokens as they arrive.

> [!question] Card 5 · Agents & MCP · expert #level/senior
> **What are tool calling and the Model Context Protocol?**
>
>> [!success]- Flip
>> - **Tool calling:** you describe tools (name, description, JSON schema of the arguments). The model replies with a structured *tool call*. Your code runs it and sends the result back, and this loops until the model gives a final answer. That loop is an **agent**.
>> - **MCP (Model Context Protocol):** an open protocol that standardizes how applications expose **tools**, **resources** (readable data) and **prompts** to AI clients. You write an MCP *server* once, and any MCP-capable *client* (IDEs, chat apps, coding agents) can use it.
>> - **Frontend angle:** UIs for streaming tool calls and their results, confirmation steps before destructive tool calls, and showing the user what the agent did.
>>
>> **Example:** one tool call, end to end
>>
>> ```js
>> // 1. Describe a tool (JSON Schema for its arguments)
>> const tools = [{ name: "get_order_status", description: "Delivery status of an order",
>>   input_schema: { type: "object", properties: { orderId: { type: "string" } }, required: ["orderId"] } }];
>> // 2. User: "Where is my order A12?"
>> //    Model → { type: "tool_use", name: "get_order_status", input: { orderId: "A12" } }
>> // 3. Your code calls the orders API and sends back:
>> //    { type: "tool_result", content: '{"status":"out for delivery","eta":"14:20"}' }
>> // 4. Model → "Your order A12 is out for delivery and should arrive around 14:20."
>> // MCP: put get_order_status in an MCP server once; any MCP client can then use it.
>> ```
>>
>> The model never calls your API directly. Your code decides whether and how to run each tool call, which is where you add auth checks and confirmation steps for risky actions.

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - One-off Tapsell]] · [[Front-end Interview - One-off Azki]] · [[Front-end Interview - Architecture Expert]]

> [!lesson-nav] Front-end Interview · 62 of 63
> [[Front-end Interview - One-off Tapsell|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - One-off Azki|Next → One-off Azki]]
