# 12 — Research Sources & Verification Log

> **All sources accessed:** 2026-12-30 via public web search indexing and local read-only workspace inspection.  
> **Sandbox limitation note:** Direct outbound HTTP (`curl`) was blocked inside the sandbox environment (`Could not resolve host: api.github.com`). URLs below are primary public URLs identified via search grounding; raw file contents of external repositories must be inspected directly during Phase 1 Milestone 0.

## 1. Local Workspace Artifacts (Directly Inspected)

- `/Users/granth/code/dw-grammar/package.json` — pnpm workspace manifest (`pnpm@11.20.0`, Node `>=18`)
- `/Users/granth/code/dw-grammar/pnpm-workspace.yaml` — `packages/*`
- `/Users/granth/code/dw-grammar/.vscode/launch.json` — VS Code Extension Development Host launch config
- `/Users/granth/code/dw-grammar/fixtures/sample.dwl` — Draft DataWeave sample (contains verified invalid DW 2.0 `$var` interpolation & DW 1.0 `unless`)
- `/Users/granth/code/dw-grammar/packages/grammar/dataweave.tmLanguage.json` — Draft prototype grammar (641 lines, 47 repository rules, 65 regexes, `scopeName: "source.dataweave"`)
- `/Users/granth/code/dw-grammar/research/phase-0/experiments/audit-prototype-grammar.mjs` — Disposable Phase 0 audit script

## 2. Official MuleSoft & Salesforce Sources

| Source | URL | What It Establishes | Verification |
| --- | --- | --- | --- |
| MuleSoft DataWeave TextMate Grammar | https://github.com/mulesoft/data-weave-tmLanguage | Official MIT-licensed TextMate grammar (`DataWeave.YAML-tmLanguage` → `DataWeave.tmLanguage`), scope `source.data-weave`; moved from `mulesoft-labs/data-weave-tmLanguage` | `VERIFIED` (existence, MIT, scope, move); `UNVERIFIED` (HEAD commit date, exact regexes) |
| Anypoint Code Builder - DataWeave Extension | https://marketplace.visualstudio.com/items?itemName=salesforce.mule-dx-data-weave-client | Official extension, 86,149 installs, bundled in `salesforce.mule-dx-extension-pack`, proprietary Salesforce MSA terms | `VERIFIED` |
| Legacy DataWeave 2.0 VS Code Extension | https://marketplace.visualstudio.com/items?itemName=mulesoft.dataweave | Officially deprecated in favor of Anypoint Code Builder | `VERIFIED` |
| MuleSoft DataWeave Language Server | https://github.com/mulesoft-labs/data-weave-language-server | BSD-3-Clause, ~13 stars, LSP tooling (not TextMate) | `VERIFIED` |
| MuleSoft DataWeave CLI | https://github.com/mulesoft/data-weave-cli | BSD-3-Clause, ~121 stars, DW execution engine/CLI | `VERIFIED` |
| ACB Public Feedback Repo | https://github.com/forcedotcom/try-acb-feedback | Public feedback tracker for Anypoint Code Builder | `VERIFIED` |
| MuleSoft DataWeave Docs | https://docs.mulesoft.com/dataweave/latest/ | Language introduction, header/body `---`, selectors (`.`, `.*`, `..`, `.@`, `.&`, `.^`, `?`, `!`, `ns#`, `[i]`, `[a to b]`, `[?(...)]`), reserved keywords (`unless`, `private`, `using` deprecated, `update` in DW 2.3.0+), date/time/period `\|...\|` literals, regex literals, comments, binary type | `VERIFIED` (via docs search indexing) |
| DW 1.0 → 2.0 `unless` removal | MuleSoft docs / community migration refs | `unless`, `when`, `otherwise` were DW 1.0 conditionals replaced by `if` / `else if` / `else` in DW 2.0 | `VERIFIED` |
| DW 2.0 String Interpolation | MuleSoft ecosystem refs (`jdriven.com`, docs) | DW 2.0 requires `$(expr)` and does NOT support unparenthesized `$var` inside strings | `VERIFIED` |

## 3. Community Extensions & Other Grammars

| Source | URL | What It Establishes | Verification |
| --- | --- | --- | --- |
| DataWeave Syntax Highlighting (Carlos Felipe Araújo) | https://marketplace.visualstudio.com/items?itemName=carlosxfelipe.dataweave-syntax | MIT-licensed v0.0.1 lightweight `.dwl` VS Code extension; repo `carlosxfelipe/dataweave-syntax-extension` | `VERIFIED` (listing); `UNVERIFIED` (raw grammar/repo) |
| DataWeave Studio | VS Code Marketplace (search) | Community MIT workbench bundling DW 2.13 + Java 17 + debugger + MCP server | `INFERRED` / `UNVERIFIED` (repo license file) |
| Weaver Playground | VS Code Marketplace (search) | 3-panel playground wrapping DW CLI | `UNVERIFIED` |
| Open VSX Registry | https://open-vsx.org | No official MuleSoft/Salesforce DataWeave extension hosted | `VERIFIED` |
| npm Registry | https://www.npmjs.com | 0 indexed hits for `dataweave-syntax`, `shiki-dataweave`, `@dataweave-syntax`, `dw-grammar`, `@dw-grammar`; `@wooorm/starry-night` and `prism-code-editor` list DataWeave | `VERIFIED` (search indexing); live claim check `UNVERIFIED` |

## 4. Highlighting Engines, Frameworks & Platforms

| Source | URL | What It Establishes | Verification |
| --- | --- | --- | --- |
| GitHub Linguist `languages.yml` | https://github.com/github-linguist/linguist | `DataWeave` (`type: programming`, `color: "#003a52"`, `extensions: [".dwl"]`, `ace_mode: text`, `tm_scope: source.data-weave`, `language_id: 974514097`) | `VERIFIED` |
| GitHub Linguist `CONTRIBUTING.md` | https://github.com/github-linguist/linguist/blob/master/CONTRIBUTING.md | Adoption rule (~200 repos), real-world sample requirements, grammar licensing rules | `VERIFIED` |
| `@wooorm/starry-night` | https://www.npmjs.com/package/@wooorm/starry-night | Bundles `source.data-weave` from GitHub Linguist | `VERIFIED` |
| PrismJS `prism-dataweave` | https://github.com/PrismJS/prism | MIT-licensed built-in `dataweave` component with **no** `dw`/`dwl` aliases | `VERIFIED` |
| Shiki & `textmate-grammars-themes` | https://shiki.style / https://github.com/shikijs/shiki | Custom language registration API, `@shikijs/engine-oniguruma` vs `@shikijs/engine-javascript` (`forgiving: true`, `oniguruma-to-es`), 0 hits for DataWeave | `VERIFIED` |
| Astro Shiki Docs | https://docs.astro.build | `markdown.shikiConfig.langs` accepts imported grammar objects | `VERIFIED` |
| VitePress Shiki Docs | https://vitepress.dev | `markdown.languages` and `markdown.languageAlias` configure Shiki | `VERIFIED` |
| Shiki Markdown Plugins | `@shikijs/markdown-it/core`, `@shikijs/rehype/core` | Use `createHighlighterCore` + `fromHighlighter` / `rehypeShikiFromHighlighter` for custom languages | `VERIFIED` |
| VS Code Fenced Code Block Injection | https://github.com/mjbvz/vscode-fenced-code-block-grammar-injection-example | Markdown fenced blocks require `injectTo: ["text.html.markdown"]` + `embeddedLanguages` injection grammar | `VERIFIED` |
| highlight.js | https://github.com/highlightjs/highlight.js | 0 hits for `dataweave` / `dwl` | `VERIFIED` |
| Chroma / Rouge / Pygments | `github.com/alecthomas/chroma`, `github.com/rouge-ruby/rouge`, `github.com/pygments/pygments` | 0 hits for `dataweave` | `VERIFIED` |
| Obsidian Help Docs | https://help.obsidian.md | Uses PrismJS in Reading View and CodeMirror 6 in Source Mode / Live Preview; plugins use `registerMarkdownCodeBlockProcessor` & `registerEditorExtension` | `VERIFIED` (architecture); exact bundled Prism inclusion for `dataweave` `UNVERIFIED` |
| Notion / Confluence Docs | https://www.notion.com / https://www.atlassian.com | Closed platforms without custom grammar installation (fallback languages or Marketplace apps only) | `VERIFIED` |
| TextMate Testing Tools | `vscode-textmate`, `vscode-oniguruma`, `vscode-tmgrammar-test` (npm/GitHub) | Standard toolchain for TextMate tokenization and inline `SYNTAX TEST` assertions | `VERIFIED` |

## 5. Documented Source Disagreements

1. **Obsidian Reading View DataWeave support:** Some search results stated Obsidian does not highlight DataWeave out of the box, while others noted Obsidian uses PrismJS and PrismJS ships `prism-dataweave`. **Resolution:** Official Obsidian docs (`help.obsidian.md`) confirm Reading View uses PrismJS; whether Obsidian's compiled bundle *includes* the `prism-dataweave` component (rather than a pruned subset) cannot be confirmed without a runtime check in Milestone 0 → marked **`UNVERIFIED`**.
2. **`mulesoft-labs` vs `mulesoft` org URL:** Older references (including historical Linguist links) reference `mulesoft-labs/data-weave-tmLanguage`; GitHub now redirects to `mulesoft/data-weave-tmLanguage`. **Resolution:** Treat `mulesoft/data-weave-tmLanguage` as canonical.
