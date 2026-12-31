# Phase 0.2 — Source-Level Grammar & DataWeave Syntax Review

## 1. Structural Integrity Across All Three Candidates

Verified programmatically against loaded JSON/YAML objects:

| Check | `prototype` | `upstreamHead` (`279d396`) | `upstreamPre2025` (`d91ad42^`) |
| --- | --- | --- | --- |
| Missing `#include` targets | `0` | `0` | `0` |
| Unused repository rules | `0` | `0` | `0` |
| Lines (source) | 641 (JSON) | 152 (YAML) | 830 (YAML) |
| `scopeName` | `source.dataweave` *(must change)* | `source.data-weave` | `source.data-weave` |
| Scope hierarchy quality | **Best** | Poor | Mixed (leaks `variable.object.member.dw`) |
| Oniguruma features used | `(?>...)` atomic group | `[[:alpha:]]`/`[[:alnum:]]` | Variable-length lookbehind, `[[:alpha:]]` |
| Shiki JS engine (`forgiving: false`) | **0 diffs vs Oniguruma** | **0 diffs vs Oniguruma** | **0 diffs vs Oniguruma** |

## 2. Specific Rule-Level Audit Findings

### `prototype` (`packages/grammar/dataweave.tmLanguage.json`)
- **Good:** Clean TextMate scopes (`keyword.declaration.*`, `entity.name.{function,variable,type,namespace}`, `support.{function,type}`, `constant.other.datetime`, `comment.block.documentation`); handles escaped `\\"` and `\\$(` properly; handles nested interpolation; handles `not(true)`; handles `09` as single numeric token; handles `1.5e-3`.
- **Defects to fix in Milestone 1:**
  1. `scopeName` → change from `source.dataweave` to **`source.data-weave`**.
  2. `regex.match`: `(?<![\w)\]])/(?>...)+/` fails `a / b / c` and `10 / 2 + 6 / 3` because spaces hide the preceding operand.
  3. `separator.match`: `^[ \t]*---(?=[ \t]*(//.*)?\r?$)` fails `--- /* comment */` and `--- {}`.
  4. `date.match`: time branch omits `(?:Z|[+-][0-9]{2}:?[0-9]{2})?`, failing `|09:30:00.123-05:00|`.
  5. Missing `internal` (`storage.modifier`), `<~` (`keyword.operator.assignment.metadata`), `???` (`keyword.operator` or `constant.language.undefined`), `annotation` declaration keyword, `from` outside `import-directive`.
  6. `var-directive`, `fun-directive`, `type-directive`, `output-directive`, `input-directive` terminate at `\r?$`, truncating `meta.directive.*` on multiline declarations.
  7. `interpolation-simple` (`$var`) is retained — hold decision until `data-weave-cli` verifies whether DW 2.0 runtime accepts bare `$x` in strings!
  8. `keyword-control` includes DW 1.0 `unless` and deprecated `using` (acceptable as reserved keywords; consider flagging `unless` clearly or keeping as `keyword.reserved`).
  9. `core-function` uses a trailing lookahead `(?=\\s*(?:\\(|\\$|/|[A-Za-z_{}\"'`\\[]))` — verify it doesn't falsely highlight property access or variable names followed by another expression on the same line.
  10. `malformed_selectors_100` took `9.22 ms` (vs `3.89 ms` / `6.45 ms`) — fast enough, keep under CI perf budget.

### `upstreamPre2025` (`d91ad42^`, 830 lines)
- **What is genuinely worth selectively porting (with attribution):**
  1. **Regex-vs-division lookahead heuristic** (lines 749, 758): `(?!\s*[a-zA-Z0-9_$])` prevents `a / b / c` and `10 / 2 + 6 / 3` false positives. *(Caveat: test `/foo/ match`, `10 / 2 / (3 + 4)`, and `a / b / "c"` before finalizing!)*
  2. **Fine-grained `#regexp` sub-token rules** (lines 769–830, derived from `atom/language-javascript`). *(Optional nice-to-have — verify clean theme coloring.)*
  3. **Tagged template string rule** (`#template`, lines 437–450): `` SQL`SELECT ... $(1)` ``.
- **What MUST NOT be imported:**
  - `object-member` / `object-literal` (wraps entire value expressions in `variable.object.member.dw`!).
  - `keywords` (marks `not` without trailing space as `invalid`, includes invalid `while`, duplicates `for` and `!=`).
  - `input-directive` (consumes `//` trailing comments as `string.mime.dw`).
  - `dw-directive` (scopes `%dw 2.0` version number as `comment.dw`).
  - Loose `date` rule (`begin: \|` ... `end: \|`, scopes `-`, `:`, `.`, `P`, `Y`, `M` as `constant.character.escape.dw`).
  - Unguarded `match: (---)` (matches `a---b`).

### `upstreamHead` (`279d396`, 152 lines)
- **Only worth mining for verified DW 2.x vocabulary:** `internal`, `private`, `<~`, `???`, `annotation`, `update`. Do **NOT** use as grammar base.

## 3. DataWeave 2.x Construct Verification Notes

- **`<~` (Metadata assignment operator):** `VERIFIED` — MuleSoft docs confirm introduced in **DataWeave 2.5.0 / Mule 4.5+**.
- **`update` operator:** `VERIFIED` — MuleSoft docs confirm introduced in **DataWeave 2.3.0 / Mule 4.3+**.
- **`internal` / `private` / `annotation` / `???`:** `VERIFIED` present in MuleSoft's official `data-weave-tmLanguage` tests (`internal_scope_directives.dwl`, `private_scope_directives.dwl`, `annotation-declaration.dwl`, `undefined-expression.dwl`). Exact minimum Mule/DW minor version for `internal` and `???` remains `UNVERIFIED` without release-note lookup.
- **Bare `"$var"` in strings:** `UNVERIFIED` — MuleSoft docs say `$(...)` is required, while `mulesoft/data-weave-tmLanguage/tests/cases/string-interpolation.dwl` includes `"$x"`. Needs `data-weave-cli` runtime check.
- **Lexical boundary reminder:** TextMate is a line-oriented lexical highlighter, NOT a parser. Edge cases requiring full AST context (e.g., arbitrary cross-line division vs regex without preceding operator hints, or matching overloaded infix functions) are inherent engine limits and should be documented honestly rather than hacked with brittle megaregexes.
