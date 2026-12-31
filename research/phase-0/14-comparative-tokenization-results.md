# 14 — Comparative Tokenization Results

> **Date executed:** 2026-12-31  
> **Engine:** `vscode-textmate@9.4.1` + `vscode-oniguruma@2.0.1` (exact VS Code tokenization engine, WASM Oniguruma)  
> **Script:** [run-comparison.mjs](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/tokenizer/run-comparison.mjs)  
> **Raw output:** [results.json](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/tokenizer/results.json)  
> **Multi-line state:** Preserved (`ruleStack` threaded sequentially across every line).

## Reproducible Command

```bash
node research/phase-0/experiments/tokenizer/run-comparison.mjs
```

## Candidates Evaluated

1. **`prototype`** — Local workspace draft ([dataweave.tmLanguage.json](file:///Users/granth/code/dw-grammar/packages/grammar/dataweave.tmLanguage.json), 641 lines, `source.dataweave`)
2. **`upstreamHead`** — Pinned `mulesoft/data-weave-tmLanguage` HEAD `279d396` (152 lines, `source.data-weave`)
3. **`upstreamPre2025`** — Pinned `mulesoft/data-weave-tmLanguage` `d91ad42^` (830 lines, `source.data-weave`)

*(Note: `carlosxfelipe/dataweave-syntax-extension` was not included in the tokenization run because its repo was not cloned in this step; its public manifest confirms v0.0.1 uses `source.dataweave` and lacks `dw` alias and Markdown injection.)*

## Summary Scorecard (67 Assertions Across 18 Categories)

| Metric | `prototype` | `upstreamHead` (`279d396`) | `upstreamPre2025` (`d91ad42^`) |
| --- | --- | --- | --- |
| **Scope Name** | `source.dataweave` (non-standard) | `source.data-weave` | `source.data-weave` |
| **Passed** | **59 / 67 (88.1%)** | 48 / 67 (71.6%) | **59 / 67 (88.1%)** |
| **Failed** | **8** | **19** | **8** |
| **1,000-line fixture time** | 44.58 ms | **23.52 ms** | 37.29 ms |
| **Pathological 80-slash line** | 1.27 ms | **0.09 ms** | 3.51 ms |
| **Pathological 5,000-char unclosed string** | 0.78 ms | **0.25 ms** | 4.04 ms |
| **Shiki Oniguruma WASM** | PASS | PASS | PASS |
| **Shiki JS RegExp (strict)** | PASS | PASS | PASS |

*(No catastrophic backtracking observed in any candidate under these inputs.)*

## Exact Failures by Grammar

### `prototype` — 8 Failures

| Case | Needle | Observed Problem |
| --- | --- | --- |
| `03-body-separator-variants` | `---` (`--- /* inline block */`) | Split into `--` (`keyword.operator`) + `-` (`arithmetic`) |
| `03-body-separator-variants` | `---` (`--- {}`) | Split into `--` + `-` |
| `08-nested-interpolation` | `$price` | False-positive `meta.interpolation` (non-DW 2.0 bare `$var` rule) |
| `12-date-time-period-vs-union` | `\|09:30:00.123-05:00\|` | Unmatched time-with-offset branch; split into union `\|`, numbers, `:`, `-` |
| `14-division-vs-regex` | `/` (`a / b / c`) | False-positive `string.regexp.dataweave` |
| `14-division-vs-regex` | `/` (`10 / 2 + 6 / 3`) | False-positive `string.regexp.dataweave` |
| `16-update-and-dw2x` | `internal` | Scoped as `variable.other` (missing DW 2.x modifier) |
| `16-update-and-dw2x` | `<~` | Split into `<` + unscoped `~` (missing DW 2.5+ metadata operator) |

### `upstreamHead` (`279d396`) — 19 Failures

| Case | Needle | Observed Problem |
| --- | --- | --- |
| `02-directives-mime` | `application/xml` | `/xml` matched `string.regexp.dw`! |
| `02-directives-mime` | `// trailing` | Comment swallowed by `\/.*\/` regex rule! |
| `05-nested-functions-generics` | `outer`, `inner` (2 failures) | Collapsed to `entity.name.variable.dw` (no `entity.name.function`) |
| `07-strings-and-escapes` | `q` (`'single \'q\''`) | Escaped quote prematurely closed string; `q` leaked as variable |
| `08-nested-interpolation` | `$price` | False-positive bare `$var` interpolation |
| `09-selectors` | `.&`, `!`, `?` (3 failures) | Missing selector rules (unscoped) |
| `10-namespaces` | `#` (`soap#Envelope`) | Unscoped |
| `11-lambdas-implicit-params` | `$`, `$$`, `$$$` (3 failures) | Unscoped |
| `12-date-time-period-vs-union` | `\|2023-05-01\|`, `\|09:30:00.123-05:00\|`, `\|P1Y2M\|` (3 failures) | Temporal literals removed in `b3d252d`; split into numbers/identifiers |
| `14-division-vs-regex` | `/` (`a / b / c`, `10 / 2 + 6 / 3`) (2 failures) | False-positive `string.regexp.dw` |
| `17-numbers-scientific` | `1.5e-3` | Split into `1.5e`, `-`, `3` |

### `upstreamPre2025` (`d91ad42^`) — 8 Failures

| Case | Needle | Observed Problem |
| --- | --- | --- |
| `01-header-version` | `2.0` | Scoped as `meta.directive.version.dw comment.dw` (unusual scope) |
| `02-directives-mime` | `// trailing` | Swallowed into `meta.directive.ns.dw string.mime.dw` |
| `08-nested-interpolation` | `$price` | False-positive bare `$var` interpolation |
| `16-update-and-dw2x` | `internal` | Scoped as `variable.other.dw` (predates Apr 2026) |
| `16-update-and-dw2x` | `<~` | Unscoped `<` and `~` (predates DW 2.5+) |
| `16-update-and-dw2x` | `???` | Scoped as `constant.language.undefined.dw` instead of `keyword.operator` (acceptable semantics; test expected operator) |
| `16-update-and-dw2x` | `update` | Unscoped (predates DW 2.3+ update support) |
| `16-update-and-dw2x` | `case` | Scoped as `variable.object.member.dw` inside `update { ... }` |

## Qualitative Assessment & Modernization Effort

| Criterion | `prototype` | `upstreamHead` (`279d396`) | `upstreamPre2025` (`d91ad42^`) |
| --- | --- | --- | --- |
| **Scope naming quality** | **Best** (standard TextMate hierarchy: `keyword.declaration.*`, `entity.name.function/type/variable`, `support.function/type`, `constant.other.datetime`) | Poor (overuses `storage.type.dw` & `entity.name.variable.dw`) | Good (standard scopes, minor oddities like `2.0` as `comment.dw`) |
| **Regex / division handling** | Needs fix (`a / b / c`) | Broken (`\/.*\/` even swallows MIME + `//` comments!) | **Best** (3/3 division passed!) |
| **Tagged template strings** | Missing | Missing | **Supported** (`` SQL`...` ``) |
| **DW 2.3–2.5+ (`update`, `<~`, `internal`, `private`, `???`)** | Partial (`update`, `private`, `???` yes; `internal`, `<~` no) | **Complete** | Missing |
| **Estimated modernization effort** | **Low–Medium (~2–3 days)** (fix 8 defects, rename scope to `source.data-weave`, borrow tagged templates & DW 2.5+ rules from upstream) | High (~5–7 days; must rebuild escapes, selectors, dates, scopes, regex heuristic) | **Medium (~3–4 days)** (fix `input` comment leak, `%dw 2.0` scope, strict ISO-8601 date regex, add DW 2.3–2.5+ keywords, fix bare `$var`, port YAML → JSON) |

## Fixture Validation Caveat

Fixtures were validated against **authoritative MuleSoft DataWeave documentation** (DW 2.0–2.5+); they were **not** executed against `mulesoft/data-weave-cli` runtime during Phase 0.1. In Phase 1 Milestone 1, positive fixtures under `fixtures/dw20/` and `fixtures/dw23/` should optionally be parsed with `data-weave-cli`. Note also that MuleSoft's `tests/cases/string-interpolation.dwl` includes bare `"$x"` strings, creating a minor conflict with published DW 2.0 docs stating `$(...)` is required—flagging this for direct `data-weave-cli` verification in Phase 1.
