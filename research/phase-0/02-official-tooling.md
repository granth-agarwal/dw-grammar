# 02 — Official MuleSoft & Salesforce Tooling Investigation

> **Accessed:** 2026-12-30

## Summary

MuleSoft (acquired by Salesforce) provides an **official, actively maintained VS Code extension** for DataWeave (`salesforce.mule-dx-data-weave-client`), as well as an **official MIT-licensed TextMate grammar repository** (`mulesoft/data-weave-tmLanguage`). However, the official VS Code extension is **proprietary, heavyweight, absent from Open VSX, and aimed at full IDE authoring**—not lightweight syntax highlighting across documentation platforms.

## 1. Official Extension Lineup

### Legacy Extension (Deprecated)

- **Name:** DataWeave 2.0 (DEPRECATED)
- **Marketplace ID:** `mulesoft.dataweave`
- **Status:** Officially deprecated (`VERIFIED`). MuleSoft documentation explicitly instructs users to uninstall legacy/experimental DataWeave extensions and migrate to Anypoint Code Builder.

### Current Official Extension

- **Name:** Anypoint Code Builder - DataWeave Extension
- **Marketplace ID:** `salesforce.mule-dx-data-weave-client`
- **Bundle:** Part of the **Anypoint Extension Pack** (`salesforce.mule-dx-extension-pack`)
- **Adoption:** **87,285 installs** on VS Code Marketplace (`v2.13.4`, updated `2026-12-17`, rating 2.33/5 across 3 ratings) (`VERIFIED` Phase 0.1)
- **Public manifest registration:** `id: "data-weave"`, `aliases: ["DataWeave", "data-weave"]`, `extensions: [".dwl"]`, `mimetypes: ["application/dw"]`, `firstLine: "%dw 2.0"`, `scopeName: "source.data-weave"`, `path: "./syntaxes/data-weave.tmLanguage"`, **NO Markdown injection grammar** (`VERIFIED` Phase 0.1)
- **License:** **Proprietary** — governed by Salesforce's Main Services Agreement (MSA) or standard online terms (`VERIFIED`)
- **Open VSX Registry:** Current `salesforce.mule-dx-data-weave-client` is **NOT published**; only legacy `MuleSoftInc.dataweave` v1.2.16 beta (4,436 downloads) exists (`VERIFIED` Phase 0.1)
- **Prerequisites (full pack):** VS Code, Java/OpenJDK, Apache Maven (3.6.3+), Git (`VERIFIED`)
- **Public feedback tracker:** `forcedotcom/try-acb-feedback` (`VERIFIED`)

## 2. Official Open-Source Supporting Repositories

| Repository | License | Role |
| --- | --- | --- |
| `mulesoft/data-weave-tmLanguage` (transferred from `mulesoft-labs/data-weave-tmLanguage`) | **MIT** (`VERIFIED`) | Official TextMate grammar (`DataWeave.YAML-tmLanguage` → `DataWeave.tmLanguage`, scope `source.data-weave`) |
| `mulesoft-labs/data-weave-language-server` | BSD-3-Clause (`VERIFIED`) | DataWeave Language Server Protocol (LSP) implementation (~13 stars) |
| `mulesoft/data-weave-cli` | BSD-3-Clause (`VERIFIED`) | CLI & native library for executing DataWeave scripts outside Mule (~121 stars) |
| `mulesoft-developers/dataweave-extension-vscode-getting-started` | `UNVERIFIED` | Official getting-started examples |

## 3. Evaluation Against Phase 0 Questions

| Question | Finding | Confidence |
| --- | --- | --- |
| Does MuleSoft provide an official VS Code extension? | Yes: `salesforce.mule-dx-data-weave-client` (replacing deprecated `mulesoft.dataweave`). | `VERIFIED` |
| Does official tooling include a TextMate grammar? | Yes, `mulesoft/data-weave-tmLanguage` exists publicly under MIT with scope `source.data-weave`. Whether the latest proprietary ACB extension embeds an exact copy or a modified fork of that repo is `UNVERIFIED` without unpacking the VSIX. | `VERIFIED` (repo) / `UNVERIFIED` (VSIX internals) |
| Is highlighting TextMate, semantic tokens, LSP, or a combination? | Syntax highlighting uses TextMate (`source.data-weave`), while ACB adds LSP-backed features via `data-weave-component-server` (autocomplete, diagnostics, previews, navigation). Whether ACB also emits LSP semantic tokens is `UNVERIFIED`. | `INFERRED` / `UNVERIFIED` |
| Is the official grammar publicly accessible & independently distributable? | **`mulesoft/data-weave-tmLanguage`** IS publicly accessible and MIT-licensed (independently distributable with copyright notice). The **VSIX / ACB extension** is NOT independently redistributable under Salesforce MSA terms. | `VERIFIED` |
| Does official tooling already support Markdown fenced code blocks? | `UNVERIFIED` — no evidence found that `salesforce.mule-dx-data-weave-client` contributes a `text.html.markdown` injection grammar for ` ```dataweave `, ` ```dw `, or ` ```dwl `. | `UNVERIFIED` |
| Does official tooling support VS Code forks? | **No official Open VSX distribution.** Cursor/Windsurf can typically install from VS Code Marketplace or VSIX depending on their marketplace configuration, whereas VSCodium defaults to Open VSX and lacks it. Also, proprietary license terms may restrict non-VS Code distribution. | `VERIFIED` (Open VSX absence) / `INFERRED` (fork behavior) |
| Does a third-party DataWeave extension risk conflicts with ACB? | **Yes — moderate/high conflict risk.** Registering the same file extension (`.dwl`) and language ID (e.g., `dataweave` vs whatever ID ACB registers) can cause duplicate language picker entries, competing TextMate grammars, or user confusion. Exact `language.id` inside `salesforce.mule-dx-data-weave-client`'s `package.json` is `UNVERIFIED` and MUST be checked before publishing a VS Code extension. | `INFERRED` |
| Can the official grammar be registered directly with Shiki? | **Not directly as XML plist.** `mulesoft/data-weave-tmLanguage` compiles YAML → XML plist (`DataWeave.tmLanguage`). Shiki expects a JSON `LanguageRegistration` object (`id`, `scopeName`, grammar rules). Converting YAML/XML → JSON is trivial at build time, so **with a thin conversion/packaging step, yes.** | `VERIFIED` (Shiki API) / `INFERRED` (conversion) |

## 4. Separation of Concerns: Syntax Highlighting vs. Full IDE

| Capability | Official ACB Extension | `dataweave-syntax` Scope |
| --- | --- | --- |
| TextMate syntax highlighting (`.dwl`) | Yes (inside heavy pack) | **Yes (lightweight, standalone)** |
| Markdown fenced code blocks (`dw`, `dwl`, `dataweave`) | `UNVERIFIED` (likely no) | **Yes (via injection grammar)** |
| Shiki / Astro / VitePress / docs highlighting | No | **Yes (primary differentiator)** |
| Open VSX / VSCodium support | No | **Yes** |
| Semantic highlighting (LSP) | Possible (`UNVERIFIED`) | No (out of scope) |
| IntelliSense / code completion | Yes | No (out of scope) |
| Formatting / diagnostics / live preview | Yes | No (out of scope) |
| Language execution / debugging | Yes | No (out of scope) |

## 5. Strategic Recommendation

**Complement — do NOT replace or compete with official tooling as an IDE.**

1. Position `dataweave-syntax` explicitly as a **zero-runtime, lightweight syntax highlighting package** for editors (especially VSCodium/Open VSX, Cursor, Windsurf, and lightweight VS Code setups without Java/Maven) and **documentation pipelines** (Shiki, Astro, VitePress, unified/remark, markdown-it).
2. **Do NOT extract anything from the proprietary ACB VSIX.** Only inspect/reuse the **MIT-licensed** `mulesoft/data-weave-tmLanguage` repository.
3. Recommend users who need IntelliSense, previews, or debugging install `salesforce.mule-dx-data-weave-client` (or community MIT `DataWeave Studio`).
4. Before shipping `@dataweave-syntax/vscode`, verify ACB's exact `contributes.languages[].id` and grammar `scopeName` to avoid conflicts when both are installed side by side (e.g., offering a Markdown-only injection or clean scope coordination).
