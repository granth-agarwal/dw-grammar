# 11 — Phase 1 Implementation Roadmap

> **Status:** Ready to execute once Owner approves Decisions in [README.md](file:///Users/granth/code/dw-grammar/research/phase-0/README.md) (especially ADR-001 `source.data-weave`, naming/slug, and Milestone 0 authorization).  
> **Scope discipline:** This roadmap targets **v1 only** (`grammar`, `shiki`, `vscode` + framework docs snippets).

## Recommended Repository Structure (v1)

```text
dw-grammar/  (rename repo to dataweave-syntax if desired)
├── .github/workflows/
│   ├── ci.yml                 # validate, test (dual Shiki engine), build, VSIX dry-run
│   └── release.yml            # tag-triggered npm + Marketplace + Open VSX + GitHub Release
├── docs/
│   └── examples/
│       ├── astro/             # astro.config.mjs snippet (no wrapper package)
│       ├── vitepress/         # .vitepress/config.ts snippet
│       ├── markdown-it/       # @shikijs/markdown-it/core snippet
│       └── rehype/            # @shikijs/rehype/core snippet
├── fixtures/
│   ├── dw20/                  # Valid DataWeave 2.0 scripts
│   ├── dw23/                  # DW 2.3+ scripts (e.g., update operator)
│   ├── edge-cases/            # Unterminated, malformed, false-positive keys, perf-stress
│   └── expectations/          # Engine-independent *.expect.json assertions
├── packages/
│   ├── grammar/               # @dataweave-syntax/grammar (zero runtime deps)
│   │   ├── dataweave.tmLanguage.json  (canonical OR generated from YAML — NEVER duplicate)
│   │   ├── language-configuration.json
│   │   ├── schema/            # JSON Schema for TextMate validation
│   │   ├── scripts/           # validate.mjs (refs, unused rules, regex compile)
│   │   ├── test/              # vscode-tmgrammar-test files + Vitest suite
│   │   ├── LICENSE
│   │   └── THIRD_PARTY_NOTICES.md
│   ├── shiki/                 # @dataweave-syntax/shiki (zero heavy runtime deps)
│   │   ├── src/index.ts       # Exports typed LanguageRegistration (`dataweave`, `dw`, `dwl`)
│   │   ├── test/              # Both @shikijs/engine-oniguruma & @shikijs/engine-javascript tests
│   │   └── package.json
│   └── vscode/                # Pure declarative VS Code / Open VSX extension (no runtime JS)
│       ├── syntaxes/
│       │   ├── dataweave.tmLanguage.json     (BUILD ARTIFACT synced from packages/grammar)
│       │   └── dataweave.markdown.injection.json
│       ├── scripts/           # sync-grammar.mjs
│       ├── test/              # Injection regex tests + manual Dev Host checklist
│       ├── language-configuration.json
│       ├── package.json
│       ├── LICENSE
│       └── THIRD_PARTY_NOTICES.md
├── package.json
├── pnpm-workspace.yaml
└── THIRD_PARTY_NOTICES.md
```

---

## Ordered Milestones

### Milestone 0 — Pre-Phase-1 Verification Gate (`COMPLETE` in Phase 0.1!)

- **Completed 2026-12-31.** All core checks resolved:
  1. `mulesoft/data-weave-tmLanguage` cloned & pinned at **`279d396`** (`2026-08-03`) + `d91ad42^` (`830` lines); MIT + `ThirdPartyNotices.txt` verified.
  2. Comparative `vscode-textmate@9.4.1` + `vscode-oniguruma@2.0.1` tests completed (`prototype` 59/67, `upstreamHead` 48/67, `upstreamPre2025` 59/67).
  3. Live `shiki@4.8.3` dual-engine tests passed 100% (including strict JS engine).
  4. Public manifests inspected for `salesforce.mule-dx-data-weave-client` v2.13.4 (`id: "data-weave"`, `source.data-weave`, no injection) and `carlosxfelipe.dataweave-syntax` v0.0.1 (`id: "dataweave"`, `source.dataweave`, no injection).
  5. Live npm availability verified (404 / unclaimed) for `@dataweave-syntax/grammar`, `@dataweave-syntax/shiki`, and `dataweave-syntax`.
- **Remaining minor checks (carry into Milestones 1–3):**
  - Run `mulesoft/data-weave-cli` oracle on positive fixtures (including verifying bare `"$x"` strings in DW 2.0!).
  - Perform VS Code GUI A/B Markdown injection test & ACB coexistence check (Milestone 3 checklist in [16-vscode-feasibility.md](file:///Users/granth/code/dw-grammar/research/phase-0/16-vscode-feasibility.md)).
  - Test Obsidian Reading View & *Shiki Highlighter* bridge later (deferred to v2).

### Milestone 1 — Canonical Grammar & Validation Harness (`packages/grammar`)

- **Effort:** 2–5 days (lower end if forking clean MuleSoft grammar; higher end if clean-room rewrite)
- **Dependencies:** Milestone 0, ADR-001 (`source.data-weave`).
- **Concrete tasks:**
  1. Initialize git repository (note: workspace currently has **no `.git` directory**!) and configure `.gitignore`, root `LICENSE` (MIT), `THIRD_PARTY_NOTICES.md`.
  2. Clean up `fixtures/` into `dw20/`, `dw23/`, `edge-cases/`, and `expectations/`:
     - Remove invalid DW 2.0 `simple: "hi $greeting"` and DW 1.0 `unless` from positive `dw20/` fixtures.
     - Move `update` operator examples to `dw23/`.
     - Optionally validate positive fixtures with `mulesoft/data-weave-cli`.
  3. Synthesize canonical `dataweave.tmLanguage.json` (`scopeName: "source.data-weave"`) per **ADR-003** in [17-final-architecture-decisions.md](file:///Users/granth/code/dw-grammar/research/phase-0/17-final-architecture-decisions.md): preserve `prototype` scope hierarchy, port `upstreamPre2025` (`d91ad42^`) division-vs-regex + tagged template strings (`` SQL`...` ``), add `upstreamHead` (`279d396`) DW 2.3–2.5+ additions (`internal`, `private`, `<~`, `???`, `annotation`, `update`, `from`), add strict ISO-8601 date/time/period regex (incl. time-with-offset), fix `--- /* comment */` / `--- {}` / `input ... // trailing`, and preserve **both** MuleSoft `LICENSE.txt` and `ThirdPartyNotices.txt`.
  4. Write clean Oniguruma regexes without artificially banning Oniguruma features like `(?>...)` (ADR-004); validate against Oniguruma **AND** Shiki's JS engine (`forgiving: false`).
  5. Add `language-configuration.json` (comments `//` and `/* */`, bracket pairs, auto-closing quotes/pipes).
  6. Add JSON Schema validation + reference/unused-rule checker + `vscode-tmgrammar-test` suite + Vitest perf/ReDoS test (1,000-line file + pathological inputs).
- **Outputs:** Validated `packages/grammar/dataweave.tmLanguage.json`, `language-configuration.json`, passing test suite.
- **Acceptance criteria:** All v1 acceptance criteria #1–#4 and #6 from [07-testing-strategy.md](file:///Users/granth/code/dw-grammar/research/phase-0/07-testing-strategy.md) pass.

### Milestone 2 — Shiki Adapter (`packages/shiki`) & Framework Docs Recipes

- **Effort:** 1–2 days
- **Dependencies:** Milestone 1.
- **Concrete tasks:**
  1. Configure TypeScript ESM build (`tsc`/`tsup`) exporting typed `dataweaveLanguage` (`name: "dataweave"`, `scopeName: "source.data-weave"`, `aliases: ["dw", "dwl"]`).
  2. Verify exact Shiki major version `LanguageRegistration` type signature (check `name` vs `id`).
  3. Write Vitest integration tests covering:
     - `createHighlighter` + `codeToHtml` / `codeToTokens` for `dataweave`, `dw`, and `dwl`.
     - **Both** `@shikijs/engine-oniguruma` and `@shikijs/engine-javascript` (explicitly document any caveat if JS engine requires `forgiving: true`).
     - Shared `fixtures/expectations/*.expect.json` semantic assertions.
  4. Add minimal verified recipes under `docs/examples/` for Astro, VitePress, `markdown-it` (`@shikijs/markdown-it/core`), and `unified`/`remark`/`rehype` (`@shikijs/rehype/core`).
- **Outputs:** `@dataweave-syntax/shiki` package + passing dual-engine tests + 4 verified framework recipes.
- **Acceptance criteria:** Acceptance criteria #5 from [07-testing-strategy.md](file:///Users/granth/code/dw-grammar/research/phase-0/07-testing-strategy.md) passes; smoke tests succeed in Astro/VitePress configs.

### Milestone 3 — VS Code / Open VSX Extension (`packages/vscode`)

- **Effort:** 1.5–2.5 days
- **Dependencies:** Milestone 1; Milestone 0 ACB conflict findings.
- **Concrete tasks:**
  1. Write `scripts/sync-grammar.mjs` copying `packages/grammar/dataweave.tmLanguage.json` and `language-configuration.json` into `packages/vscode/` (fail CI if stale).
  2. Author `syntaxes/dataweave.markdown.injection.json` (`injectionSelector: "L:text.html.markdown"`, `injectTo: ["text.html.markdown"]`, `embeddedLanguages`) matching ```` ``` ```` and `~~~` fences for `dataweave`, `dw`, and `dwl` (including optional trailing info strings).
  3. Configure `package.json` (`contributes.languages`, `contributes.grammars`, distinctive extension slug & display name avoiding confusion with `carlosxfelipe.dataweave-syntax` and official ACB).
  4. Add Vitest unit tests verifying alias consistency across `grammar`, `shiki`, and `vscode`, plus injection regex edge cases.
  5. **Manual verification (Extension Development Host):**
     - Open `.dwl` sample files in **Dark Modern** and **Light Modern** themes; inspect tokens via `Developer: Inspect Editor Tokens and Scopes`.
     - Open a `.md` file with ` ```dataweave `, ` ```dw `, ` ```dwl `, and `~~~dw` fences in both editor and Markdown Preview.
     - Test side-by-side installation with `salesforce.mule-dx-data-weave-client` (confirm behavior & document recommendation).
     - Install packaged `.vsix` in VSCodium (and Cursor/Windsurf if available).
- **Outputs:** Pure declarative `.vsix` artifact, passing automated + manual checklists.
- **Acceptance criteria:** Acceptance criteria #7–#9 from [07-testing-strategy.md](file:///Users/granth/code/dw-grammar/research/phase-0/07-testing-strategy.md) pass.

### Milestone 4 — CI/CD, Documentation & v1.0.0 Release

- **Effort:** 1 day
- **Dependencies:** Milestones 1–3; owner publisher accounts/tokens.
- **Concrete tasks:**
  1. Add `.github/workflows/ci.yml` (`pnpm validate`, `pnpm test`, `pnpm build`, `@vscode/vsce package --no-dependencies`).
  2. Add `.github/workflows/release.yml` for tag-triggered publishing (npm with `--provenance`, VS Code Marketplace, Open VSX, GitHub Release `.vsix`).
  3. Write clear root `README.md` with honest compatibility matrix (distinguishing v1 vs v2 vs unsupported), positioning vs official ACB extension, and credits/MIT notices.
  4. Publish `v0.1.0` beta first, validate real-world install in a fresh project, then tag `v1.0.0`.
- **Outputs:** Live packages on npm, VS Code Marketplace, Open VSX, GitHub Releases.
- **Acceptance criteria:** Clean fresh-machine install & render works for Shiki + VS Code + VSCodium.

---

## Total Estimated Effort (v1)

**6–11 engineering days** (assuming Milestone 0 recommends forking a healthy `mulesoft/data-weave-tmLanguage`; add ~2–3 days if clean-room rewrite is required).

## Explicit v1 Exclusions (Do NOT Implement in Phase 1)

- Language Server Protocol (LSP), semantic tokens, autocomplete, diagnostics, formatting, live preview, debugger, or script execution.
- Separate npm wrapper packages for Astro, VitePress, `markdown-it`, or `unified`/`remark`/`rehype` (docs recipes only).
- Prism.js fork/adapter (already exists upstream; PR for `dw`/`dwl` aliases is optional post-v1).
- highlight.js grammar (`highlightjs-dataweave` deferred to v2+).
- Obsidian plugin / CodeMirror 6 / Lezer grammar (deferred to v2 after Reading View runtime audit).
- Hugo / Chroma, Jekyll / Rouge, Sphinx / Pygments lexers (deferred).
- GitHub Linguist grammar replacement (already supported upstream; alias/bump PR optional post-v1).
- Notion / Confluence integrations (restricted platforms).
- Custom engine-independent grammar IR / auto-transpiler.
- Changesets monorepo release tooling (unnecessary for 3 lockstep packages).
