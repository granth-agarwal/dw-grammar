# Phase 0.2 — Architecture, Strategy & Packaging Review

## 1. Re-evaluating the 5 Grammar Strategies (Post-Audit)

| Strategy | Correctness Baseline | Scope Quality | Maintenance | Provenance / Licensing | Verdict |
| --- | --- | --- | --- | --- | --- |
| **1. Modernize `prototype` + selective MIT ports (REFINED!)** | **48 / 53 (90.6%)** | **Best** | **Lowest** (clean JSON, ~700 lines) | Clean (owner code + small `PROVENANCE.md` table) | **RECOMMENDED** |
| **2. Fork `upstreamPre2025` (`d91ad42^`) wholesale** | 41 / 53 (77.4%) | Medium (`variable.object.member` leak!) | Medium–High (YAML→JSON, fix `not`, `input`, `%dw`, `while`, date scopes) | MIT + 3rd-party notices | Rejected as wholesale base |
| **3. Fork `upstreamHead` (`279d396`) wholesale** | 33 / 53 (62.3%) | Poor | High (must rebuild missing escapes, selectors, dates, scopes, regex) | MIT + 3rd-party notices | Rejected |
| **4. Clean-room from scratch (ignoring `prototype`)** | 0% (restart) | Good | High | Cleanest | Unnecessary reinvention |
| **5. Upstream-only PRs** | Blocked on MuleSoft Oct 2025 simplification goals | N/A | External bottleneck | MIT | Good *secondary* channel later, not v1 path |

**Why Strategy #1 corrects Antigravity's ADR-003 phrasing:** Antigravity framed it as "fork MuleSoft + borrow prototype scopes." Our unbiased audit showed **`prototype` already outscores both upstream snapshots (`48/53` vs `41/53` vs `33/53`) with cleaner scope hierarchy and zero scope leaks**! Therefore, **build on `prototype` as the base** and **selectively port** only the isolated MIT-licensed upstream rules that fix real gaps (`regex` lookahead, tagged templates, DW 2.3–2.5+ keywords, optional `#regexp` sub-scopes).

## 2. VS Code Integration Audit (Confirmed vs Hypothesis vs Pending GUI)

| Aspect | Classification | Notes |
| --- | --- | --- |
| `salesforce.mule-dx-data-weave-client` v2.13.4 uses `id: "data-weave"`, `source.data-weave`, `.dwl`, no Markdown injection | **Confirmed** | Direct public manifest read |
| `carlosxfelipe.dataweave-syntax` v0.0.1 uses `id: "dataweave"`, `source.dataweave`, `.dwl`, no `dw`, no injection | **Confirmed** | Direct public manifest read |
| Publisher-qualified extension IDs prevent hard ID collision | **Confirmed** | VS Code architecture |
| Explicit `text.html.markdown` injection grammar needed for `dataweave`/`dw`/`dwl` fences | **Documentation-supported hypothesis** | Must run Test A/B in GUI before claiming verified |
| Coexistence behavior between our extension and ACB v2.13.4 (`id: "data-weave"` vs `id: "dataweave"`) | **Pending manual GUI QA** | Must run Test D before v1 Marketplace publish |
| Cursor / Windsurf / VSCodium runtime behavior | **Pending manual GUI QA** | Must run Test E with packaged `.vsix` |

## 3. Repository & Packaging Audit

- **Single canonical grammar:** Verified design — `packages/grammar/dataweave.tmLanguage.json` is the sole edited grammar; `packages/vscode/syntaxes/` receives a build-synced copy (verified fresh in CI via `git diff --exit-code` or generated before packaging).
- **Minimal Shiki package:** `@dataweave-syntax/shiki` should depend on `@dataweave-syntax/grammar` via `workspace:*` during development and bundle/export the generated JSON directly at publish time so npm consumers don't need YAML parsers or filesystem access. Minimum recommended Shiki version: **Shiki `>=1.0.0`** (with primary CI testing on **current `shiki@4.x`**, noting v4.8.3 was directly verified — verify v1/v2/v3 type compat ONLY if advertising support for older majors; otherwise state **Shiki `^4.0.0` verified, v1+ expected via `LanguageRegistration`**).
- **Prevent leaking research artifacts:**
  - Add `"files": [...]` allowlist to **every** published `package.json` (`grammar`, `shiki`) and `.vscodeignore` to `packages/vscode` so `research/`, `fixtures/`, and test scripts are never published.
  - **Fix `.gitignore` immediately (Finding F-01):** ignore `research/phase-0/experiments/upstream-grammar/data-weave-tmLanguage/` so the nested `.git/` repo cannot be committed.
- **Root `package.json`:** Update `@dw-grammar/grammar` script reference to `@dataweave-syntax/grammar` during Milestone 1 scaffolding.
- **Keep dependencies minimal** (not a dogmatic zero-dep ban).
