# 09 — Competitive Gap & Product Positioning

> **Accessed:** 2026-12-30

## 1. Answering the Core Viability Questions

| Question | Evidence-Based Answer | Confidence |
| --- | --- | --- |
| Can developers already highlight standalone `.dwl` files? | **Yes in VS Code** (`salesforce.mule-dx-data-weave-client`, 86k installs; `carlosxfelipe.dataweave-syntax`; `DataWeave Studio`) and **on GitHub** (Linguist `.dwl`). **No official option on Open VSX / VSCodium.** | `VERIFIED` |
| Can developers already highlight DataWeave in Markdown? | **Yes on GitHub** (` ```dataweave ` via Linguist) and **unified/remark** (`@wooorm/starry-night`). **No in Shiki / Astro / VitePress** out of the box. **Unverified/likely no** in VS Code Markdown without injection. | `VERIFIED` / `UNVERIFIED` (VS Code ACB) |
| Can documentation maintainers use DataWeave with Shiki? | **No built-in support.** Zero matches in `shikijs/shiki` and `shikijs/textmate-grammars-themes`. Maintainers must manually source, convert (YAML/XML → JSON), and register a grammar. | `VERIFIED` |
| Can Obsidian users highlight DataWeave without workarounds? | **Reading View:** PrismJS has `prism-dataweave`, so ` ```dataweave ` *may* work if bundled (needs runtime check), without `dw`/`dwl` aliases. **Live Preview & Source Mode:** **No native support** (CodeMirror 6 has no DataWeave grammar). | `VERIFIED` (engine split) / `UNVERIFIED` (Obsidian Prism bundle) |
| Is existing highlighting inconsistent or incomplete? | **Fragmented.** Prism lacks `dw`/`dwl` aliases and is separate from TextMate; Linguist pins `mulesoft/data-weave-tmLanguage` (XML plist, not npm-distributed); Shiki/highlight.js/Chroma/Rouge/Pygments have **nothing**. | `VERIFIED` |
| Is there an actively maintained, reusable, npm-distributed TextMate grammar? | **No.** `mulesoft/data-weave-tmLanguage` is on GitHub as YAML→XML plist with no npm package and no Shiki adapter. | `VERIFIED` |
| Is cross-ecosystem compatibility fragmented? | **Yes — severely.** No single package bridges Shiki, Astro, VitePress, VS Code Markdown fences, Open VSX, and behavioral regression testing. | `VERIFIED` |

## 2. Demonstrated vs. Speculative Demand

- **Demonstrated evidence:**
  - `salesforce.mule-dx-data-weave-client` has **86,149 installs** on VS Code Marketplace → meaningful developer base using `.dwl` in VS Code.
  - Multiple independent community efforts exist (`carlosxfelipe.dataweave-syntax`, `DataWeave Studio`, `Weaver Playground`, `prism-dataweave`, `mulesoft/data-weave-tmLanguage` upstreamed into GitHub Linguist & `@wooorm/starry-night`) → repeated organic attempts to fill tooling gaps.
  - Absence from **Open VSX**, **Shiki**, **highlight.js**, **Chroma**, **Rouge**, **Pygments**, and **Obsidian Live Preview** is verified across primary registries/repos.
- **Honest caution (speculative demand):**
  - No viral GitHub issue threads demanding `shiki-dataweave` surfaced in search indexing. Actual demand for DataWeave specifically in **Shiki/Astro/VitePress** is **niche but concrete** (MuleSoft/Salesforce technical bloggers, internal API/integration docs portals, DataWeave library docs, developer advocates). Expect modest, steady niche adoption rather than mass-market npm downloads.

## 3. Recommended Positioning Statement

> **`dataweave-syntax`** is a **lightweight, MIT-licensed, grammar-first syntax highlighting package for DataWeave 2.0+** — built for documentation sites (**Shiki, Astro, VitePress, markdown-it, unified/rehype**), **Markdown code fences**, and **Open VSX / lightweight editors (VSCodium, Cursor, Windsurf, VS Code)** that don't want a heavyweight Java/Maven IDE pack.

### What It Is NOT

- Not a replacement for MuleSoft's official Anypoint Code Builder extension (no IntelliSense, LSP, live preview, debugger, or execution runtime).
- Not a reinvented GitHub Linguist grammar (we **align** with `source.data-weave` and reuse/improve `mulesoft/data-weave-tmLanguage` under MIT where quality permits).
- Not an automatic universal grammar compiler (future non-TextMate engines like highlight.js or CodeMirror 6 are honest, independent ports tested against shared fixtures).

### Core Differentiators

1. **First npm-packaged JSON TextMate grammar + Shiki adapter** for DataWeave (`@dataweave-syntax/grammar`, `@dataweave-syntax/shiki`).
2. **Consistent aliases everywhere:** `dataweave`, `dw`, `dwl`.
3. **Markdown fenced-block injection** for VS Code & forks.
4. **Open VSX / VSCodium / Cursor / Windsurf** first-class distribution (filling the official ACB gap).
5. **Version-accurate DataWeave 2.0–2.x test suite** catching real lexical ambiguities (division vs regex, multiline directives, nested interpolation).
6. **Zero runtime overhead** (no Java 17, no Maven, no LSP server).

## 4. Should We Build, Narrow, or Just Contribute Upstream?

- **Do NOT discontinue** — the Shiki + Open VSX + npm JSON grammar + VS Code Markdown fence gap is real and unserved.
- **DO narrow v1 aggressively** — ship ONLY `grammar`, `shiki`, `vscode` (+ docs snippets for Astro/VitePress/markdown-it/rehype). **Do NOT** promise Prism, highlight.js, Obsidian CM6, Chroma, Rouge, or Pygments in v1.
- **DO consider contributing upstream** once Phase 1 grammar fixes & `dw`/`dwl` alias improvements stabilize (PRs to `mulesoft/data-weave-tmLanguage`, `github-linguist/linguist` for `dw`/`dwl` aliases, and `PrismJS/prism` for `dw`/`dwl` aliases — and optionally even proposing DataWeave inclusion in `shikijs/textmate-grammars-themes`!).
