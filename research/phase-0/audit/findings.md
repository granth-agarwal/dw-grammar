# Phase 0.2 — Audit Findings Log

> Severity scale: **CRITICAL** (legal, safety, or fundamental correctness), **HIGH** (must resolve before affected implementation milestone), **MEDIUM** (resolve during implementation), **LOW** (optional improvement).

| ID | Severity | Status | Affected Area | Summary | Blocks Phase 1? |
| --- | --- | --- | --- | --- | --- |
| **F-01** | **HIGH** | `VERIFIED` | `.gitignore` & `research/phase-0/experiments/upstream-grammar/data-weave-tmLanguage/` | Untracked nested Git repository not ignored by root `.gitignore` | **Yes** (cleanup/ignore before committing) |
| **F-02** | **HIGH** | `VERIFIED` | `14-comparative-tokenization-results.md`, `experiments/tokenizer/run-comparison.mjs` | Test harness flaws (`indexOf` first-match bias, overly broad `storage.type` selector pass, unfair `???` failure, missing `not(true)`/`a---b`/literal-union checks) masked `upstreamPre2025` defects | **Yes** (build unbiased test harness first in Milestone 1) |
| **F-03** | **HIGH** | `VERIFIED` | `17-final-architecture-decisions.md` (ADR-003), `11-phase-1-roadmap.md` | Wholesale rule reuse from `upstreamPre2025` risks importing `variable.object.member.dw` scope leak, `not` → `invalid`, `input` comment swallowing, invalid `while` keyword, and loose date rule | **Yes** (refine strategy to prototype-base + selective rule ports) |
| **F-04** | **HIGH** | `VERIFIED` | `packages/grammar/dataweave.tmLanguage.json` (`separator`, `date`, `regex`, DW 2.x) | Verified defects in `prototype`: `--- /* comment */` & `--- {}` fail, `\|09:30:00.123-05:00\|` fails, `a / b / c` & `10 / 2 + 6 / 3` match regex, missing `internal` & `<~` | Resolve during Milestone 1 |
| **F-05** | **MEDIUM** | `VERIFIED` | `14-comparative-tokenization-results.md` & `run-comparison.mjs` | Single-shot un-warmed timing overstated tokenization latency by ~35–60% | No |
| **F-06** | **MEDIUM** | `VERIFIED` | `15-shiki-feasibility.md` & `experiments/shiki/run-shiki-exp.mjs` | Shiki test only checked `spanCount`/line color — did NOT verify token-by-token engine equivalence, HTML escaping, or regex/date scopes *(independently verified PASS in Phase 0.2!)* | No (now verified; keep strict assertions in CI) |
| **F-07** | **MEDIUM** | `VERIFIED` | `packages/grammar/dataweave.tmLanguage.json` (`var`/`fun`/`type` directives) | `end: "\\r?$"` truncates `meta.directive.{var,fun,type}` at line 1 (visual fallback works via `#expression`, but meta scopes break on multiline declarations) | Resolve during Milestone 1 |
| **F-08** | **MEDIUM** | `UNVERIFIED` | DW 2.0 bare `"$var"` string interpolation | MuleSoft's own `tests/cases/string-interpolation.dwl` includes `"$x"`, conflicting with docs saying `$(...)` is required; runtime oracle (`data-weave-cli`) not run | Resolve before finalizing string interpolation contract |
| **F-09** | **MEDIUM** | `VERIFIED` | `16-vscode-feasibility.md` (ADR-006, ADR-008) | Neither Markdown injection A/B test nor `salesforce.mule-dx-data-weave-client` coexistence has been GUI-verified | Blocks VS Code v1 release (not Milestone 1!) |
| **F-10** | **MEDIUM** | `VERIFIED` | `licensing-review.md` / `THIRD_PARTY_NOTICES.md` | No per-rule provenance ledger yet documenting exact source SHA, original rule, license, and local edits | Resolve when porting any upstream rule |
| **F-11** | **LOW** | `VERIFIED` | `research/phase-0/01-ecosystem-audit.md`, `14-comparative-tokenization-results.md` | `carlosxfelipe/dataweave-syntax-extension` raw grammar rules were not inspected (only manifest metadata) | No |
| **F-12** | **LOW** | `VERIFIED` | `package.json`, `.gitignore` | Root `package.json` still references `@dw-grammar/grammar` while approved npm namespace is `@dataweave-syntax/*` | Resolve in Milestone 1 scaffolding |

---

## Detailed Finding Notes

### F-01 — Untracked Nested Git Repository (`HIGH`)
- **Evidence:** `git status -uall` reports untracked `research/phase-0/experiments/upstream-grammar/data-weave-tmLanguage/`. Root `.gitignore` only ignores `node_modules/`, `dist/`, `*.log`, `.DS_Store`, `coverage/`.
- **Explanation:** Committing with `git add .` would create an embedded gitlink pointing to a local clone with no `.gitmodules`.
- **Recommended correction:** Add `research/phase-0/experiments/upstream-grammar/data-weave-tmLanguage/` (or `**/data-weave-tmLanguage/`) to `.gitignore` before any git commit.

### F-02 — Comparative Tokenizer Harness Bias & Blind Spots (`HIGH`)
- **Evidence:** Direct inspection of [run-comparison.mjs](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/tokenizer/run-comparison.mjs) lines 144–219 and independent re-run in [audit-tokenizer.mjs](file:///Users/granth/code/dw-grammar/research/phase-0/audit/experiments/audit-tokenizer.mjs).
- **Specific defects found:**
  1. `line.indexOf(needle)` only checked the **first** `/` in `a / b / c` and `10 / 2 + 6 / 3`, and only the **first** `$(` in nested interpolation.
  2. `09-selectors` allowed `storage.type` as a selector pass, masking `upstreamHead`'s poor scope choice.
  3. `16-update-and-dw2x` penalized `upstreamPre2025` for scoping `???` as `constant.language.undefined.dw` (a defensible semantic scope).
  4. Missing adversarial tests: literal union types (`type Role = "admin" | "editor"` — the exact case behind MuleSoft commit `b3d252d`), no-space division (`a/b/c`), escaped backslash before closing quote (`"path\\" + 42`), escaped `\$` vs `\\$` before `$(...)`, `not(true)`, `a---b`, and `output application/json // comment`.
- **Recommended correction:** Adopt `audit-tokenizer.mjs` patterns (all-occurrence checks, strict vs semantic scopes, negative tests) for Milestone 1's test suite.

### F-03 — `upstreamPre2025` Contains Structural Scope & Keyword Defects (`HIGH`)
- **Evidence:** Direct source inspection of [DataWeave-pre-oct2025.YAML-tmLanguage](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/upstream-grammar/DataWeave-pre-oct2025.YAML-tmLanguage) and token dumps in [reproducibility.md](file:///Users/granth/code/dw-grammar/research/phase-0/audit/reproducibility.md).
- **Confirmed defects:**
  - `variable.object.member.dw` wraps the **entire** object property value expression (e.g., `ratio: 10 / 2 + 6 / 3` leaves `variable.object.member.dw` active across `10`, `/`, `2`, `+`, `6`, `/`, `3`).
  - `match: \b(not)\b` → `name: invalid` when not followed by whitespace (fails `not(true)`!).
  - `keywords` contains invalid DW keyword `while`, duplicate `for`, duplicate `!=|!=`.
  - `input-directive` matches `([^{\n\s])` char-by-char and consumes `// in comment` as `string.mime.dw`.
  - `%dw 2.0` scopes version number as `comment.dw`.
  - `a---b` matches `keyword.operator.body-marker.dw`.
  - Date rule scopes `-`, `:`, `.`, `P`, `Y`, `M` as `constant.character.escape.dw`.
- **Recommended correction:** Do **not** fork `upstreamPre2025` wholesale. Use `prototype`'s cleaner JSON & scope hierarchy as the base and selectively port only verified isolated rules (division-vs-regex lookahead heuristic, tagged templates, DW 2.3–2.5+ keywords/operators).

### F-04 — Confirmed `prototype` Defects (`HIGH` for Milestone 1)
- **Evidence:** Both Antigravity's `run-comparison.mjs` and our independent `audit-tokenizer.mjs` confirm:
  - Spaced division (`a / b / c`, `10 / 2 + 6 / 3`) falsely matches `string.regexp.dataweave`.
  - `--- /* inline block */` and `--- {}` fail `separator` rule (split into `--` + `-`).
  - `|09:30:00.123-05:00|` fails `date` rule (missing timezone offset on time branch).
  - Missing `internal` (`storage.modifier`) and `<~` (`keyword.operator`).
  - `scopeName` is `source.dataweave` instead of approved `source.data-weave`.
- **Recommended correction:** Fix all of these during Milestone 1 with targeted regression tests before shipping v1.

### F-05 — Single-Shot Timing Methodology (`MEDIUM`)
- **Evidence:** Compare Antigravity single-shot (`44.58 / 23.52 / 37.29 ms`; repro `49.93 / 24.33 / 37.94 ms`) vs warmed 25-run medians (`28.13 / 17.82 / 33.75 ms`, p95 `28.47 / 17.96 / 34.29 ms`).
- **Recommended correction:** Always exclude WASM init, run warm-ups, and report median/p95 in future perf tests.

### F-06 — Shiki Test Depth Gap (`MEDIUM` — Closed by Audit)
- **Evidence:** `experiments/shiki/run-shiki-exp.mjs` checked only `spanCount`, background CSS presence, dark/light inequality, and line 2 color. Phase 0.2's [audit-shiki.mjs](file:///Users/granth/code/dw-grammar/research/phase-0/audit/experiments/audit-shiki.mjs) independently confirmed **0 token/scope/color diffs** between `oniguruma-wasm` and `javascript-strict` (`forgiving: false`) across all 3 grammars, identical alias HTML (`dataweave`, `dw`, `dwl`), and safe HTML escaping (`&#x3C;`, `&#x26;`).
- **Recommended correction:** Port the stricter token-equivalence + HTML-escaping assertions into `packages/shiki/test/` in Milestone 2.

### F-07 — Single-Line Directive End Anchors (`MEDIUM`)
- **Evidence:** `prototype` uses `"end": "\\r?$"` on `var-directive`, `fun-directive`, `type-directive`, `output-directive`, `input-directive`, `import-directive`.
- **Recommended correction:** Either use match-based header starters (so multiline bodies don't lose `meta.directive.*` or falsely re-enter directive headers) or verify multiline scopes explicitly in Milestone 1 tests.

### F-08 — Unresolved Bare `"$var"` String Interpolation Contract (`MEDIUM`)
- **Evidence:** MuleSoft's own `data-weave-tmLanguage/tests/cases/string-interpolation.dwl` includes `'$x'`, `"$x"`, `` `$x` ``, conflicting with published DW 2.0 documentation stating `$(...)` is required.
- **Recommended correction:** Run a 5-line check with `mulesoft/data-weave-cli` (owner-approved local check) before deciding whether bare `$x` in strings should be plain string text or interpolation. Until verified, **keep bare `$x` out of mandatory DW 2.0 positive assertions** (treat as documented open item).

### F-09 — VS Code GUI Verification Still Pending (`MEDIUM`)
- **Evidence:** No GUI Extension Development Host test has been executed for Markdown injection (`dataweave`, `dw`, `dwl`, `~~~dw`) or coexistence with `salesforce.mule-dx-data-weave-client` v2.13.4.
- **Recommended correction:** Keep all Markdown injection and coexistence claims labeled *hypothesis / pending manual QA* until Milestone 3 checklist passes.

### F-10 — Missing Per-Rule Provenance Ledger (`MEDIUM`)
- **Evidence:** `THIRD_PARTY_NOTICES.md` design is noted, but no per-rule mapping exists yet.
- **Recommended correction:** Add `PROVENANCE.md` in `packages/grammar/` using the template in [licensing-review.md](file:///Users/granth/code/dw-grammar/research/phase-0/audit/licensing-review.md).

### F-11 — `carlosxfelipe.dataweave-syntax` Raw Grammar Uninspected (`LOW`)
- **Evidence:** Only public VS Code Marketplace manifest metadata was fetched.
- **Explanation:** Does not materially affect our decision given `v0.0.1`, 149 installs, `source.dataweave`, and no `dw` alias or Markdown injection.

### F-12 — Stale Package Namespace in Root `package.json` (`LOW`)
- **Evidence:** Root `package.json` script `validate` references `@dw-grammar/grammar`, while owner approved `@dataweave-syntax`.
- **Recommended correction:** Update during Milestone 1 scaffolding.
