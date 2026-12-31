# 03 — Grammar Reuse and Licensing Analysis

> **Accessed:** 2026-12-30

## 1. Credible Reusable Grammar Candidates

| Candidate | Format | Scope Name | License | Reuse Legal? | Key Technical Assessment |
| --- | --- | --- | --- | --- | --- |
| **`mulesoft/data-weave-tmLanguage`** | YAML source (`DataWeave.YAML-tmLanguage`) compiled to XML plist (`DataWeave.tmLanguage`) | `source.data-weave` | **MIT** (`VERIFIED`) | **Yes** — retain copyright notice & MIT license text | Authoritative MuleSoft origin; already feeds GitHub Linguist & `@wooorm/starry-night`. Known commits cover infix notation, `private`, `internal`, date regexes. **Exact HEAD regex complexity, DW 2.3–2.13 coverage, Oniguruma features, and test suite quality are `UNVERIFIED` pending local clone.** |
| **`carlosxfelipe/dataweave-syntax-extension`** | VS Code extension (`v0.0.1`) | `UNVERIFIED` | **MIT** (`VERIFIED` via Marketplace listing) | **Yes** (if repo confirms MIT `LICENSE` file) | Lightweight `.dwl` highlighting extension. Very early `0.0.1` version; raw grammar structure, scope naming, and license file text are `UNVERIFIED`. |
| **`DataWeave Studio` (VS Code Marketplace)** | Full VS Code workbench extension | `UNVERIFIED` | MIT (per Marketplace listing; `UNVERIFIED` repo `LICENSE`) | Likely yes if confirmed in repo | Bundles DW 2.13 + Java 17; likely contains a grammar or semantic tokens. Unverified whether its TextMate grammar is original or derived from `mulesoft/data-weave-tmLanguage`. |
| **Workspace local prototype** (`packages/grammar/dataweave.tmLanguage.json`) | TextMate JSON (`641` lines, `47` rules) | `source.dataweave` (non-standard!) | Unspecified (project owner draft) | Owner's code | Experimentally audited in [audit-prototype-grammar.mjs](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/audit-prototype-grammar.mjs). **Not production-ready**: contains DW 1.0 `unless`, invalid DW 2.0 `$var` interpolation, single-line directive truncation (`\r?$`), broken division-vs-regex matching (`"a / b / c"` → `"/ b /"`), missing time-with-offset literal branch, and Oniguruma-only `(?>...)` group. |
| **`PrismJS/prism` (`prism-dataweave.js`)** | PrismJS regex object | N/A (not TextMate) | **MIT** (`VERIFIED`) | Legal, **not** technically suitable as TextMate source | Useful later as a parity comparison or upstream PR target (e.g., adding `dw`/`dwl` aliases). Cannot drive VS Code or Shiki directly. |
| **Proprietary ACB extension (`salesforce.mule-dx-data-weave-client`)** | Packaged VSIX | `UNVERIFIED` | **Proprietary (Salesforce MSA)** | **NO — Do not extract or redistribute** | Legally blocked. |

## 2. Licensing Rules & Attribution Requirements

- **MIT License** (applies to `mulesoft/data-weave-tmLanguage` and `carlosxfelipe.dataweave-syntax`):
  - Permits commercial use, modification, distribution, and sublicensing.
  - **Requires** preservation of the original copyright notice and permission notice in all copies or substantial portions of the software.
  - If forked or vendored, include a `THIRD_PARTY_NOTICES.md` / `LICENSE.mulesoft-data-weave-tmLanguage` file and preserve attribution in published npm packages and VSIX artifacts.
- **Ambiguous / Unverified licenses:**
  - Do NOT copy code from any repository whose `LICENSE` file has not been directly inspected in full (e.g., `DataWeave Studio` or `Weaver Playground` before checking their exact repo license).
- **Recommended license for `dataweave-syntax`:** **MIT** (matches MuleSoft's grammar, Shiki, VS Code ecosystem, PrismJS, and GitHub Linguist).

## 3. Comparison of Four Grammar Strategies

| Criterion | 1. Build from Scratch (JSON/YAML) | 2. Fork `mulesoft/data-weave-tmLanguage` (MIT) | 3. Consume as Upstream Dependency | 4. Contribute Upstream + Thin Adapters |
| --- | --- | --- | --- | --- |
| **Development effort** | High (must handle every DW 2.x edge case, infix, selectors, namespaces, dates, regexes) | **Low–Medium** (audit, convert YAML→JSON, fix bugs, add tests) | Low (if consumable) | Medium (depends on PR review velocity) |
| **Maintenance burden** | High (sole owner of all language updates) | Medium (we own our fork, can cherry-pick upstream) | Low initially, **high when broken** (blocked on upstream) | Low long-term **if** upstream is active |
| **Licensing risk** | Low (clean-room MIT) | **Low** (explicit MIT, preserve notice) | Low (MIT) | Low (MIT) |
| **Upstream dependency risk** | None | Low (self-contained) | **High** (`mulesoft/data-weave-tmLanguage` has no npm release & unverified maintenance cadence!) | **High** (PRs may sit unmerged if repo is stale) |
| **Long-term flexibility** | **Highest** (clean JSON schema, JS-RegExp compatibility, Shiki metadata) | **High** (can refactor YAML→JSON or modernize rules) | Low (cannot easily adjust scope names, JS regex compatibility, or DW 2.13 features) | Medium (constrained by upstream preferences) |
| **Ecosystem compatibility** | Full (must match `source.data-weave` scope!) | **Full** (already uses `source.data-weave`!) | Poor (XML plist format, no npm package, no Shiki export) | Good if upstream accepts JSON/modernization |
| **Ability to fix DW edge cases** | Full | Full | Poor | Slow / uncertain |
| **Independent package distribution** | Excellent | Excellent | Poor (requires bundling git submodule at build time) | Depends on upstream |

## 4. Recommended Strategy (Conditional on Pre-Phase-1 Audit)

**Recommended Strategy: Hybrid of #2 (Fork MIT `mulesoft/data-weave-tmLanguage`) + #4 (Upstream PRs where valuable).**

**Do NOT blindly adopt Strategy #1 (build from scratch) without first inspecting `mulesoft/data-weave-tmLanguage`**, and **do NOT adopt Strategy #3 (raw upstream dependency)** because `mulesoft/data-weave-tmLanguage` is not published on npm and ships XML plist output.

### Decision Gate (Execute at start of Phase 1 / Milestone 0)

Clone `mulesoft/data-weave-tmLanguage` locally and run the shared Phase 0 fixture suite against it:

- **If** `mulesoft/data-weave-tmLanguage` passes ≥ 80% of core DW 2.0–2.x fixtures, has clean maintainable YAML rules, and uses standard TextMate scopes → **Fork it (preserving MIT license & copyright), adopt `source.data-weave`, modernize build output to `dataweave.tmLanguage.json`, fix verified bugs, and optionally submit bug fixes back upstream.**
- **If** `mulesoft/data-weave-tmLanguage` is deeply broken, unmaintained, or relies on unmaintainable/backtracking Oniguruma regexes → **Build a clean-room modular grammar (still using `source.data-weave` for ecosystem compatibility)**, using the local workspace prototype only as a rough checklist after fixing its verified defects.

In **either** path:
- **Standardize `scopeName` on `source.data-weave`** (NOT `source.dataweave`) to remain compatible with GitHub Linguist, `@wooorm/starry-night`, and MuleSoft's historical grammar.
- **Maintain ONE canonical source grammar** and generate all distribution artifacts from it.
