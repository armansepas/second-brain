---
name: ask
description: Answer the user's question from their own vault notes, with citations and freshness warnings. Use when the user asks what they know, saved, or learned about something ("what do I have on X", "what were the gift ideas for Y", "how does X work, from my notes"), or asks a question the vault probably covers.
---

# Ask

Follow `AGENTS.md`.

1. **Search the vault, never raw/.** Read `index.md`, then the relevant entry notes (`notes/<Topic>/_<Topic>.md`, where they exist), then grep `notes/` and `sources/`. Grep names, aliases, tags, and body text.
2. **Check trust** for each note you use: `status`, `updated`, `review_after`, and any `[!conflict]` or `[!ai]` blocks.
3. **Answer** in this shape:
   - The answer itself, short, with `[[Note]]` citations inline.
   - **Trust line** (only when it matters): drafts used, stale notes (past `review_after`), conflicts, or claims resting on `[!ai]` content.
   - **Gaps:** what the vault doesn't cover. Anything you then add from general knowledge must be labeled "not from your notes".
4. **Stale and fast-moving?** If the answer depends on a stale note about versions, APIs or prices, offer to check the current source. If you check, report what changed and offer to update the note (status, History, review_after).
5. **File it back?** If the answer pulled together 3 or more notes into something new, offer to save it as a note. Don't save without a yes.

Never present a draft or stale note as settled fact.
