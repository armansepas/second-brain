---
name: ingest
description: Digest raw material into the vault. Turns files in raw/ (or text the user pastes or says, such as "remember X" or "gift idea for Y") into source notes, atomic notes, maps, index and log entries. Use whenever the user dumps content, says ingest or process the inbox, or asks to remember something.
---

# Ingest

Follow the rules in `AGENTS.md`. They are not repeated here.

## Steps

1. **Find work.** Use the given files, or the raw/ items not yet named in `log.md`.
   **Too vague to produce something useful?** Run the `grill-me` skill first, then continue with the answers.
   If the user pasted or said the content in chat, save it verbatim as `raw/YYYY-MM-DD short-title.md` first.
   **Captures** ("remember…", "gift idea…", "I want to start…", a rough idea) skip raw and the source note, and cite `me`.
   Follow "Captures" in `AGENTS.md`: pick the kind, append to an existing note when one fits, otherwise use the kind's template.
   Then jump to step 6. Skip the plan and the lesson style; a capture should take seconds.
2. **Read fully.** Read the whole item, including any images in raw/assets. If it's a URL, fetch it into raw/ first.
3. **Plan before writing.** Read `index.md` and grep for existing notes on the same topics. Then decide:
   - Which existing notes to **update**, rather than creating duplicates.
   - Which new notes are needed. One idea per note, and only ideas worth keeping.
   - Which topic folder each note goes in. Extend an existing topic before creating a new one.
   - Which general concepts belong in a shared topic (e.g. `React`) rather than the library's topic.
   For a big or ambiguous source, show the plan in 3–6 bullets and ask before writing.
4. **Write the source note** `sources/src YYYY-MM-DD title.md`, with `type: source` and these sections:
   origin (URL, author, published date), a 3-line summary, key quotes (verbatim), and the notes created or updated.
5. **Write or update notes** from `templates/Note.md`, following "Writing notes" in `AGENTS.md`: story first, a diagram per concept, no walls of text, full code collapsed. Validate the diagrams.
   Cite the source on every claim. Put your own additions in `> [!ai]` callouts.
   Contradictions get `> [!conflict]`, never a silent overwrite. Changed facts move to `## History`.
   Set `review_after` from the volatility table.
6. **Wire it up.** Save notes in `notes/<Topic>/`. If the folder has an entry note (`_<Topic>.md`), list each new note there.
   For a new topic, add one line to `index.md` under its area, and update that line's note count. Then append to `log.md`.
   A new topic folder follows the `organize` skill's "New topic" steps.
7. **Commit and push:** commit as `feat(<topic>): ingest <source>` (plus more commits along the way), then push, per the `commit` skill.
8. **Report** in under 8 lines: what was created and updated, any conflicts found, any `[!ai]` additions needing a check, and open questions.
9. **When a lesson topic is finished**, ask once, with options:
   - "It leaned on <tools with *no topic yet*>. Want topics for them?" (see "Supporting topics" in `AGENTS.md`)
   - "Want practice? A scenario or a capstone project" (the `practice` skill)

## Don'ts

- Don't modify or delete raw files. Deletion belongs to `maintain`, and only with the user's OK.
- Don't pad notes. A 5-line note that is right beats a 50-line note that is half guessed.
- Don't create a note for something the vault already covers. Extend the existing note instead.
