# Phase 0 Isolated Feasibility Experiments

> All scripts in this directory are **disposable research code**. They are strictly isolated from production packages and exist solely to verify technical claims made in Phase 0.

## Environment

- **Date executed:** 2026-12-30
- **Node.js:** `v26.7.0`
- **pnpm:** `11.20.0`
- **Network access in sandbox:** Disabled (`curl` to `api.github.com` returned `Could not resolve host`). As a result, experiments could only use Node.js built-in modules against local files already present in the workspace.

## Experiments Inventory

| Script | Purpose | Dependencies | Status |
| --- | --- | --- | --- |
| [audit-prototype-grammar.mjs](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/audit-prototype-grammar.mjs) | Structural integrity, `#include` resolution, JS `RegExp(..., "u")` compatibility proxy, and lexical edge-case checks on the existing prototype grammar at `packages/grammar/dataweave.tmLanguage.json` | Node.js built-ins only (`node:fs`, `node:path`, `node:url`) | Executed (2026-12-30) |

## Summary of Findings from `audit-prototype-grammar.mjs`

Run command:

```bash
node research/phase-0/experiments/audit-prototype-grammar.mjs
```

Key verified outputs (`EXPERIMENTALLY VERIFIED`):

1. **Metadata:** `name: "DataWeave"`, `scopeName: "source.dataweave"` (differs from ecosystem standard `source.data-weave`), `fileTypes: ["dwl", "dw"]`, `47` repository rules.
2. **Reference integrity:** `0` missing `#include` targets, `0` unused repository rules.
3. **Native JS `RegExp` compatibility:** `65` total regex patterns; **1 compile failure** under `/u` flag:
   - `repository.regex.match` uses an Oniguruma atomic group `(?>...)`, which fails in standard JavaScript `RegExp` (`Invalid group`).
   - Implication: Shiki's `@shikijs/engine-javascript` requires either rewriting the pattern without `(?>...)` or relying on Shiki's `oniguruma-to-es` transpilation.
4. **Confirmed prototype lexical defects:**
   - Contains `interpolation-simple` (`$var`), which is **not** valid DataWeave 2.0 string interpolation (DW 2.0 requires `$(...)`).
   - `keyword-control` includes DataWeave 1.0 conditional keyword `unless` and deprecated `using` alongside DW 2.3+ `update`.
   - `var-directive`, `fun-directive`, and `type-directive` all use `"end": "\\r?$"`, truncating multiline declarations after line 1.
   - `separator` (`---`) matches `"---"` and `"--- // comment"`, but **fails** on `"--- /* comment */"`, `"--- {}"`, `"--- \"hello\""`, and `"--- payload"`.
   - `date` literal rule fails on time literals with timezone offsets (e.g., `|09:30:00.123-05:00|`).
   - `regex` vs division ambiguity: using a non-atomic JS approximation of `repository.regex.match`, `"a / b / c"` falsely matches `"/ b /"` and `"10 / 2 + 6 / 3"` falsely matches `"/ 2 + 6 /"`.

## Experiments NOT Executed (Blocked by Sandbox Network Isolation)

The following experiments require downloading npm packages or cloning external repositories and should be executed as Pre-Phase-1 Gate tasks once network access is authorized:

1. Clone and inspect `mulesoft/data-weave-tmLanguage` HEAD (`DataWeave.YAML-tmLanguage`, `DataWeave.tmLanguage`, license file, commit log, open issues, and test suite).
2. Inspect `PrismJS/prism` `components/prism-dataweave.js` line-by-line for coverage of DW 2.0–2.x constructs.
3. Run `vscode-textmate` + `vscode-oniguruma` tokenization tests against both `mulesoft/data-weave-tmLanguage` and the local prototype grammar using a shared fixture corpus.
4. Verify Shiki (`createHighlighter` and `createHighlighterCore`) with both `@shikijs/engine-oniguruma` and `@shikijs/engine-javascript` in Node and browser bundles.
5. Verify VS Code Extension Development Host rendering of fenced Markdown blocks (` ```dataweave `, ` ```dw `, ` ```dwl `) with and without a Markdown injection grammar.
6. Verify Obsidian Reading View vs Live Preview / Source Mode behavior for ` ```dataweave `, ` ```dw `, and ` ```dwl ` on a current Obsidian build.
