# Phase 0.2 — Reproducibility & Experimental Verification

> **Audit date:** 2026-12-31  
> **Environment:** Node `v26.7.0`, `vscode-textmate@9.4.1`, `vscode-oniguruma@2.0.1`, `js-yaml@5.6.2`, `shiki@4.8.3`

## 1. Reproduction of Antigravity's Original Benchmark (`run-comparison.mjs`)

Command:

```bash
node research/phase-0/experiments/tokenizer/run-comparison.mjs
```

| Grammar | Antigravity Reported | Phase 0.2 Repro | Match? | Reported 1,000-line ms | Repro 1,000-line ms |
| --- | --- | --- | --- | --- | --- |
| `prototype` | 59 / 67 (8 failed) | **59 / 67 (8 failed)** | Exact | 44.58 ms | 49.93 ms |
| `upstreamHead` (`279d396`) | 48 / 67 (19 failed) | **48 / 67 (19 failed)** | Exact | 23.52 ms | 24.33 ms |
| `upstreamPre2025` (`d91ad42^`) | 59 / 67 (8 failed) | **59 / 67 (8 failed)** | Exact | 37.29 ms | 37.94 ms |

**Verdict:** Antigravity's assertion scores are **100% reproducible (`VERIFIED`)**. Also verified `DataWeave-pre-oct2025.YAML-tmLanguage` is **byte-identical** to `git show d91ad42^:DataWeave.YAML-tmLanguage` (`d91ad42^` resolves to `ff3f79a0c848a8937bdf17ef3e3e9ea4a5106bef`, HEAD is `279d3962e0bef35b11d2a0eaec438b48cd36afa1`).

## 2. Independent Adversarial Suite (`audit-tokenizer.mjs`)

Command:

```bash
node research/phase-0/audit/experiments/audit-tokenizer.mjs
```

Raw output: [audit-tokenizer-results.json](file:///Users/granth/code/dw-grammar/research/phase-0/audit/experiments/audit-tokenizer-results.json)

| Grammar | Passed / Total | Failed | Key Failures |
| --- | --- | --- | --- |
| **`prototype`** | **48 / 53 (90.6%)** | **5** | Spaced `/` in `a / b / c` & `10 / 2 + 6 / 3`, `internal`, `<~`, `\|09:30:00.123-05:00\|` |
| **`upstreamPre2025`** (`d91ad42^`) | **41 / 53 (77.4%)** | **12** | `output/input // comment`, `a---b`, **`not(true)` → `invalid`**, DW 2.3–2.5+ (`internal`, `<~`, `update`, `case`, `at`), and date punctuation scoped as `constant.character.escape.dw` |
| **`upstreamHead`** (`279d396`) | **33 / 53 (62.3%)** | **20** | All division lines, `//` comments after MIME types, `a---b`, selectors (`.&`, `!`, `?`, `storage.type` misuse), `09` split, `1.5e-3` split, all temporal literals |

**Note on `A01`/`A02` literal union types & `A04` no-space division:**
- All three grammars passed `A01` (`type Role = "admin" | "editor" | "viewer"`) and `A02` (`annotation AnnotationTarget(...)`) because `upstreamPre2025`'s `type-directive` matched before `#constants` ran (Wait: literal unions *outside* `type-directive` remain a known risk for loose `\|...\|` rules!).
- `prototype` and `upstreamPre2025` both passed `A04` (`a/b/c`, `10/2+6/3`, `payload.price/payload.qty`), `A05` (escaped `\\` before `"`), `A06` (escaped `\$` vs `\\$`), `A07` (nested interpolation outer & inner `$(`, `inner`, `1`, `tail`), `A11` (`/a\/b/`, `/foo/`, `2 / 1`), `A12` (tagged template), `A13` (multiline declarations).

## 3. Warmed Repeated Timing Benchmarks (5 Warm-ups, 25 Runs; WASM Init Excluded)

### 1,000-Line Realistic Fixture (ms)

| Grammar | Min | **Median** | **p95** | Max | Mean | vs Antigravity Single-Shot |
| --- | --- | --- | --- | --- | --- | --- |
| `prototype` | 27.81 | **28.13** | **28.47** | 28.71 | 28.10 | -37% faster (cold init inflated!) |
| `upstreamHead` | 17.56 | **17.82** | **17.96** | 18.79 | 17.83 | -24% faster |
| `upstreamPre2025` | 33.49 | **33.75** | **34.29** | 34.47 | 33.81 | -9% faster |

### Pathological Inputs & 2,000-Line Block Comment (Median ms, 5 Runs Each)

| Input | `prototype` | `upstreamHead` | `upstreamPre2025` |
| --- | --- | --- | --- |
| `slashes_500` (`"a / ".repeat(500)`) | 1.16 | 0.15 | 1.90 |
| `unclosed_str_10000` | 0.82 | 0.29 | 6.81 |
| `escaped_quotes_1000` | 0.84 | 0.80 | 0.86 |
| `deep_interp_15` | 0.45 | 0.11 | 0.56 |
| `long_ident_5000` | 0.09 | 0.49 | 0.08 |
| `malformed_selectors_100` | **9.22** | 3.89 | 6.45 |
| `many_dashes_2000` | 0.78 | 0.36 | 0.38 |
| 2,000-line block comment | 1.76 | 1.39 | 1.22 |

**Assessment:** All three grammars exhibit **linear/sub-10 ms** performance on these adversarial inputs with zero catastrophic backtracking. `malformed_selectors_100` is the slowest single line (~9.2 ms on `prototype`) — worth watching in Milestone 1 perf CI.

## 4. Independent Shiki Token-Equivalence & HTML-Escaping Verification (`audit-shiki.mjs`)

Command:

```bash
node research/phase-0/audit/experiments/audit-shiki.mjs
```

Raw output: [audit-shiki-results.json](file:///Users/granth/code/dw-grammar/research/phase-0/audit/experiments/audit-shiki-results.json)

| Grammar | `oniguruma-wasm` vs `javascript-strict` Diffs | Alias HTML Identical (`dataweave`, `dw`, `dwl`)? | HTML Escaping |
| --- | --- | --- | --- |
| `prototype` | **0 diffs** (exact content, color, & scope stack!) | **true** | Verified safe (`&#x3C;`, `&#x26;`) |
| `upstreamHead` | **0 diffs** | **true** | Verified safe (`&#x3C;`, `&#x26;`) |
| `upstreamPre2025` | **0 diffs** | **true** | Verified safe (`&#x3C;`, `&#x26;`) |

**Verified Shiki HTML escaping sample** (`meta: { a: 1 < 2 && 3 > 1 } <~ "tag"`):
```html
<span style="color:#F97583"> &#x3C;</span><span style="color:#79B8FF"> 2</span><span style="color:#E1E4E8"> &#x26;&#x26; </span><span style="color:#79B8FF">3</span><span style="color:#F97583"> ></span><span style="color:#79B8FF"> 1</span><span style="color:#E1E4E8"> } </span><span style="color:#F97583">&#x3C;</span><span style="color:#E1E4E8">~ </span><span style="color:#9ECBFF">"tag"</span>
```

**Important catch inside `audit-shiki.mjs`:**
- Shiki uses numeric hex entities (`&#x3C;`, `&#x26;`) rather than `&lt;`/`&amp;` — completely XSS-safe.
- **Scope quality inside `{ ... }` objects:**
  - `prototype`: `ratio: 10 / 2` still mis-scoped `/` as `string.regexp.dataweave`.
  - `upstreamHead`: `ratio: 10 / 2` mis-scoped `/` as `string.regexp.dw`; `born: |2023-05-01|` degraded to `constant.numeric.dw`.
  - `upstreamPre2025`: **correctly** scoped `ratio: 10 / 2` as `keyword.operator.arithmetic.dw` and `pattern: /[A-Z]+/` with fine-grained `.regexp` sub-scopes, **BUT wrapped the entire expression inside `variable.object.member.dw`!**

## 5. Research Claim Verification Matrix

| Antigravity Claim | Audit Classification | Notes |
| --- | --- | --- |
| `mulesoft/data-weave-tmLanguage` HEAD `279d396`, MIT + `ThirdPartyNotices.txt` | `VERIFIED` | Exact SHA, date (`2026-08-03`), & licenses confirmed locally |
| `upstreamHead` regressed to 48/67 vs `upstreamPre2025` 59/67 | `PARTIALLY VERIFIED` | Numbers reproduce exactly, **but** harness bias understated `prototype` lead (`48/53` vs `41/53` vs `33/53`) |
| `upstreamPre2025` solves division vs regex cleanly | `PARTIALLY VERIFIED` | Solves spaced/nospace division via `(?!\s*[a-zA-Z0-9_$])`, **but** leaks `variable.object.member.dw` over entire object value expressions |
| Shiki v4.8.3 passes both Oniguruma & strict JS engine | `VERIFIED` | Strengthened from `spanCount` check to **0 token/scope/color diffs** |
| `salesforce.mule-dx-data-weave-client` v2.13.4 uses `id: "data-weave"`, `source.data-weave`, no injection | `VERIFIED` | Confirmed in [marketplace-metadata.json](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/vscode/marketplace-metadata.json) |
| Bare `$var` inside strings is invalid DW 2.0 | `UNVERIFIED` | Conflicts with MuleSoft's own `string-interpolation.dwl`; needs `data-weave-cli` runtime test |
| VS Code Markdown requires explicit injection grammar | `UNVERIFIED` | Documentation-supported hypothesis; GUI A/B test still pending |
| `MuleSoftInc.dataweave` exists on Open VSX | `VERIFIED` | Captured in Open VSX search JSON (v1.2.16 beta, 4,436 downloads) |
