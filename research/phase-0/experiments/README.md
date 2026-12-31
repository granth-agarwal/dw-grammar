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

## Phase 0.1 Experiments Inventory (Executed 2026-12-31)

| Path | Purpose | Exact Versions | Status |
| --- | --- | --- | --- |
| [upstream-grammar/data-weave-tmLanguage](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/upstream-grammar/data-weave-tmLanguage) | Cloned `mulesoft/data-weave-tmLanguage` pinned at `279d3962e0bef35b11d2a0eaec438b48cd36afa1` (`2026-08-03`) | git HEAD `279d396` | Cloned & audited |
| [upstream-grammar/DataWeave-pre-oct2025.YAML-tmLanguage](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/upstream-grammar/DataWeave-pre-oct2025.YAML-tmLanguage) | Pre-simplification 830-line snapshot exported from `d91ad42^` | `d91ad42^` | Exported & tested |
| [tokenizer/run-comparison.mjs](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/tokenizer/run-comparison.mjs) | 67-assertion comparative tokenization + perf test across `prototype`, `upstreamHead`, `upstreamPre2025` | `vscode-textmate@9.4.1`, `vscode-oniguruma@2.0.1`, `js-yaml` | Executed ([results.json](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/tokenizer/results.json)) |
| [shiki/run-shiki-exp.mjs](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/shiki/run-shiki-exp.mjs) | Dual-engine (`oniguruma-wasm`, `javascript-strict`, `javascript-forgiving`), 3-alias, dark/light theme Shiki test | `shiki@4.8.3`, `js-yaml` | Executed ([results.json](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/shiki/results.json)) |
| [vscode/marketplace-metadata.json](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/vscode/marketplace-metadata.json) | Captured public `Microsoft.VisualStudio.Code.Manifest` metadata & Open VSX search results | Gallery API (2026-12-31) | Captured |
| [vscode/markdown-qa-sample.md](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/vscode/markdown-qa-sample.md) | Manual GUI QA fixture for testing VS Code Markdown fences with/without injection | N/A | Ready for Milestone 3 QA |

## Remaining Manual / Future Checks

1. Verify bare `"$x"` strings in DW 2.0 using `mulesoft/data-weave-cli` runtime oracle (MuleSoft grammar test suite contains `"$x"` despite docs requiring `$(...)`).
2. Execute VS Code / VSCodium / Cursor / Windsurf GUI checklist ([16-vscode-feasibility.md](file:///Users/granth/code/dw-grammar/research/phase-0/16-vscode-feasibility.md)) — Markdown injection A/B test & ACB v2.13.4 coexistence test.
3. Evaluate Obsidian Reading View (`prism-dataweave` inclusion) and *Shiki Highlighter* community plugin bridge (deferred to v2).
