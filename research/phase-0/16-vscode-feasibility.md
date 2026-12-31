# 16 — VS Code & Open VSX Feasibility Assessment

> **Date verified:** 2026-12-31  
> **Evidence file:** [marketplace-metadata.json](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/vscode/marketplace-metadata.json) (public `Microsoft.VisualStudio.Code.Manifest` metadata only — **no proprietary grammar files downloaded**)  
> **Manual QA fixture:** [markdown-qa-sample.md](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/vscode/markdown-qa-sample.md)

## 1. Verified Public Extension Manifests

| Field | `salesforce.mule-dx-data-weave-client` (Official) | `carlosxfelipe.dataweave-syntax` (Community) | `MuleSoftInc.dataweave` (Open VSX Legacy) |
| --- | --- | --- | --- |
| **Registry** | VS Code Marketplace | VS Code Marketplace | Open VSX Registry |
| **Version** | `2.13.4` (`2026-12-17`) | `0.0.1` (`2026-06-06`) | `1.2.16` (`BETA`, legacy) |
| **Installs / Downloads** | **87,285 installs** (rating 2.33/5, 3 ratings) | **149 installs** | **4,436 downloads** (verified ns) |
| **License** | Proprietary (Salesforce MSA) | MIT | Legacy MuleSoft |
| **`languages[].id`** | **`data-weave`** | **`dataweave`** | `UNVERIFIED` |
| **`languages[].aliases`** | `["DataWeave", "data-weave"]` | `["DataWeave", "dataweave", "dwl"]` | `UNVERIFIED` |
| **`languages[].extensions`** | `[".dwl"]` | `[".dwl"]` | `UNVERIFIED` |
| **`languages[].mimetypes`** | `["application/dw"]` | None | `UNVERIFIED` |
| **`languages[].firstLine`** | `"%dw 2.0"` | None | `UNVERIFIED` |
| **`grammars[].scopeName`** | **`source.data-weave`** | `source.dataweave` | `UNVERIFIED` |
| **`grammars[].path`** | `./syntaxes/data-weave.tmLanguage` (XML plist) | `./syntaxes/dataweave.tmLanguage.json` | `UNVERIFIED` |
| **Markdown injection grammar?** | **NO** | **NO** | `UNVERIFIED` |
| **Open VSX present?** | **NO** | **NO** | **YES** (legacy beta only) |

*(Note: Correction to Phase 0! Open VSX DOES host the legacy `MuleSoftInc.dataweave` v1.2.16 beta, though the current `salesforce.mule-dx-data-weave-client` v2.13.4 is still absent from Open VSX.)*

## 2. Three Distinct Conflict Dimensions (Phase 0 Correction!)

1. **Extension identifier conflict (NONE):** VS Code extension IDs are **publisher-qualified** (`<publisher>.<name>`). Having `carlosxfelipe.dataweave-syntax` does **NOT** technically prevent `<our-publisher>.dataweave-syntax`.
2. **Branding / search confusion (LOW–MEDIUM):** In Marketplace search results, two extensions both titled/slugged `dataweave-syntax` could confuse users. Choosing a clear display name (e.g., *DataWeave Syntax (TextMate + Markdown + Shiki Companion)*) reduces confusion even if the slug stays `dataweave-syntax` (or a distinct slug like `dataweave-syntax-highlighting`).
3. **Language registration & grammar conflict (HIGH — REAL!):**
   - `salesforce.mule-dx-data-weave-client` registers **`id: "data-weave"`**, **`.dwl`**, **`firstLine: "%dw 2.0"`**, and **`scopeName: "source.data-weave"`**.
   - **If we also register `id: "data-weave"`** → both extensions contribute to the same language ID, potentially merging configurations or overriding each other's grammar unpredictably!
   - **If we register `id: "dataweave"`** → two separate `.dwl` language entries (`data-weave` and `dataweave`) appear in VS Code's language picker if co-installed, though VS Code lets the user pick via `files.associations`.
   - **Notice:** Neither `salesforce.mule-dx-data-weave-client` nor `carlosxfelipe.dataweave-syntax` covers **`dw`** or **`dwl`** Markdown fences, and `salesforce.mule-dx-data-weave-client` doesn't even register **`dataweave`** as an alias!

## 3. Markdown Fenced-Block Injection Hypothesis

- **Status:** **Hypothesis — strongly supported by VS Code documentation & Microsoft's example repo, pending manual GUI verification.**
- Neither existing extension ships a Markdown injection grammar (`contributes.grammars[].injectTo: ["text.html.markdown"]`), and official VS Code docs specify injection grammars for fenced code block highlighting in Markdown.
- However, because GUI-based Extension Development Host verification is unavailable in this headless environment, **test both configurations** (without injection vs with injection) using [markdown-qa-sample.md](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/vscode/markdown-qa-sample.md) in Phase 1 Milestone 3 before shipping.

## 4. Manual QA Checklist (Pending Owner Execution in VS Code / VSCodium / Cursor / Windsurf)

1. **Test A — Without Markdown injection:**
   - Launch Extension Development Host with `packages/vscode` registering `dataweave` (`aliases: ["DataWeave", "dataweave", "dw", "dwl"]`, `.dwl`) and NO `injectTo` grammar.
   - Open [markdown-qa-sample.md](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/vscode/markdown-qa-sample.md) in both Editor and Markdown Preview.
   - Record whether ```` ```dataweave ````, ```` ```dw ````, ```` ```dwl ````, and `~~~dw` highlight.
2. **Test B — With Markdown injection (`injectTo: ["text.html.markdown"]`):**
   - Add `dataweave.markdown.injection.json` matching `(dataweave|dwl|dw)`.
   - Re-open [markdown-qa-sample.md](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/vscode/markdown-qa-sample.md) in both Editor and Markdown Preview.
   - Confirm multiline comments, nested interpolation, regex, division, and temporal literals highlight cleanly inside fences.
3. **Test C — Standalone `.dwl` & Theme Check:**
   - Open `.dwl` fixtures in **Dark Modern** and **Light Modern** themes.
   - Run `Developer: Inspect Editor Tokens and Scopes` on header, `---`, selector, date, regex, division, and `internal`/`<~`/`update`.
4. **Test D — Coexistence with Official ACB Extension:**
   - Install `salesforce.mule-dx-data-weave-client` (v2.13.4+) alongside our dev extension.
   - Open a `.dwl` file and verify: (a) which language ID activates by default (`data-weave` vs `dataweave`), (b) whether ACB IntelliSense/LSP features continue working uninterrupted, and (c) whether Markdown fences still highlight cleanly.
5. **Test E — Fork Compatibility:**
   - Package `.vsix` and install into **VSCodium** (plus **Cursor** / **Windsurf** if available). Verify `.dwl` + Markdown fences work identically.
