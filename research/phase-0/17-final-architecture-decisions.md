# 17 — Final Architecture Decisions (Post Phase 0.1 Verification)

> **Date:** 2026-12-31  
> Supersedes provisional items in [06-architecture-decisions.md](file:///Users/granth/code/dw-grammar/research/phase-0/06-architecture-decisions.md) where Phase 0.1 experimental evidence resolved open questions.

## Summary of Approved & Verified Decisions

| ADR | Topic | Final Decision | Basis |
| --- | --- | --- | --- |
| **ADR-001** | Canonical `scopeName` | **`source.data-weave`** (Owner approved) | Matches `mulesoft/data-weave-tmLanguage`, `salesforce.mule-dx-data-weave-client`, GitHub Linguist, and `@wooorm/starry-night`. |
| **ADR-002** | Canonical Source Format | **JSON (`dataweave.tmLanguage.json`)** validated by schema; optional YAML only if tracking upstream diffs continuously | Zero runtime YAML parser needed; direct Shiki/VS Code consumption. |
| **ADR-003** | **Grammar Strategy** | **Fork & Modernize (Hybrid of MIT `mulesoft/data-weave-tmLanguage` + local prototype improvements)** — see detail below | Experimental tokenization (`vscode-textmate@9.4.1` + `vscode-oniguruma@2.0.1`) proved `upstreamHead` (`279d396`) regressed to **48/67** while `upstreamPre2025` (`d91ad42^`) and `prototype` both scored **59/67** with complementary strengths! |
| **ADR-004** | **Regex Compatibility** | **Target Oniguruma + Shiki's Oniguruma & JS engines** — do **NOT** restrict grammar to raw ES `RegExp` | Shiki v4.8.3 `createJavaScriptRegexEngine({ forgiving: false })` **PASSED 100%** on `(?>...)` (prototype) and POSIX classes (upstream)! |
| **ADR-005** | Monorepo & Dependencies | **Minimal 3-package pnpm workspace** (`@dataweave-syntax/grammar`, `@dataweave-syntax/shiki`, VS Code extension). **Prefer minimal deps** (not a dogmatic zero-dep ban) | Owner approved; npm names `@dataweave-syntax/grammar`, `@dataweave-syntax/shiki`, and `dataweave-syntax` verified available (404) on 2026-12-31. |
| **ADR-006** | VS Code Markdown Integration | **Verify Hypothesis in Milestone 3 GUI QA** (default plan: keep lightweight `text.html.markdown` injection grammar for `dataweave`, `dw`, `dwl`) | Verified neither ACB nor `carlosxfelipe` ships Markdown injection; GUI verification pending manual QA. |
| **ADR-007** | Cross-Engine Parity | **Shared fixture corpus + `*.expect.json` semantic assertions** | Verified practical in `run-comparison.mjs` across 3 grammars and 67 assertions. |
| **ADR-008** *(New)* | **VS Code Language ID Strategy** | **Use `id: "data-weave"` vs `id: "dataweave"` — Final decision pending Test D coexistence check** (recommended starting point: `id: "data-weave"` in Markdown injection targeting `source.data-weave`, test side-by-side behavior with ACB!) | Verified `salesforce.mule-dx-data-weave-client` uses `id: "data-weave"` + `source.data-weave`, whereas `carlosxfelipe.dataweave-syntax` uses `id: "dataweave"` + `source.dataweave`. Note extension IDs are publisher-qualified, so slug conflicts are branding-only, not technical ID collisions. |
| **ADR-009** *(New)* | **Obsidian Integration (Deferred)** | **Evaluate TextMate-to-CodeMirror bridges & *Shiki Highlighter* plugin before deciding on any independent CodeMirror 6 grammar** | Search confirmed community *Shiki Highlighter* plugin already brings Shiki/TextMate grammars to Obsidian Live Preview & Reading View; no conclusion made yet that an independent CM6 grammar is mandatory. |

## Detailed Justification for ADR-003 (Final Grammar Strategy)

Why **Fork & Modernize** (combining MIT `mulesoft/data-weave-tmLanguage` `d91ad42^` + `279d396` DW 2.5+ rules + `prototype`'s superior TextMate scope hierarchy) beats the alternatives:

1. **Licensing:** `mulesoft/data-weave-tmLanguage` (`LICENSE.txt` + `ThirdPartyNotices.txt`) is 100% permissively licensed (MIT + permissive `javascript.tmbundle` notice) — legally safe when notices are preserved.
2. **Do NOT fork `upstreamHead` (`279d396`) verbatim as the sole base:** It scored **48/67** (19 failures), missing string escapes, temporal literals, selectors (`.&`, `!`, `?`, `#`), implicit params (`$`/`$$`/`$$$`), negative scientific exponents, and swallowing `//` comments after MIME types (`application/xml // trailing`).
3. **Do NOT consume upstream as a dependency:** Upstream ships XML plist only, has no npm package, and deliberately stripped features in Oct 2025 (`d91ad42`, `b3d252d`) that standalone highlighters/Shiki consumers need.
4. **Do NOT build completely from scratch ignoring upstream:** `upstreamPre2025` (`d91ad42^`) **already solves** division-vs-regex (3/3!), tagged template strings (`` SQL`...` ``), escapes, selectors, and nested interpolation; `upstreamHead` contributes verified DW 2.3–2.5+ tokens (`internal`, `private`, `<~`, `???`, `annotation`, `update`); and MuleSoft's **34+ `.dwl` snapshot fixtures** provide immediate real-world test coverage!
5. **Recommended starting synthesis for Phase 1:**
   - Adopt **`source.data-weave`** and **`prototype`'s clean TextMate scope hierarchy** (or refactor `upstreamPre2025` scopes to match it — ~2–3 days total effort).
   - Port **`upstreamPre2025`'s working division-vs-regex rules** and **tagged template strings** (`` SQL`...` ``).
   - Add **`upstreamHead`'s DW 2.3–2.5+ additions** (`internal`, `private`, `<~`, `???`, `annotation`, `update`, `from`).
   - Add **strict ISO-8601 date/time/period regex** (avoiding the loose `\|.*\|` collision that caused MuleSoft commit `b3d252d`!), including time-with-offset (`|09:30:00.123-05:00|`).
   - Fix `--- /* comment */`, `--- {}`, bare `$price` (after confirming with `data-weave-cli` whether DW 2.0 runtime accepts bare `$x`!), `input ... // trailing`, and `%dw 2.0` numeric scope.
   - Preserve **MuleSoft `LICENSE.txt` AND full `ThirdPartyNotices.txt`** in all artifacts.
   - Track future upstream contributions (e.g., filing PRs back to `mulesoft/data-weave-tmLanguage` if they want improvements outside ACB's semantic-token setup) without blocking our releases.
