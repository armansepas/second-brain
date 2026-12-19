---
type: howto
status: draft
sources: ["[[src 2026-11-29 code-quality docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior]
aliases: [format on save, fix on save, VS Code Biome, VS Code Oxc, .vscode settings]
tags: [code-quality, tooling, editor, biome, oxc]
---

# Code Quality Editor Setup

> [!abstract] In one breath
> Install the tool's editor extension, make it the **default formatter**, turn on **format on save** and **fix on save** (safe fixes only), and commit `.vscode/settings.json` + `.vscode/extensions.json` so the whole team gets the same setup. Turn off any other formatter extension.

## The story

The hooks and CI will catch problems, but only after you've written them. The job board team wants to see the `console.log` squiggle *while typing*, and have quotes, indentation and import order fixed every time they hit save.
One teammate still has the Prettier extension on from an older project, so the same file flips style on every save.

## The picture

```mermaid
sequenceDiagram
  participant You
  participant VS as VS Code
  participant LSP as biome lsp-proxy / oxlint --lsp
  You->>VS: type code
  VS->>LSP: file changed
  LSP-->>VS: diagnostics (squiggles)
  You->>VS: save
  VS->>LSP: code actions on save (fixAll, organizeImports)
  LSP-->>VS: safe fixes
  VS->>LSP: format document
  LSP-->>VS: formatted text
  VS-->>You: file written
```
*The extension talks to the same engine as the CLI through a language server, so editor and CI agree.*[^1][^2]

A **language server** (LSP) is a background process that gives an editor diagnostics, fixes and formatting for a language. Biome "comes with a language server, so editor extensions give you the same diagnostics, formatting, and assist actions as the CLI".[^1]

## How it works

### 1. Install the extension
| Tool | VS Code / Cursor extension | Other editors |
|---|---|---|
| Biome | `biomejs.biome` (Marketplace or Open VSX) | Zed and IntelliJ (official), Helix via `biome lsp-proxy`, Neovim/Vim/Sublime/Emacs (community)[^1] |
| Oxlint + Oxfmt | `oxc.oxc-vscode` (one extension for both) | Zed, JetBrains, Neovim (`vim.lsp.enable('oxlint')`), any LSP editor via `oxlint --lsp` / `oxfmt --lsp`[^2] |

Oxc's extensions "use `oxlint --lsp` from your project, so `oxlint` must be installed locally". The same holds for `oxfmt`.[^2]

### 2. Share it with the team
**Pattern:** commit two files in `.vscode/` at the repo root.
- `extensions.json` → VS Code prompts each teammate to install the right extension.
- `settings.json` → workspace settings that override personal ones for this repo.

**In the job board** (Biome):
```jsonc
// .vscode/extensions.json
{ "recommendations": ["biomejs.biome"] }
```
```jsonc
// .vscode/settings.json
{
  "editor.defaultFormatter": "biomejs.biome",   // Biome formats, nothing else
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.biome": "explicit",          // safe lint fixes on save
    "source.organizeImports.biome": "explicit"  // sort imports on save
  },
  "biome.requireConfiguration": true            // stay quiet in folders without biome.json
}
```
`source.fixAll.biome` "will apply only the safe fixes". Unsafe fixes can't run on save; you apply them one at a time from the quick-fix menu.[^3][^4]
`biome.requireConfiguration: true` registers Biome only when a `biome.json` is present, so it doesn't format other projects you open.[^3]

> [!example]- The Oxc version of `.vscode/settings.json`
> ```jsonc
> {
>   "editor.defaultFormatter": "oxc.oxc-vscode",   // Oxfmt formats
>   "editor.formatOnSave": true,
>   "editor.codeActionsOnSave": {
>     "source.fixAll.oxc": "always"                 // Oxlint safe fixes (value as in the Oxc docs)
>   },
>   "oxc.typeAware": true                           // optional: overrides options.typeAware from the root config
> }
> ```
> `.vscode/extensions.json`: `{ "recommendations": ["oxc.oxc-vscode"] }`. Type-aware in the editor still needs `oxlint-tsgolint` or `tsrs` installed.[^2]

> [!ai] Added context, not from a source
> In VS Code, `"explicit"` runs the code action only when you save by hand; `"always"` also runs it on auto-save and focus changes. The Biome docs use `explicit`, the Oxc docs use `always`. Either works; `explicit` is less surprising with auto-save on.
> A workspace `editor.defaultFormatter` also wins over a teammate's globally installed Prettier extension for this repo.

### 3. Turn the old tools off
"If you are migrating from ESLint and Prettier, disable or uninstall their extensions. Two formatters running on save will fight over the same file."[^1]

### 4. Quiet a rule only in your editor
Biome's `biome.inlineConfig` setting overrides `biome.json` for the editor only. The docs' example turns `noConsole` off locally while it stays an error in the CLI and CI.[^3]
Put it in your *user* settings, not the committed workspace file, or you switch the rule off for the whole team's editors.

## Gotchas

> [!warning] Formatting on save, but nothing happens
> Usually another extension is still the default formatter for that language. Run **Format Document With… → Configure Default Formatter → Biome** once, or set `editor.defaultFormatter` per language (`"[typescript]": { … }`).[^1][^2]

> [!warning] Oxc extension, but no diagnostics
> The extension runs the project's own `oxlint`/`oxfmt`. If `pnpm install` hasn't run yet, there's nothing to start.[^2]

## Check yourself

> [!question]- Why commit `.vscode/settings.json` instead of telling everyone to configure their editor?
> Workspace settings apply to everyone who opens the repo, so formatter choice and on-save actions are identical without anyone doing anything.

> [!question]- Can fix-on-save rename `unused` to `_unused` for you?
> Not by default: in Biome that's an unsafe fix, and unsafe fixes never run on save. You'd have to re-label the rule's fix as `safe`.

> [!ai] Verified (2026-11-29)
> The two `.vscode` JSON files parse and pass `biome check` 2.6.9 (Biome treats `.vscode/*.json` as JSON with comments). The editor behaviour itself (squiggles, format on save) was **not** tested here: no editor was run. Setting names come from the Biome VS Code reference and Oxc editor pages.

## Related

[[Code Quality Biome Setup]] · [[Code Quality Oxlint]] · [[Code Quality Oxfmt]] · [[Code Quality Git Hooks]]

[^1]: [[src 2026-11-29 code-quality docs]]: Biome configuration/editors
[^2]: [[src 2026-11-29 code-quality docs]]: Oxlint editors and Oxfmt editors
[^3]: [[src 2026-11-29 code-quality docs]]: Biome reference/vscode (Fix on save, Import sorting, `biome.requireConfiguration`, `biome.inlineConfig`)
[^4]: [[src 2026-11-29 code-quality docs]]: Biome linter (Unsafe fixes)

> [!lesson-nav] Code Quality · 7 of 10
> [[Code Quality Oxfmt|← Previous]] · [[_Code Quality|Topic map]] · [[Code Quality Git Hooks|Next → Git Hooks]]
