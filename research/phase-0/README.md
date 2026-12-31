# `dataweave-syntax` — Phase 0 Research & Feasibility

> **Phase 0 Status:** `PARTIALLY COMPLETE` (sandbox blocks direct network inspection of raw external repo files & runtime installs; Milestone 0 closes those exact gaps)  
> **Feasibility Verdict:** **`CONDITIONAL GO`**  
> **Date:** 2026-12-30

## Executive Summary

`dataweave-syntax` **is technically feasible, legally distributable under MIT, and fills a genuine (though niche) competitive gap** — **provided** it corrects three critical assumptions from the original project blueprint:

1. **Scope name mismatch:** The blueprint proposed `source.dataweave`, but the established ecosystem standard (MuleSoft `data-weave-tmLanguage`, GitHub Linguist, `@wooorm/starry-night`) is **`source.data-weave`**. Adopt `source.data-weave`.
2. **Existing support is stronger than assumed:**
   - **GitHub Linguist** already supports `.dwl` and `source.data-weave`.
   - **MuleSoft** already publishes an **MIT-licensed** grammar (`mulesoft/data-weave-tmLanguage`).
   - **Prism.js** already ships `prism-dataweave.js` (MIT, identifier `dataweave`, missing `dw`/`dwl` aliases).
   - **`@wooorm/starry-night`** already bundles `source.data-weave`.
   - **VS Code Marketplace** already has the official proprietary extension (`salesforce.mule-dx-data-weave-client`, 86,149 installs) plus community MIT extension `carlosxfelipe.dataweave-syntax` v0.0.1.
3. **Where the real unmet gap lives:** **Shiki** (zero built-in DataWeave support → affects Astro, VitePress, `markdown-it`, `unified`/`rehype`), **npm distribution of a modern JSON TextMate grammar**, **VS Code Markdown fenced-block injection** (`dataweave`, `dw`, `dwl`), and **Open VSX / VSCodium** (no official MuleSoft extension).

Additionally, an isolated experiment against the **existing local workspace prototype** (`packages/grammar/dataweave.tmLanguage.json` and `fixtures/sample.dwl`) confirmed concrete lexical and DW 2.0 correctness defects that must NOT carry into production (see [experiments/README.md](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/README.md)).

## Recommended Grammar Strategy

**Conditional Hybrid: Fork MIT `mulesoft/data-weave-tmLanguage` (+ optional upstream PRs), NOT blind clean-room rewrite and NOT raw git-submodule dependency.**

- **Before writing production rules (Milestone 0):** Clone `mulesoft/data-weave-tmLanguage` locally and run the Phase 0 fixture suite against it.
  - Fork & modernize to `dataweave.tmLanguage.json` (preserving MIT notice & copyright) if it passes quality/maintainability checks.
  - Build clean-room (still using `source.data-weave`) only if upstream fails quality thresholds.
- **Never** extract anything from the proprietary `salesforce.mule-dx-data-weave-client` VSIX.

## Recommended Architecture (v1)

Minimal **3-package pnpm workspace** (already scaffolded in this repo) + documentation recipes:

- `packages/grammar` (`@dataweave-syntax/grammar`) — ONE canonical TextMate grammar (`source.data-weave`), zero runtime deps, JSON Schema + `vscode-tmgrammar-test` + perf tests.
- `packages/shiki` (`@dataweave-syntax/shiki`) — Thin typed `LanguageRegistration` (`dataweave`, `dw`, `dwl`), tested against **both** `@shikijs/engine-oniguruma` and `@shikijs/engine-javascript`.
- `packages/vscode` — Pure declarative VS Code & Open VSX extension (zero runtime JS), build-synced grammar + explicit `text.html.markdown` **injection grammar** for `dataweave`/`dw`/`dwl` fences.
- `docs/examples/` — Copy-paste recipes for **Astro, VitePress, `markdown-it`, and `unified`/`remark`/`rehype`** (no extra wrapper packages needed!).
- Deferred to v2+: Obsidian (Reading View runtime check first; Live Preview/Source Mode requires CM6!), `highlight.js`, Prism alias PR, Chroma/Rouge/Pygments, Linguist alias/bump PRs.

## Critical Risks & Open Questions

1. **R-02 (High — Milestone 0 Gate):** Raw HEAD contents, commit activity, and regex complexity of `mulesoft/data-weave-tmLanguage` remain unverified due to sandbox network isolation.
2. **R-03 (High — Approval):** Switching canonical `scopeName` from `source.dataweave` → `source.data-weave` (ADR-001).
3. **R-04 (High):** Exact `language.id` & conflict behavior when co-installed with official `salesforce.mule-dx-data-weave-client` (86k installs), plus distinct VS Code Marketplace slug vs `carlosxfelipe.dataweave-syntax`.
4. **R-05 / R-08 (Medium):** Division-vs-regex ambiguity (`"a / b / c"`), multiline directives, nested `$(...)` interpolation, and Oniguruma-only `(?>...)` breaking native JS `RegExp`.
5. **Obsidian Reading View (`UNVERIFIED`):** Confirm whether Obsidian's compiled Prism bundle actually includes `prism-dataweave`.

## Decisions Requiring Owner Approval

1. **Approve ADR-001:** Change canonical scope from `source.dataweave` to **`source.data-weave`**.
2. **Approve Milestone 0:** Authorize cloning `mulesoft/data-weave-tmLanguage` & installing devDependencies outside the offline sandbox to finalize Fork vs Clean-Room (ADR-003).
3. **Confirm naming:** npm scope (`@dataweave-syntax/*` vs `@dw-grammar/*`) and a distinct VS Code Marketplace / Open VSX publisher + extension slug (avoiding `dataweave-syntax` slug confusion with `carlosxfelipe.dataweave-syntax`).
4. **Confirm v1 scope lock:** Confirm keeping Obsidian, highlight.js, Prism, Chroma, Rouge, and Pygments out of v1.

## Phase 0 Deliverables Index

| Document | Purpose |
| --- | --- |
| [01-ecosystem-audit.md](file:///Users/granth/code/dw-grammar/research/phase-0/01-ecosystem-audit.md) | Comparative audit of all existing DataWeave grammars, extensions, LSP/CLI, highlighters, and registries |
| [02-official-tooling.md](file:///Users/granth/code/dw-grammar/research/phase-0/02-official-tooling.md) | Official MuleSoft / Salesforce extension evaluation, licensing, conflicts, and IDE boundary |
| [03-grammar-and-licensing.md](file:///Users/granth/code/dw-grammar/research/phase-0/03-grammar-and-licensing.md) | Candidate evaluation, MIT attribution rules, 4-strategy comparison, and conditional recommendation |
| [04-language-specification.md](file:///Users/granth/code/dw-grammar/research/phase-0/04-language-specification.md) | DataWeave 2.0–2.x lexical construct inventory, DW 1.0/2.3 corrections, and top 8 ambiguities |
| [05-compatibility-matrix.md](file:///Users/granth/code/dw-grammar/research/phase-0/05-compatibility-matrix.md) | Verified ecosystem compatibility matrix (v1, v2, future, restricted, unverified) |
| [06-architecture-decisions.md](file:///Users/granth/code/dw-grammar/research/phase-0/06-architecture-decisions.md) | 7 Architecture Decision Records (ADR-001 through ADR-007) |
| [07-testing-strategy.md](file:///Users/granth/code/dw-grammar/research/phase-0/07-testing-strategy.md) | Multi-line state, tooling stack, shared fixture spec, perf/ReDoS plan, and v1 acceptance criteria |
| [08-packaging-and-distribution.md](file:///Users/granth/code/dw-grammar/research/phase-0/08-packaging-and-distribution.md) | pnpm setup, naming/availability checks, dep boundaries, publishing channels, and Shiki export |
| [09-competitive-analysis.md](file:///Users/granth/code/dw-grammar/research/phase-0/09-competitive-analysis.md) | Demonstrated vs speculative demand, positioning statement, and build-vs-upstream call |
| [10-risk-register.md](file:///Users/granth/code/dw-grammar/research/phase-0/10-risk-register.md) | 15-item risk register (R-01 to R-15) with severity, mitigations, and owner actions |
| [11-phase-1-roadmap.md](file:///Users/granth/code/dw-grammar/research/phase-0/11-phase-1-roadmap.md) | Actionable Milestone 0–4 plan (6–11 days), repo structure, checklists, and explicit exclusions |
| [12-sources.md](file:///Users/granth/code/dw-grammar/research/phase-0/12-sources.md) | Full source log, verification statuses, and documented disagreements |
| [experiments/README.md](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/README.md) | Isolated experiment results (`audit-prototype-grammar.mjs`) and offline-blocked follow-ups |

## Phase 1 Readiness

**Ready for Milestone 0 immediately after owner approval; NOT ready to skip directly to writing production grammar rules.** Completing Milestone 0 (0.5–1 day with network access) closes every remaining `UNVERIFIED` blocker without repeating Phase 0 research. No production code was modified during Phase 0.
