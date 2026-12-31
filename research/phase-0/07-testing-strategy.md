# 07 — Testing Strategy Investigation

> **Accessed:** 2026-12-30

## 1. Recommended Tooling Stack

| Tool | Purpose | Why Recommended |
| --- | --- | --- |
| **`vscode-textmate` + `vscode-oniguruma`** | Direct tokenization using the **exact engine** VS Code executes | Catches real Oniguruma & rule-stack behavior without launching VS Code |
| **`vscode-tmgrammar-test`** | Human-readable inline `// SYNTAX TEST "source.data-weave"` scope assertions | Standard TextMate unit testing format; easy to read in code review |
| **Vitest** | Runs JSON Schema checks, Shiki integration tests (both engines), performance benchmarks, ReDoS guardrails, and fixture parity runners | Fast ESM-native TypeScript test runner |
| **`shiki` (`codeToTokens`, `codeToHtml`)** | Tests `@dataweave-syntax/shiki` under **both** `@shikijs/engine-oniguruma` and `@shikijs/engine-javascript` | Verifies real downstream consumer behavior and alias resolution (`dataweave`, `dw`, `dwl`) |
| **AJV (or equivalent JSON Schema validator)** | Validates `dataweave.tmLanguage.json` structure and verifies all `#include` refs resolve & zero unused rules exist | Prevents broken references before tokenization |
| **VS Code Extension Development Host + Scope Inspector** | Manual/automated smoke check for `.dwl` files, Markdown fenced blocks, light/dark themes, and co-installation with official ACB extension | Catches UI/injection bugs unit tests cannot see (`Developer: Inspect Editor Tokens and Scopes`) |
| **Optional: `mulesoft/data-weave-cli`** | Syntax oracle for verifying that **positive** fixtures are genuinely valid DataWeave 2.x scripts | Prevents invalid fixtures like `simple: "hi $greeting"` and `unless` from sneaking back in! |

## 2. Critical Technical Note: TextMate Multi-Line State

TextMate tokenizes **one line at a time** while passing an immutable `ruleStack` (`StateStack`) from line *N* into line *N+1*:

```ts
let ruleStack = INITIAL;
for (const line of lines) {
  const result = grammar.tokenizeLine(line, ruleStack);
  // inspect result.tokens
  ruleStack = result.ruleStack; // MUST carry forward!
}
```

**Why independent per-line tokenization is wrong:**
- Multiline block comments (`/* ... */`) and doc comments (`/** ... */`) lose their comment state on line 2+.
- Multiline strings (`"line one\nline two"`) break and tokenize line 2 as code.
- Nested `do { var x = 1 --- ... }` blocks and multiline `var`/`fun`/`type` declarations require active stack context across lines.
- String interpolation spanning lines (`"hi $(\n  upper(name)\n)"`) breaks without state propagation.

**Rule:** Every tokenizer helper in the test suite **must** tokenize full documents sequentially while threading `ruleStack`.

## 3. Test Categories & Coverage Matrix

| Category | What It Checks | Primary Tool |
| --- | --- | --- |
| **Schema & integrity** | Valid JSON, required TextMate keys, `scopeName === "source.data-weave"`, all `#include` refs valid, no orphaned rules | Vitest + AJV / custom script |
| **Regex compilation** | All patterns compile in `vscode-oniguruma` **AND** check compatibility with Shiki's `@shikijs/engine-javascript` (`oniguruma-to-es`) | Vitest + Oniguruma + Shiki |
| **Token-level scope assertions** | Exact scopes on keywords, directives, selectors, literals, escapes, interpolations, comments | `vscode-tmgrammar-test` |
| **Positive syntax fixtures** | Valid DW 2.0 core scripts, modules (no `---`), headerless expressions, DW 2.3+ `update`, DW 2.x features (clearly segregated by version!) | `vscode-tmgrammar-test` + optional DW CLI oracle |
| **Negative / malformed fixtures** | Unterminated double/single/backtick strings, unterminated `/*` comments, incomplete `$(`, invalid bare `$var` inside strings, malformed dates | Vitest (assert no crash, no runaway state corruption, bounded runtime) |
| **False-positive keyword checks** | Object keys named `{ map: 1, type: "x", default: true, match: 2, update: 3 }`, property access `payload.type`, `payload.default` | `vscode-tmgrammar-test` |
| **Selector/operator ambiguity** | `"a / b / c"` & `"10 / 2 + 6 / 3"` (division vs regex), `type T = Date \| Time` vs `\|2020-01-01\|`, `---` vs `--` vs `-`, `key!` vs `!expr` vs `!=`, `ns x http://...` vs `//` | `vscode-tmgrammar-test` |
| **Multiline & nested expressions** | Multiline `var`/`fun`/`type`, nested `do {}`, nested `"a $(foo("b $(c)"))"` | `vscode-tmgrammar-test` |
| **Markdown fence integration** | ` ```dataweave `, ` ```dw `, ` ```dwl ` inside Markdown (including tilde fences `~~~`, indented fences inside lists, info strings) | VS Code Dev Host + Vitest (injection regex tests) |
| **Alias consistency** | All packages declare identical ID & aliases: `dataweave`, `dw`, `dwl` | Vitest cross-package assertion |
| **Cross-engine behavioural parity** | Shared semantic role expectations (see Section 4) | Vitest runner |
| **Performance & ReDoS guardrails** | Tokenize a large realistic `.dwl` (e.g., 1,000 lines) + pathological lines (long unclosed string, repeated `/`, deep spaces, long `---`, long identifier) with strict wall-clock budget (e.g., < 200 ms total, < 10 ms per line) | Vitest benchmark test |
| **Dark & light theme compatibility** | Manual screenshot review across at least Dark Modern, Light Modern, GitHub Dark, GitHub Light (using standard TextMate scope hierarchy so themes color sensibly) | VS Code + Shiki HTML snapshot check |

## 4. Proposed Shared Fixture & Engine-Independent Expectation Format

```text
fixtures/
├── dw20/                  # Universally valid DataWeave 2.0 scripts
│   ├── directives.dwl
│   ├── selectors.dwl
│   ├── strings-and-interpolation.dwl
│   ├── division-vs-regex.dwl
│   ├── temporals-and-types.dwl
│   ├── do-and-lambdas.dwl
│   └── module-only.dwl
├── dw23/                  # DW 2.3+ (e.g., update operator)
│   └── update-operator.dwl
├── edge-cases/            # Malformed, unterminated, pathological lines
│   ├── unterminated-string.dwl
│   ├── unterminated-comment.dwl
│   ├── false-positive-keys.dwl
│   └── perf-stress.dwl
└── expectations/          # Engine-independent semantic assertions (JSON)
    └── division-vs-regex.expect.json
```

Example engine-independent expectation (`*.expect.json`):

```json
{
  "fixture": "dw20/division-vs-regex.dwl",
  "assertions": [
    { "line": 4, "text": "/", "role": "operator", "notRole": "regex" },
    { "line": 5, "text": "/[A-Z]+/", "role": "regex" }
  ]
}
```

Each engine maps its native scopes/classes to coarse semantic roles (`comment`, `string`, `interpolation`, `keyword`, `operator`, `selector`, `number`, `temporal`, `regex`, `type`, `key`, `function`, `namespace`, `identifier`, `punctuation`). This avoids brittle equality across TextMate, Prism, highlight.js, and CodeMirror while guaranteeing real behavioural parity.

## 5. Objective v1 Release Acceptance Criteria

1. `dataweave.tmLanguage.json` passes schema validation, zero missing `#include`s, zero unused rules, and uses `scopeName: "source.data-weave"`.
2. **100%** of P0 constructs in [04-language-specification.md](file:///Users/granth/code/dw-grammar/research/phase-0/04-language-specification.md) pass inline `vscode-tmgrammar-test` assertions.
3. All **8** documented contextual ambiguities pass (including `"a / b / c"` and `"10 / 2 + 6 / 3"` NOT matching regex).
4. **Zero** invalid DW 2.0 constructs (no `$var` interpolation, no `unless` as valid DW 2.0) in `fixtures/dw20/`.
5. Shiki adapter passes tests in **both** `@shikijs/engine-oniguruma` and `@shikijs/engine-javascript` (or explicitly documents any engine restriction) for `dataweave`, `dw`, and `dwl`.
6. Performance test finishes 1,000-line fixture + pathological lines within budget with no hang/backtracking spike.
7. VS Code Extension Development Host verifies `.dwl` files, fenced Markdown blocks (`dataweave`, `dw`, `dwl`), and clean behavior in both Light and Dark themes.
8. Side-by-side install check with `salesforce.mule-dx-data-weave-client` completed and conflicts documented (if any).
9. `LICENSE` (MIT) and `THIRD_PARTY_NOTICES.md` included in all published packages and VSIX artifact.
