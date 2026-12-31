# 06 — Architecture Validation & Decision Records (ADRs)

> **Date:** 2026-12-30  
> Evaluates the proposed grammar-first monorepo architecture critically and records key decisions as ADRs.

## Architectural Layers (Strict Separation)

1. **Canonical grammar source:** ONE source-of-truth TextMate grammar (inside `packages/grammar`).
2. **Generated distribution artifacts:** Validated `dataweave.tmLanguage.json` (plus optional plist export only if requested by an upstream consumer), synchronized automatically at build time — **never manually edited copies**.
3. **Native TextMate consumers:** VS Code, VSCodium, Cursor, Windsurf (plus existing GitHub Linguist & `@wooorm/starry-night` upstream).
4. **Thin adapter implementations:** Shiki package (`@dataweave-syntax/shiki`) exporting a typed `LanguageRegistration` object.
5. **Framework docs/examples (NO separate packages):** Astro, VitePress, `markdown-it`, `unified`/`remark`/`rehype`.
6. **Independent grammar ports (deferred v2+):** CodeMirror 6 / Obsidian Live Preview, highlight.js, Prism.js upstream PRs, Chroma/Rouge/Pygments.
7. **Shared behavioural test specifications:** Positive/negative `.dwl` fixtures + engine-independent expectation format (usable later by non-TextMate engines).

---

## ADR-001: Canonical Grammar Scope Name

- **Status:** Proposed (Requires Owner Approval — breaks prototype draft)
- **Context:** The original blueprint and existing local prototype use `source.dataweave`. However, `mulesoft/data-weave-tmLanguage`, GitHub Linguist (`languages.yml`), and `@wooorm/starry-night` all standardize on **`source.data-weave`**.
- **Considered alternatives:**
  1. `source.dataweave` (matches original blueprint).
  2. `source.data-weave` (matches existing ecosystem).
- **Recommended decision:** Adopt **`source.data-weave`**.
- **Supporting evidence:** `github-linguist/linguist` `lib/linguist/languages.yml` maps `DataWeave` to `tm_scope: source.data-weave`; `mulesoft/data-weave-tmLanguage` uses `source.data-weave`; `@wooorm/starry-night` exports `source.data-weave` (`VERIFIED`).
- **Consequences:** Seamless compatibility with GitHub Linguist, `starry-night`, existing MuleSoft tooling, and Markdown injection expectations. Any existing references to `source.dataweave` in the local draft must be renamed.
- **Reconsider if:** None likely; only if official MuleSoft/Linguist standards ever change.

## ADR-002: Canonical Grammar Format — TextMate JSON vs YAML vs Intermediate IR

- **Status:** Accepted for Phase 1
- **Context:** Need a maintainable single source of truth that works directly with VS Code and Shiki without introducing speculative compiler abstractions.
- **Considered alternatives:**
  1. Author directly in `dataweave.tmLanguage.json` (validated by JSON Schema).
  2. Author in YAML (`DataWeave.YAML-tmLanguage` or modular YAML) and compile to JSON at build time.
  3. Build a custom engine-independent intermediate representation (IR) compiling to TextMate, Prism, highlight.js, and Lezer.
- **Recommended decision:** **Option 1 (`dataweave.tmLanguage.json` directly)** if building clean-room, OR **Option 2 (YAML → generated JSON)** *only* if forking `mulesoft/data-weave-tmLanguage` verbatim to minimize merge diff noise with upstream. **Reject Option 3 (custom IR).**
- **Supporting evidence:**
  - TextMate, Prism, highlight.js, and Lezer have fundamentally different state models (line-oriented pushdown stack vs stateless/lookbehind regexes vs mode graphs vs LR parse trees). Auto-compiling a rich DW grammar across them is unrealistic and produces low-quality output.
  - Authoring JSON directly eliminates a build-time transpiler step when using a clean repo; keeping YAML makes sense only when tracking MuleSoft's YAML upstream.
- **Consequences:** Simple toolchain, zero custom DSL maintenance. Non-TextMate future targets remain honest independent ports verified by a shared behavioural fixture corpus.
- **Reconsider if:** Grammar exceeds ~1,500 lines and modularity/comments in JSON become painful — at that point, introduce a trivial YAML/TS builder generating `dataweave.tmLanguage.json` (never hand-edit generated output).

## ADR-003: Grammar Origin — Fork vs Clean-Room vs Upstream Dependency

- **Status:** Conditional (Pending Pre-Phase-1 Audit Gate)
- **Context:** `mulesoft/data-weave-tmLanguage` is MIT-licensed and official, but raw HEAD files/activity/regex complexity could not be inspected in the offline sandbox.
- **Considered alternatives:**
  1. Build from scratch.
  2. Fork `mulesoft/data-weave-tmLanguage` (MIT) and modernize to JSON.
  3. Consume `mulesoft/data-weave-tmLanguage` directly as a git submodule/dependency.
  4. Contribute upstream only.
- **Recommended decision:** **Option 2 (Fork MIT) conditionally**, validated by running the Phase 0 fixture suite against a local clone in Phase 1 Milestone 0. Fall back to Option 1 (clean-room, keeping `source.data-weave`) only if upstream fails quality/maintainability thresholds. Reject Option 3 (no npm package, XML plist output, unverified maintenance cadence).
- **Supporting evidence:** See [03-grammar-and-licensing.md](file:///Users/granth/code/dw-grammar/research/phase-0/03-grammar-and-licensing.md).
- **Consequences:** Avoids reinventing hard DW 2.x rules if upstream is already solid; preserves MIT attribution; retains full control over releases and JS-RegExp compatibility.
- **Reconsider if:** Milestone 0 audit shows `mulesoft/data-weave-tmLanguage` is severely outdated, broken, or relies on unmaintainable backtracking regexes.

## ADR-004: Regex Compatibility Target (Oniguruma + Shiki JS Engine)

- **Status:** Accepted for Phase 1
- **Context:** Shiki v1+ offers both `@shikijs/engine-oniguruma` (WASM) and `@shikijs/engine-javascript` (WASM-free, uses `oniguruma-to-es` transpilation). In our experiment, the local prototype grammar used `(?>...)`, which breaks native JS `RegExp`.
- **Considered alternatives:**
  1. Support Oniguruma WASM only.
  2. Write Oniguruma-valid regexes while avoiding unnecessary Oniguruma-only constructs (like atomic groups `(?>...)`), and test against **both** engines in CI.
- **Recommended decision:** **Option 2.**
- **Supporting evidence:** [audit-prototype-grammar.mjs](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/audit-prototype-grammar.mjs) proved 64/65 prototype patterns already compile under native JS `/u`; only 1 rule used `(?>...)`.
- **Consequences:** Consumers in edge/serverless/browser runtimes (Cloudflare Workers, Astro, VitePress) can use the WASM-free JS engine safely, while VS Code and Shiki Oniguruma remain 100% supported.
- **Reconsider if:** Solving division-vs-regex or nested interpolation strictly requires an Oniguruma-only feature that `oniguruma-to-es` cannot transpile — document that requirement explicitly and fall back to Oniguruma-only recommendation if unavoidable.

## ADR-005: Monorepo Structure & Minimal Package Count

- **Status:** Accepted for Phase 1
- **Context:** Need to distribute a reusable grammar, a Shiki adapter, and a VS Code/Open VSX extension without over-engineering.
- **Considered alternatives:**
  1. Single monolithic package containing grammar + Shiki + VS Code extension.
  2. Minimal **3-package pnpm workspace** (`grammar`, `shiki`, `vscode`).
  3. Large multi-package monorepo with separate Astro, VitePress, remark, markdown-it, and Obsidian packages.
- **Recommended decision:** **Option 2 (3-package pnpm workspace)** + `docs/examples/` for Astro, VitePress, markdown-it, and unified/remark/rehype recipes.
- **Supporting evidence:** The workspace is already initialized with `pnpm-workspace.yaml` and `packages/{grammar,shiki,vscode}`. Astro, VitePress, markdown-it, and rehype require zero extra runtime code beyond passing the Shiki package's export (`VERIFIED`).
- **Consequences:** Clean dependency boundaries (Shiki users don't pull VS Code tooling; VS Code extension stays tiny), zero redundant wrapper packages.
- **Reconsider if:** A framework requires non-trivial runtime logic (e.g., an Obsidian CM6 plugin in v2 → add `packages/obsidian` then).

## ADR-006: VS Code Markdown Fenced-Block Integration

- **Status:** Accepted for Phase 1
- **Context:** Original blueprint asked whether Markdown highlighting requires an explicit injection grammar.
- **Considered alternatives:**
  1. Rely only on `contributes.languages[].aliases`.
  2. Add a small, dedicated `text.html.markdown` injection grammar covering `dataweave`, `dw`, and `dwl`.
- **Recommended decision:** **Option 2 (explicit injection grammar).**
- **Supporting evidence:** VS Code's built-in `markdown` grammar does NOT automatically bind arbitrary extension language aliases to fenced code blocks; Microsoft's official pattern uses `injectTo: ["text.html.markdown"]` + `injectionSelector: "L:text.html.markdown"` + `embeddedLanguages` (`VERIFIED`).
- **Consequences:** Fenced blocks ` ```dataweave `, ` ```dw `, and ` ```dwl ` highlight properly in VS Code, VSCodium, Cursor, and Windsurf Markdown previews and editors. Must test alongside official ACB extension to ensure no conflicts.
- **Reconsider if:** VS Code core ever changes fenced-block lookup to resolve dynamically from `contributes.languages[].aliases`.

## ADR-007: Cross-Engine Parity via Shared Behavioural Fixtures

- **Status:** Accepted for Phase 1
- **Context:** Future targets (Prism, highlight.js, CodeMirror 6) cannot match TextMate scope names or exact token boundaries.
- **Considered alternatives:**
  1. Enforce identical TextMate scope strings across all engines.
  2. Maintain a shared fixture corpus (`fixtures/`) with **coarse semantic role expectations** (comment, string, interpolation, keyword, operator, selector, number, temporal, regex, type, key, identifier) plus engine-specific snapshot tests for TextMate.
- **Recommended decision:** **Option 2.**
- **Supporting evidence:** Semantic equivalence catches real regressions (e.g., `"a / b / c"` tokenized as regex instead of division) without brittle coupling to engine internals.
- **Consequences:** Slightly more test harness setup in Phase 1, dramatically better long-term maintainability when adding v2 engines.
- **Reconsider if:** No non-TextMate engines are ever added (cost is still minimal).
