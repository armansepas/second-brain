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
levels: [junior, mid, senior]
aliases: [Azki flashcards]
tags: [interview, front-end-interview, flashcards, azki]
---

# Front-end Interview - One-off Azki

> [!abstract] What this covers
> The extras on Azki's preferred list: React Native, feature flags and A/B tests, headless CMSs, Storybook and Agile. Sentry/PostHog are on the Tapsell deck's observability card. See [[src 2026-12-06 jobinja frontend postings#Azki]].

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] Flashcard mode
> Read the card, answer out loud, then click **Flip**.

> [!question] Card 1 · React Native · hard #level/senior
> **What changes when you move from React web to React Native?**
>
>> [!success]- Flip
>> - **No DOM:** native primitives (`View`, `Text`, `Image`, `Pressable`, `FlatList`). All text must be inside `<Text>`.
>> - **Styling:** JS objects via `StyleSheet.create`. Flexbox everywhere with `flexDirection: 'column'` by default. No cascade, little inheritance.
>> - **Navigation:** a library (React Navigation, or Expo Router with file-based routes).
>> - **Architecture:** the "new architecture" (JSI, Fabric renderer, TurboModules) replaced the old async JSON bridge with direct JS↔native calls.
>> - **Expo:** managed builds (EAS), OTA updates and a large set of native modules. It's the default way to start.
>> - **Shared with web:** hooks, state libraries, React Query, TypeScript types and business logic, which is often a shared package in a monorepo.
>>
>> **Example:** a quote list in React Native
>>
>> ```tsx
>> import { FlatList, Pressable, Text, StyleSheet } from "react-native";
>>
>> export function QuoteList({ quotes, onPick }) {
>>   return (
>>     <FlatList data={quotes} keyExtractor={(q) => q.id}   // virtualized list
>>       renderItem={({ item }) => (
>>         <Pressable style={s.row} onPress={() => onPick(item)}>
>>           <Text style={s.name}>{item.insurer}</Text>
>>           <Text>{item.price.toLocaleString()} IRR</Text>
>>         </Pressable>)} />);
>> }
>> const s = StyleSheet.create({ row: { flexDirection: "row", justifyContent: "space-between", padding: 16 },
>>   name: { fontWeight: "600" } });
>> ```
>>
>> On the web this would be `<ul>`, `<li onClick>` and CSS. Here every string must be inside `<Text>`, styles are objects, `flexDirection: "row"` has to be set explicitly, and `FlatList` virtualizes long lists.

> [!question] Card 2 · Experimentation · hard #level/senior
> **How do you implement feature flags and A/B tests well?**
>
>> [!success]- Flip
>> - **Evaluate on the server or edge** when the flag changes what renders, so users don't see a flicker of the wrong variant. Pass the result down as props or cookies.
>> - **Sticky bucketing:** hash a stable user ID so a user stays in the same group across sessions and devices.
>> - **Log an exposure event** when the user actually sees the variant, not when the flag is evaluated.
>> - **Agree before launch** on the primary metric, guardrail metrics (errors, Web Vitals) and the sample size, and don't stop the test early when it "looks significant".
>> - **Clean up:** every flag has an owner and an expiry date. Old flags become hidden branches in the code.
>> - Flags also enable **kill switches** and gradual rollouts.
>>
>> **Example:** sticky A/B bucketing
>>
>> ```js
>> // Same user -> same variant on every visit and device. Runs on the server/edge.
>> function bucket(userId, experiment, percentB = 50) {
>>   let h = 2166136261;                                   // FNV-1a hash
>>   for (const ch of `${experiment}:${userId}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
>>   return (h >>> 0) % 100 < percentB ? "B" : "A";
>> }
>> bucket("user-981", "one-page-checkout") === bucket("user-981", "one-page-checkout"); // true, always
>> // Server renders the right variant (no flicker), then logs exposure on render:
>> // track("exposure", { experiment: "one-page-checkout", variant });
>> ```
>>
>> Hashing `experiment:userId` gives a stable 50/50 split without storing anything (about 49.9% B over 100k test users). Because the server picks the variant, the user never sees the old checkout flash first.

> [!question] Card 3 · Headless CMS · medium #level/mid
> **How do you integrate a headless CMS (Sanity, Strapi, Contentful)?**
>
>> [!success]- Flip
>> - Content comes over an API (REST or GraphQL; Sanity has GROQ). Generate **TypeScript types** from the content model.
>> - Render with SSG/ISR for speed. A **webhook** from the CMS calls your revalidation endpoint (`revalidateTag`/`revalidatePath` in Next.js) so published edits show up quickly.
>> - **Draft/preview mode** lets editors see unpublished content, using a secret preview route that sets a cookie.
>> - Rich text renders through a serializer (portable text, etc.), never raw `innerHTML` without sanitizing it.
>> - Images go through the CMS's image CDN with sizes for responsive images.
>>
>> **Example:** publish → revalidate webhook
>>
>> ```ts
>> // app/api/revalidate/route.ts: the CMS calls this when an editor hits Publish
>> import { revalidateTag } from "next/cache";
>>
>> export async function POST(req: Request) {
>>   if (req.headers.get("x-webhook-secret") !== process.env.CMS_WEBHOOK_SECRET)
>>     return new Response("Unauthorized", { status: 401 });
>>   const { slug } = await req.json();          // { slug: "winter-tires-guide" }
>>   revalidateTag(`post:${slug}`, "max");        // Next 16; older versions: one argument
>>   return Response.json({ revalidated: slug });
>> }
>> // The page fetched it with: fetch(url, { next: { tags: [`post:${slug}`] } })
>> ```
>>
>> Pages stay static and fast, yet an editor's change goes live within seconds instead of waiting for the next build. The secret stops anyone else from purging your cache.

> [!question] Card 4 · Storybook · medium #level/mid
> **What is component-driven development with Storybook?**
>
>> [!success]- Flip
>> - Build UI bottom-up in isolation: each **story** is one state of a component (`args`), so loading, empty, error and long-text states are all visible.
>> - Stories double as **documentation** (autodocs, controls), **interaction tests** (play functions), **a11y checks** (addon-a11y with axe) and **visual regression** tests (Chromatic or screenshot tests).
>> - Pair it with MSW to mock the network in stories for data-driven components.
>> - In a design system, Storybook is the catalog that designers and developers agree on.
>>
>> **Example:** stories as tests
>>
>> ```tsx
>> // PriceCard.stories.tsx (Storybook 9; v8 imports from "@storybook/test")
>> import type { Meta, StoryObj } from "@storybook/react-vite";
>> import { expect, userEvent, within } from "storybook/test";
>> import { PriceCard } from "./PriceCard";
>>
>> const meta = { component: PriceCard, args: { insurer: "Asia", price: 4_200_000 } } satisfies Meta<typeof PriceCard>;
>> export default meta;
>> type Story = StoryObj<typeof meta>;
>> export const Default: Story = {};
>> export const LongName: Story = { args: { insurer: "Iran Insurance Co. — third-party car cover" } };
>> export const Selects: Story = { play: async ({ canvasElement }) => {
>>   const c = within(canvasElement);
>>   await userEvent.click(c.getByRole("button", { name: /choose/i }));
>>   await expect(c.getByText(/selected/i)).toBeInTheDocument();
>> } };
>> ```
>>
>> Each state is a story that designers can review. The `play` function makes it an interaction test, and the long-name story catches overflow bugs before users see them.

> [!question] Card 5 · Agile · easy
> **Walk through the Scrum ceremonies and your part in them.**
>
>> [!success]- Flip
>> - **Sprint planning:** commit to a sprint goal and split stories into tasks. A senior flags risks and dependencies.
>> - **Daily stand-up:** short sync on progress and blockers. Take problem-solving offline.
>> - **Sprint review:** demo working software to stakeholders and collect feedback.
>> - **Retrospective:** what went well, what to change, and one or two actions with owners.
>> - **Backlog refinement:** clarify, estimate (story points or t-shirt sizes) and split stories so they're ready.
>> - Azki asks for this plus the ability to "explain technical concepts to non-technical stakeholders".
>>
>> **Example:** a real stand-up update
>>
>> ```text
>> Yesterday: finished the Keycloak refresh-token flow; PR #482 is in review.
>> Today: fixing the double-refresh race QA found with two tabs open.
>> Blocker: backend returns 500 instead of 401 for expired tokens.
>>          I'll sort it out with Ali right after stand-up.
>> ```
>>
>> A good stand-up update takes 30 seconds, is tied to the sprint goal, and names a blocker with a next step. Problem-solving happens after the stand-up, not during it.

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - One-off Tapsell]] · [[Front-end Interview - One-off SnappBox]]

> [!lesson-nav] Front-end Interview · 63 of 63
> [[Front-end Interview - One-off SnappBox|← Previous]] · [[_Front-end Interview|Topic map]] · [[_Job Board|Next → Job Board]]
