# 13 — Upstream Grammar Audit (`mulesoft/data-weave-tmLanguage`)

> **Date inspected:** 2026-12-31  
> **Isolated clone location:** [data-weave-tmLanguage](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/upstream-grammar/data-weave-tmLanguage)  
> **Pre-Oct-2025 snapshot:** [DataWeave-pre-oct2025.YAML-tmLanguage](file:///Users/granth/code/dw-grammar/research/phase-0/experiments/upstream-grammar/DataWeave-pre-oct2025.YAML-tmLanguage)

## 1. Repository & Revision Identity

| Field | Verified Value |
| --- | --- |
| **Repository URL** | `https://github.com/mulesoft/data-weave-tmLanguage` |
| **Branch** | `master` |
| **Pinned HEAD Commit SHA** | **`279d3962e0bef35b11d2a0eaec438b48cd36afa1`** |
| **HEAD Commit Date** | `2026-08-03` (`martincousido` — `W-23614518: Add missing OSS template files (CODE_OF_CONDUCT, CONTRIBUTING, SECURITY) (#10)`) |
| **Pre-simplification Snapshot** | `d91ad42^` (parent of `d91ad428611d0000f47b31239a9387ea993e4761`, 2025-10-09) |
| **Tags** | `2.0-release1`, `2.0-release2`, `2.0-release3`, `2.0-release4` |
| **Remote branches** | `master`, `W-11700865/type-parameter-application`, `W-19719268/remove-date-regex`, `fix/W-23614518`, `renovate/configure` |
| **Repository Status** | **Actively maintained** (4 meaningful commits in 2025–2026; OSS governance files added Aug 2026) |

## 2. Licensing & Attribution Verification

- **`LICENSE.txt`:** Explicit **MIT License** — `Copyright (c) Mulesoft inc. All rights reserved.` (`VERIFIED` from cloned file).
- **`ThirdPartyNotices.txt` (133 lines):** Incorporates third-party material from three projects, **all permissively licensed (MIT / unrestricted)**:
  1. `babel-sublime` — Copyright (c) 2015 Andres Suarez (**MIT License**)
  2. `language-javascript` — Copyright (c) 2015 GitHub Inc. (**MIT License**), derived from `textmate/javascript.tmbundle` (permissive copy/use/modify/sell/distribute grant)
  3. `TypeScript-TmLanguage` — Copyright (c) Microsoft Corporation (**MIT License**)
- **Compliance obligation if forked/derived:** Preserve **both** `LICENSE.txt` (MuleSoft MIT notice) **and** the full `ThirdPartyNotices.txt` notices in all distributed packages and VSIX artifacts.

## 3. Source Format, Build Process & Artifacts

| Item | Details |
| --- | --- |
| **Canonical source** | `DataWeave.YAML-tmLanguage` (YAML; **152 lines** at HEAD vs **830 lines** pre-Oct-2025!) |
| **Generated artifact** | `DataWeave.tmLanguage` (XML plist; **465 lines** at HEAD vs ~2,537 lines pre-Oct-2025) |
| **Scope name** | **`source.data-weave`** |
| **File types** | `["dwl"]` |
| **UUID** | `ba6390ae-c50f-4dce-97f1-951dab8fc607` |
| **Build process** | `build/build.ts` reads `../DataWeave.YAML-tmLanguage` via `js-yaml` and writes XML plist `../DataWeave.tmLanguage` via `plist` (`npm start` inside `build/`). **No root `package.json`, no npm publication, no JSON output.** |
| **Other artifacts** | `Comments.tmPreferences` (TextMate `// ` and `/* ... */` config), `build.sh`, `build-fast.sh` |
| **Existing tests** | `tests/package.json` runs `vscode-tmgrammar-snap -s source.data-weave -g ../DataWeave.tmLanguage 'cases/*.dwl'` against **34+ `.dwl`/`.dwl.snap` snapshot pairs** (covering `internal`, `private`, `annotation`, `match`, `do`, `using`, `imports`, `ns`, `types`, `infix`, `interpolations`, `undefined-expression`, etc.). |

## 4. Maintenance History (Significant Finding!)

```text
2026-08-03  279d396  W-23614518: Add missing OSS template files (#10)
2026-04-23  80b0a0e  W-22185076: Add internal visibility keyword and improve scope naming
2026-04-22  a8577fb  W-22185076: Add internal visibility keyword and improve scope naming
2026-02-26  5da3e2b  W-21349689: Add private keyword and cleanup deprecated files (#8)
2025-10-20  b3d252d  W-19719268: remove date regex (ambiguous with union type) (#7)
2025-10-09  d91ad42  W-19719268: new simplified tm grammar (#6)
2024-03-25  ff3f79a  Update CODEOWNERS
2022-09-19  597b5e8  Merge PR #5: add support for type parameter application
2022-02-04  1eec58f  DW-1118: change test framework, add tests & language features
2017-08-26  1ed52ca  Initial build and license
```

**Critical insight:** In October 2025 (`d91ad42`), MuleSoft replaced its rich 830-line grammar (`DataWeave-deprecated.YAML-tmLanguage`, subsequently deleted in `5da3e2b`) with a drastically simplified **152-line grammar** (`HEAD`). Reason for simplification is **not explicitly stated** in the commit message (`INFERRED`: likely to reduce maintenance/regex bugs when paired with ACB's LSP/semantic highlighting).

## 5. Known Defects & Gaps in HEAD (`279d396`)

1. **Over-broad regex rule (`\/.*\/`):** Matches `/` inside `application/xml // trailing`, swallowing the trailing line comment, and mis-tokenizes division (`a / b / c`, `10 / 2 + 6 / 3`) as regexes!
2. **Zero string escape rules:** `\"`, `\'`, and `` \` `` prematurely close strings.
3. **Invalid DW 2.0 bare `$var` interpolation:** Contains `(\$)([[:alpha:]][[:alnum:]_]*)` inside strings (even though DW 2.0 docs state string interpolation strictly requires `$(...)`; note MuleSoft's own `tests/cases/string-interpolation.dwl` still tests `"$x"`).
4. **Removed temporal literals (`|...|`):** Removed in `b3d252d` because the previous rule used a loose `begin: \|` ... `end: \|` instead of a strict ISO-8601 date/time/period pattern.
5. **Broken negative scientific exponents:** `(?:[eE][0-9]*)?` splits `1.5e-3` into `1.5e`, `-`, `3`.
6. **Leading-zero number bug:** `(?:0|[1-9][0-9]*)` splits `09` into `0` and `9`.
7. **Missing selectors & punctuation:** No `.&`, `.?`, `.#`, `!`, `?`, `#` namespace separator, `++`, `--`, `<<`, `>>`, `::`. Brackets `[` and `]` are scoped as `storage.type.dw`.
8. **Flat scope naming:** All identifiers (functions, variables, keys, types) collapse into `entity.name.variable.dw`; `$`/`$$`/`$$$` are unscoped!
9. **Duplicate operator typo:** `(~=|==|!=|!=|<=|>=|<|>)`.
10. **Unguarded `---`:** `match: (---)` matches `---` inside identifiers/expressions if not preceded by comment.
11. **Missing features:** No `/** ... */` doc comments, no `@Annotation` usage, no `support.type`, no `support.function`, no `to`/`mod`/`matches`/`at`/`enum`/`async`/`for`/`throw`/`yield`, no tagged template strings.

## 6. Valuable DW 2.x Additions Found in Upstream (Must Keep!)

1. **`internal`** visibility modifier (`storage.modifier.dw`, added Apr 2026).
2. **`private`** visibility modifier (`storage.modifier.dw`, added Feb 2026).
3. **`<~`** metadata assignment operator (DW 2.5.0+ / Mule 4.5+, `VERIFIED` via MuleSoft docs).
4. **`???`** unimplemented placeholder (`keyword.operator.implement.dw` / `constant.language.undefined.dw`).
5. **`annotation`** declaration keyword (`annotation AnnotationTarget(...)`).
6. **Tagged template strings** (in `d91ad42^`: `` SQL`SELECT ... $(1)` ``).
7. **Existing 34+ `.dwl` snapshot fixtures** (excellent regression corpus to adapt under MIT license — verify DW 2.0 validity of each!).
