# 04 — DataWeave 2.0–2.x Language Specification Audit

> **Accessed:** 2026-12-30  
> **Primary authority:** Official MuleSoft DataWeave Documentation (`https://docs.mulesoft.com/dataweave/latest/`).  
> **Important distinction:** Items marked **DW 2.0** are universal baseline syntax. Items introduced in later Mule/DataWeave minor releases (e.g., `update` in DW 2.3.0) or retained only from DW 1.0 (e.g., `unless`, `when`, `otherwise`) are flagged explicitly.

## Critical Corrections to the Existing Workspace Prototype (`fixtures/sample.dwl` & `dataweave.tmLanguage.json`)

| Item in Local Prototype | Status | Authoritative Evidence |
| --- | --- | --- |
| `simple: "hi $greeting"` (`interpolation-simple` rule) | **INVALID in DW 2.0** | DataWeave requires `$(...)` for string interpolation. Bare `$name` inside a string is NOT interpolation syntax in DW 2.0. |
| `skipped: unless (user.active) "off"` | **INVALID in DW 2.0** | `unless`, `when`, and `otherwise` were DW 1.0 conditional operators replaced by `if` / `else if` / `else` in DW 2.0. `unless` remains a *reserved keyword* in DW 2.0, so highlighting it as `invalid.illegal` or a reserved keyword is acceptable, but it must **not** appear as valid DW 2.0 sample syntax! |
| `using (rate = 1.1) rate * scientific` | **Deprecated** | `using` was replaced by `do { ... --- ... }` and kept only for backward compatibility. |
| `updated: user update { case email at .email -> lower(email) }` | **DW 2.3.0+ (not baseline 2.0)** | The `update` operator was introduced in DataWeave 2.3.0 (Mule 4.3+). Must be supported, clearly labeled DW 2.3+. |
| `scopeName: "source.dataweave"` | **Non-standard** | GitHub Linguist, MuleSoft `data-weave-tmLanguage`, and `@wooorm/starry-night` all use `source.data-weave`. |

## Structured Construct Inventory

### 1. Document Structure

| Construct | Valid Example | Docs Reference | Proposed Scope Category | Ambiguity | Difficulty | Priority | Min Version |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `%dw` version declaration | `%dw 2.0` | Language Introduction | `keyword.control.directive` + `constant.numeric.version` | `%` vs modulo operator | Low | P0 | DW 2.0 |
| Header directives (`output`, `input`, `ns`, `import`, `var`, `fun`, `type`) | `output application/json indent = false` | Header / Directives | `keyword.control.directive` / `keyword.declaration` | Multiline `var`/`fun`/`type` must NOT stop at `\r?$`! | Medium | P0 | DW 2.0 |
| MIME types in `output`/`input` | `application/json`, `application/dw`, `application/octet-stream` | Data Formats | `entity.name.type.mime` | Contains `/` — must not match regex or division | Low | P0 | DW 2.0 |
| Header/body separator | `---` (alone, with `//`, with `/* */`, or inline `--- {}`) | Language Introduction | `punctuation.separator.document` | `---` vs `--` (remove operator) followed by `-` (unary minus) | Medium | P0 | DW 2.0 |
| Standalone scripts vs modules | Modules omit body & `---` | Modules | Header declarations only | EOF without `---` | Low | P0 | DW 2.0 |
| Headerless expressions | `{ a: 1, b: payload.x }` | Scripts | Expression context directly | Must highlight without requiring `%dw` or `---` | Low | P0 | DW 2.0 |

### 2. Declarations

| Construct | Valid Example | Docs Reference | Proposed Scope Category | Ambiguity | Difficulty | Priority | Min Version |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Variables | `var greeting = "hi"` | Variables | `keyword.declaration.var` + `entity.name.variable` | Multiline RHS objects/lambdas | Medium | P0 | DW 2.0 |
| Functions (incl. generics & overloading) | `fun greet<T>(x: T): String = ...` | Functions | `keyword.declaration.function` + `entity.name.function` | `<T>` vs `<` comparison; multiline body | High | P0 | DW 2.0 |
| Types | `type UserId = String \| Number \| Null` | Types | `keyword.declaration.type` + `entity.name.type` | `\|` union vs date literal pipe `\|...\|`! | Medium | P0 | DW 2.0 |
| Namespaces | `ns soap http://schemas.xmlsoap.org/soap/envelope/` | Selectors / XML | `keyword.declaration.namespace` + `entity.name.namespace` + `string.unquoted.url` | URL contains `//` (must NOT start line comment!) | Medium | P0 | DW 2.0 |
| Imports | `import * from dw::core::Arrays`, `import divideBy as chunks from dw::core::Arrays` | Modules | `keyword.control.directive`, `entity.name.module` | `::` namespace separator; `*` wildcard vs multiply | Low | P0 | DW 2.0 |
| Visibility modifiers | `private var secret = 1` (`internal` `UNVERIFIED` DW version) | Keywords / Modules | `storage.modifier` | Reserved keyword `private` | Low | P1 | DW 2.0+ (`UNVERIFIED` exact minor for `internal`) |
| Annotations | `@StreamCapable()`, `@AnnotationTarget` | Annotations | `storage.type.annotation` | `@` vs XML attribute selector `.@attr` | Low | P1 | DW 2.0+ (check DW 2.x additions) |
| Scoped local expressions (`do`) | `do { var x = 1 --- x + 1 }` | Operators / Scope | `keyword.control` + inner header/separator | Nested `---` inside `do {}` block! | High | P0 | DW 2.0 |
| Legacy `using` | `using (x = 1) x + 1` | Operators / Scope | `keyword.control` (deprecated note in docs) | Deprecated in favor of `do` | Low | P2 | DW 2.0 (deprecated) |

### 3. Literals

| Construct | Valid Example | Docs Reference | Proposed Scope Category | Ambiguity | Difficulty | Priority | Min Version |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Strings (double, single, backtick) | `"hi"`, `'hi'`, `` `hi` `` | Strings / Types | `string.quoted.{double,single,backtick}` | Backtick identifiers vs backtick strings; multiline strings | Medium | P0 | DW 2.0 |
| Numbers | `42`, `3.14`, `1.5e-3` | Types | `constant.numeric` | `1.to` or range dot; scientific notation signs | Low | P0 | DW 2.0 |
| Booleans & Null | `true`, `false`, `null` | Keywords / Types | `constant.language` | Must not match inside identifiers or after `.` as selector keys (`obj.null`? Rare, quoted keys) | Low | P0 | DW 2.0 |
| Arrays & Objects | `[1, 2]`, `{ a: 1, (dyn): 2 }` | Types | `punctuation.section.{brackets,braces}` | Dynamic object keys `(expr): val` | Medium | P0 | DW 2.0 |
| Regular expressions | `/[A-Z]+/`, `/([a-z]*)@([a-z]*)\.com/` | Regex / `match` / `matches` / `scan` | `string.regexp` | **HARD: `/` vs division operator!** | **Very High** | P0 | DW 2.0 |
| Date / Time / DateTime / LocalDateTime / TimeZone literals | `\|2003-10-01\|`, `\|2003-10-01T23:57:59-03:00\|`, `\|09:30:00.123-05:00\|`, `\|-03:00\|` | Date and Time | `constant.other.datetime` | **`\|` vs union type operator!** | Medium | P0 | DW 2.0 |
| Period / Duration literals | `\|P1Y\|`, `\|PT5M\|`, `\|P1Y2M3DT4H5M6S\|` | Periods | `constant.other.period` / `datetime` | Same `\|...\|` delimiter as dates | Low | P0 | DW 2.0 |
| Binary | No dedicated literal syntax found; uses `Binary` type, `as Binary`, `dw::core::Binaries`, `application/octet-stream` | Binary | `support.type` / `support.function` | Confirm whether DW 2.x added any binary literal (`UNVERIFIED`) | Low | P2 | DW 2.0 |

### 4. Strings and Identifiers

| Construct | Valid Example | Docs Reference | Proposed Scope Category | Ambiguity | Difficulty | Priority | Min Version |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Escape sequences | `\n`, `\"`, `\'`, `` \` ``, `\\`, `\u0041`, `\$` | Strings | `constant.character.escape` | `\\$` must NOT escape the `$(...)` start delimiter (wait: `\\` then `$(...)` IS escaped backslash + interpolation!) | Medium | P0 | DW 2.0 |
| String interpolation | `"Hello $(upper(name))!"` | Strings | `meta.interpolation` + `punctuation.section.interpolation` | **Nested parentheses inside `$(...)`!** e.g. `"$(foo(1 + 2))"` | **High** | P0 | DW 2.0 |
| Nested interpolation | `"a $(foo("b $(c)"))"` | Strings | Recursive `#expression` inside `#interpolation` | Closing `"` inside nested string must not close outer string | High | P1 | DW 2.0 |
| Multiline strings | `"line one\nline two"` | Strings | `string.quoted.*` across lines | Unterminated string safety; TextMate multi-line state | Low | P0 | DW 2.0 |
| Backticked identifiers / quoted keys | `` user.`retry-after` ``, `'content-type': 1`, `"k": 2` | Identifiers / Keys | `entity.name.key` / `string.quoted` | Backtick key vs backtick string literal | Medium | P1 | DW 2.0 |
| Unicode identifiers | `var prénom = 1` (`UNVERIFIED` exact identifier grammar) | Identifiers | `variable.other` | ASCII `[A-Za-z_]` misses Unicode if allowed | Low | P2 | `UNVERIFIED` |

### 5. Selectors

| Construct | Valid Example | Docs Reference | Proposed Scope Category | Ambiguity | Difficulty | Priority | Min Version |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Single-value selector | `payload.user.firstName` | Selectors | `punctuation.accessor` + property | Followed by `:`, `(`, etc. | Low | P0 | DW 2.0 |
| Multi-value selector | `payload.*item` | Selectors | `keyword.operator.selector` | `.*` vs `.` + `*` | Low | P0 | DW 2.0 |
| Descendant selector | `payload..id` | Selectors | `keyword.operator.selector` | `..` vs `.` | Low | P0 | DW 2.0 |
| Index selector | `payload.users[0]`, `payload.users[-1]` | Selectors | `punctuation.section.brackets` | Bracketed array literal vs selector | Low | P0 | DW 2.0 |
| Range selector | `payload.users[0 to 2]` | Selectors | `keyword.operator.word` (`to`) | `to` is contextual word operator | Low | P0 | DW 2.0 |
| Attribute selector | `payload.user.@id`, `payload.user.@` | Selectors | `keyword.operator.selector` | `.@` vs `@Annotation` | Low | P0 | DW 2.0 |
| Namespace selector | `soap#Envelope`, `payload.ns0#item`, `payload.*ns0#item` | Selectors | `entity.name.namespace` + `punctuation.separator.namespace` | `#` namespace delimiter | Medium | P0 | DW 2.0 |
| Key-value pair selector | `payload.users.&user` | Selectors | `keyword.operator.selector` | `.&` | Low | P0 | DW 2.0 |
| Presence selector | `payload.key?`, `payload.@type?` | Selectors | `keyword.operator.selector` | `?` vs filter `[?(...)]` vs `.?key` | Low | P0 | DW 2.0 |
| Assert-present selector | `payload.key!` | Selectors | `keyword.operator.selector` | `!` vs logical NOT (`!expr`) and `!=` | Medium | P0 | DW 2.0 |
| Metadata selector | `payload.^raw`, `payload.^mimeType`, `payload.^class` | Selectors | `keyword.operator.selector` | `.^` | Low | P0 | DW 2.0 |
| Dynamic selector | `payload[myKey]` | Selectors | `punctuation.section.brackets` + inner `#expression` | — | Low | P0 | DW 2.0 |
| Filter selector | `payload.users[?($.active)]` | Selectors | `[?(` delimiter + inner `#expression` | `?` inside `[?(` vs presence selector | Medium | P0 | DW 2.0 |
| Optional/conditional selector (`.?key`) | `payload.?nickname` (`UNVERIFIED` exact docs page; appears in local prototype) | Needs direct docs check | `keyword.operator.selector` | Verify against MuleSoft selector reference in Phase 1 | Low | P1 | `UNVERIFIED` |

### 6. Operators and Expressions

| Construct | Valid Example | Docs Reference | Proposed Scope Category | Ambiguity | Difficulty | Priority | Min Version |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Arithmetic | `+`, `-`, `*`, `/` (`mod`? Verify `mod` vs `dw::Core` function!) | Operators | `keyword.operator.arithmetic` | **`/` vs regex**; `-` vs `--` vs `---` | High | P0 | DW 2.0 |
| Comparison / Equality | `==`, `!=`, `~=`, `<`, `>`, `<=`, `>=` | Operators | `keyword.operator.comparison` | `<`/`>` vs generic type parameters `<T>` | Medium | P0 | DW 2.0 |
| Logical | `and`, `or`, `not`, `!` | Operators | `keyword.operator.word` / `logical` | `!` vs assert-present `key!` | Medium | P0 | DW 2.0 |
| Array/Object add & remove | `++`, `--`, `<<`, `>>` | Operators | `keyword.operator` | `--` vs `---`; `<<`/`>>` vs `<`/`>` | Medium | P0 | DW 2.0 |
| Type coercion & check | `x as String`, `x is Number` | Operators | `keyword.operator.word` | `as` in `import ... as ...` | Low | P0 | DW 2.0 |
| Default expression | `payload.x default "fallback"` | Operators | `keyword.operator.word` | — | Low | P0 | DW 2.0 |
| Pattern matching | `x match { case y: String -> y else -> "" }` | Pattern Matching | `keyword.control` + `->` | `match` operator vs `match` regex function (`"a" match /a/`)! | Medium | P0 | DW 2.0 |
| Update expression | `x update { case a at .a -> a + 1 case .b! -> 2 }` | Update Operator | `keyword.control` (`update`, `case`, `at`) | `!` upsert syntax inside `update` | Medium | P0 | **DW 2.3.0+** |
| Conditional | `if (cond) a else if (cond2) b else c` | Flow Control | `keyword.control` | — | Low | P0 | DW 2.0 |
| Lambdas | `(item, index) -> item.id` | Functions / Lambdas | `punctuation.section.group` + `keyword.operator.arrow` (`->`) | `->` in `match`/`update`/`lambda` | Low | P0 | DW 2.0 |
| Implicit lambda params | `$`, `$$`, `$$$` | Lambdas | `variable.language.anonymous` | Must NOT match `$(...)` interpolation or `\$` escape | Low | P0 | DW 2.0 |
| Function & infix invocation | `upper("a")`, `payload map ($ + 1)` | Functions | `support.function` (curated core) vs `entity.name.function` | Infix functions look identical to identifiers; avoid aggressive false positives on object keys like `map: 1`! | High | P1 | DW 2.0 |
| Reserved keywords (non-control) | `async`, `enum`, `for`, `throw`, `unless`, `yield` | Reserved Keywords | `keyword.reserved` / `invalid` (decision in Phase 1) | `unless` is reserved (DW 1.0 leftover) | Low | P2 | DW 2.0 |

### 7. Comments

| Construct | Valid Example | Docs Reference | Proposed Scope Category | Ambiguity | Difficulty | Priority | Min Version |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Single-line comment | `// comment` | Comments | `comment.line.double-slash` | Must NOT match `http://...` inside strings or `ns` directives | Low | P0 | DW 2.0 |
| Block comment | `/* multi\nline */` | Comments | `comment.block` | Nested `/* /* */ */` (verify DW support); inside strings | Low | P0 | DW 2.0 |
| Documentation comment | `/** Short desc */` | Docs / Modules | `comment.block.documentation` | Must precede `#comment-block` rule | Low | P1 | DW 2.0+ |

## Top 8 Contextual Ambiguities (Must Have Dedicated Test Fixtures)

1. **Division `/` vs Regex `/.../`**: Prototype grammar already fails `"a / b / c"` and `"10 / 2 + 6 / 3"`. TextMate lacks full parser lookback across lines; the rule must match regexes only after known expression-introducing tokens (`=`, `(`, `[`, `,`, `:`, `->`, `match`, `matches`, `scan`, `replace`, `find`, `splitBy`, `return`/operators) OR use a conservative heuristic verified against real-world division fixtures.
2. **Union type `|` vs Temporal literal `|...|`**: `type T = Date | Time` vs `|2020-01-01|`.
3. **Header separator `---` vs `--` (remove) / `-` (minus)**: Also handle `--- /* comment */` and `--- expr` on one line, plus nested `---` inside `do { ... --- ... }`.
4. **Object keys vs keywords/functions/identifiers**: `{ map: 1, type: "x", default: true }` — keys before `:` must NOT highlight as keywords or built-in functions.
5. **Interpolation `$(...)` vs ordinary parentheses vs implicit `$`**: Must support nested parens `"$(upper("a"))"` and avoid false-matching `\$` or invalid `$var`.
6. **Namespace `ns` URL `http://...` vs line comment `//`**: `ns soap http://...` must NOT start a comment at `//`.
7. **Assert-present `key!` vs logical `!expr` vs `!=` vs `update` upsert `case .status! ->`**: Context-sensitive `!` operator.
8. **Built-in `match` operator vs `match` regex function**: `x match { case ... }` vs `"str" match /re/`.

## Note on DW 2.x Minor Versions

Exact minor-version introductions for `internal`, `DataWeave 2.4–2.13` syntax additions, `mod` operator vs function, and `.?` optional selector should be cross-checked directly against MuleSoft release notes (or `mulesoft/data-weave-cli` parser tests) during Phase 1 Milestone 0.
