# Phase 0.2 — Implementation Gates & Acceptance Criteria

## 1. Pre-Phase-1 Cleanup Gate (Before First Commit!)

- [ ] **G-01 (F-01):** Add `research/phase-0/experiments/upstream-grammar/data-weave-tmLanguage/` to `.gitignore` and confirm `git status` shows no embedded gitlink.
- [ ] **G-02 (Owner approval):** Approve refined ADR-003 (`prototype` clean JSON base + selective MIT ports with `PROVENANCE.md`).
- [ ] **G-03 (Owner approval):** Confirm VS Code publisher name and initial language ID candidate (`data-weave` vs `dataweave`) to test in Milestone 3 Test D.

## 2. Test-First Implementation Sequence (Phase 1)

**Rule:** Do **not** edit the production grammar until the baseline validation & tokenization harness is in place!

1. **Step 1 — Baseline Harness & Supported Syntax Contract (`packages/grammar`):**
   - Rename scope contract to `source.data-weave`, update root `package.json` filter to `@dataweave-syntax/grammar`.
   - Move/curate `fixtures/dw20/`, `fixtures/dw23/`, `fixtures/edge-cases/`, and `expectations/*.expect.json`.
   - Install devDeps (`vitest`, `vscode-textmate`, `vscode-oniguruma`, `vscode-tmgrammar-test`, JSON schema validator).
   - Port the unbiased assertions from [audit-tokenizer.mjs](file:///Users/granth/code/dw-grammar/research/phase-0/audit/experiments/audit-tokenizer.mjs) (all-occurrence checks, strict scopes, negative cases, warmed median/p95 perf checks).
   - Record **explicit supported syntax contract** (mandatory vs best-effort vs unsupported).
2. **Step 2 — Targeted Grammar Fixes (One Regression Test Per Fix):**
   - Rename `scopeName` to `source.data-weave`.
   - Fix `separator` (`---`, `--- //`, `--- /* */`, `--- {}`, reject `a---b`).
   - Fix `date` (strict ISO-8601 incl. `|09:30:00.123-05:00|`, no collision with union `|`).
   - Port/tune `regex` vs division lookahead heuristic (pass `a / b / c`, `10 / 2 + 6 / 3`, `a/b/c`, `/foo/`, `/a\/b/`, `payload.price / payload.qty`, plus test `/foo/ match` and `10 / 2 / (3 + 4)`!).
   - Add DW 2.3–2.5+ tokens (`internal`, `private`, `<~`, `???`, `annotation`, `from`, `update`).
   - Port tagged template strings (`` SQL`SELECT ... $(1)` ``).
   - Improve multiline `var`/`fun`/`type` directive scoping (fix F-07).
   - Check bare `"$x"` strings against `mulesoft/data-weave-cli` (resolve F-08) before finalizing string interpolation rule.
   - Write `PROVENANCE.md` and `THIRD_PARTY_NOTICES.md`.
3. **Step 3 — Shiki Adapter (`packages/shiki`):**
   - Build typed ESM export (`dataweave`, aliases `dw`, `dwl`).
   - Port [audit-shiki.mjs](file:///Users/granth/code/dw-grammar/research/phase-0/audit/experiments/audit-shiki.mjs) checks into CI: **0 token/scope/color diffs** between `oniguruma-wasm` and `javascript-strict` (`forgiving: false`), identical alias output, safe HTML escaping, dark/light themes, real scope checks on regex/division/interpolation/dates/comments.
   - Add verified `docs/examples/` snippets for Astro, VitePress, `markdown-it`, and `unified`/`remark`/`rehype`.
4. **Step 4 — VS Code / Open VSX Extension (`packages/vscode`):**
   - Build-time sync script copying `dataweave.tmLanguage.json` and `language-configuration.json` (+ CI freshness check).
   - Author `.vscodeignore` and `"files"` allowlists.
   - Run the improved manual QA checklist below **before** Marketplace/Open VSX publish.

## 3. Package-Level Acceptance Criteria

- **`@dataweave-syntax/grammar`:** Valid JSON Schema, `0` missing `#include`s, `0` unused rules, `scopeName === "source.data-weave"`, **100% pass on mandatory supported-syntax-contract assertions**, warmed 1,000-line median < 50 ms & pathological lines < 25 ms, `LICENSE` + `THIRD_PARTY_NOTICES.md` + `PROVENANCE.md` included, `"files"` allowlist excludes tests/research.
- **`@dataweave-syntax/shiki`:** Exports valid typed `LanguageRegistration` (`name: "dataweave"`, `scopeName: "source.data-weave"`, `aliases: ["dw", "dwl"]`), **0 diffs** between Oniguruma & strict JS engine, verified HTML escaping, self-contained JSON (no runtime YAML/fs dep), `"files"` allowlist clean.
- **`packages/vscode`:** `.vsix` packages cleanly with `@vscode/vsce package --no-dependencies`, contains synced grammar + notices + `.vscodeignore` (zero `research/` or `node_modules/`), passes Test A–E manual QA checklist below.

## 4. Improved VS Code Manual QA Checklist (Milestone 3)

- [ ] **Test A (No Injection Baseline):** Open [markdown-qa-sample.md](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/vscode/markdown-qa-sample.md) **without** `injectTo` grammar; record exact behavior for ```` ```dataweave ````, ```` ```dw ````, ```` ```dwl ````, and `~~~dw` in both Editor & Preview.
- [ ] **Test B (With Injection):** Enable `dataweave.markdown.injection.json` matching `(dataweave|dwl|dw)` and trailing info strings (e.g., ```` ```dw title="example.dwl" ````); verify Editor & Preview highlight multiline comments, nested interpolation, regex, division, and dates.
- [ ] **Test C (Standalone `.dwl` + Themes):** Inspect scopes via `Developer: Inspect Editor Tokens and Scopes` in **Dark Modern**, **Light Modern**, and **High Contrast**.
- [ ] **Test D (ACB v2.13.4 Coexistence):** Install `salesforce.mule-dx-data-weave-client` alongside dev build. Test both `.dwl` opening (default language ID, LSP autocomplete/hover still working) and Markdown fences. Record exact conflict/merge behavior before finalizing `contributes.languages[].id`.
- [ ] **Test E (Editor Forks):** Install `.vsix` into **VSCodium** (and **Cursor** / **Windsurf** if available); confirm `.dwl` + Markdown fences match VS Code.
- [ ] **Test F (Published Tarball / VSIX Dry-Run):** Inspect `npm pack --dry-run` on `grammar` & `shiki` and `unzip -l *.vsix` on `vscode` to confirm zero leaked research artifacts and present license notices.
