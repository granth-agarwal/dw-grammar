# 15 — Shiki v4.8.3 Feasibility Experiment

> **Date executed:** 2026-12-31  
> **Shiki version:** **`shiki@4.8.3`** (with `js-yaml` for loading upstream YAML grammars)  
> **Script:** [run-shiki-exp.mjs](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/shiki/run-shiki-exp.mjs)  
> **Raw output:** [results.json](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/shiki/results.json)

## Reproducible Command

```bash
node research/phase-0/experiments/shiki/run-shiki-exp.mjs
```

## Exact Test Matrix & Observed Results

Every candidate grammar was registered as `{ ...grammar, name: "dataweave", aliases: ["dw", "dwl"] }` and tested against a multiline DataWeave 2.0 sample (`/* Multi-line \n comment --- stays comment */`, MIME directive, `---`, nested interpolation, division, regex) across **3 engine configurations** and **2 themes (`github-dark`, `github-light`)**:

| Candidate | Engine | Status | Loaded Langs | `spanCount` (`dataweave` / `dw` / `dwl`) | Dark & Light Themes Distinct? | Multiline Comment Line 3 Color (`github-dark`) |
| --- | --- | --- | --- | --- | --- | --- |
| `prototype` (`source.dataweave`) | `oniguruma-wasm` | **PASS** | `["dataweave", "dw", "dwl"]` | `39 / 39 / 39` | Yes | `#6A737D` (comment) |
| `prototype` (`source.dataweave`) | `javascript-strict` (`forgiving: false`) | **PASS** | `["dataweave", "dw", "dwl"]` | `39 / 39 / 39` | Yes | `#6A737D` (comment) |
| `prototype` (`source.dataweave`) | `javascript-forgiving` (`forgiving: true`) | **PASS** | `["dataweave", "dw", "dwl"]` | `39 / 39 / 39` | Yes | `#6A737D` (comment) |
| `upstreamHead` (`source.data-weave`) | `oniguruma-wasm` | **PASS** | `["dataweave", "dw", "dwl"]` | `44 / 44 / 44` | Yes | `#6A737D` (comment) |
| `upstreamHead` (`source.data-weave`) | `javascript-strict` (`forgiving: false`) | **PASS** | `["dataweave", "dw", "dwl"]` | `44 / 44 / 44` | Yes | `#6A737D` (comment) |
| `upstreamHead` (`source.data-weave`) | `javascript-forgiving` (`forgiving: true`) | **PASS** | `["dataweave", "dw", "dwl"]` | `44 / 44 / 44` | Yes | `#6A737D` (comment) |
| `upstreamPre2025` (`source.data-weave`) | `oniguruma-wasm` | **PASS** | `["dataweave", "dw", "dwl"]` | `46 / 46 / 46` | Yes | `#6A737D` (comment) |
| `upstreamPre2025` (`source.data-weave`) | `javascript-strict` (`forgiving: false`) | **PASS** | `["dataweave", "dw", "dwl"]` | `46 / 46 / 46` | Yes | `#6A737D` (comment) |
| `upstreamPre2025` (`source.data-weave`) | `javascript-forgiving` (`forgiving: true`) | **PASS** | `["dataweave", "dw", "dwl"]` | `46 / 46 / 46` | Yes | `#6A737D` (comment) |

## Key Correction to Phase 0 Finding on Oniguruma `(?>...)`

In Phase 0, running `new RegExp(pattern, "u")` directly flagged `prototype`'s atomic group `(?>...)` as a native JS `RegExp` compile failure. **Shiki's actual JavaScript regex engine (`createJavaScriptRegexEngine({ forgiving: false })` via `oniguruma-to-es`) compiled and executed BOTH `(?>...)` (prototype) AND POSIX classes `[[:alpha:]]` / `[[:alnum:]]` (upstream) with ZERO errors and identical token/span counts to WASM Oniguruma!**

Therefore:
- **Do NOT artificially ban valid Oniguruma constructs** like `(?>...)` from the canonical TextMate grammar just to satisfy raw `new RegExp()`.
- Evaluate regexes against the **actual engines consumers run**: native Oniguruma (`vscode-oniguruma`), Shiki Oniguruma engine, and Shiki JavaScript regex engine (`forgiving: false`).
- Keep raw JS `RegExp` compatibility and future port compatibility tracked separately as non-blocking notes.

## Grammar Loading & Packaging Recommendation for `@dataweave-syntax/shiki`

- **Use workspace dependency on `@dataweave-syntax/grammar`** during development (`"@dataweave-syntax/grammar": "workspace:*"`), and **inline/copy or import the generated `dataweave.tmLanguage.json`** so `@dataweave-syntax/shiki` works cleanly for external npm consumers with minimal dependencies (no YAML parser needed at runtime, no filesystem access at runtime!).
- Export both:
  - `dataweave` (`LanguageRegistration` with `name: "dataweave"`, `scopeName: "source.data-weave"`, `aliases: ["dw", "dwl"]`)
  - Optional alias helper or direct `createHighlighter({ langs: [dataweave] })` usage (works in Node, browser, Cloudflare Workers, Astro, VitePress, `@shikijs/markdown-it/core`, and `@shikijs/rehype/core`).
- Notice **Shiki v4.8.3** (latest on npm as of 2026-12-31) accepts `name: "dataweave"` directly alongside `aliases: ["dw", "dwl"]` and registers all three in `highlighter.getLoadedLanguages()`.
- **Verified npm package availability (2026-12-31):** `@dataweave-syntax/grammar` (404 / unclaimed), `@dataweave-syntax/shiki` (404 / unclaimed), `dataweave-syntax` (404 / unclaimed).
