# Phase 0.2 — Licensing & Provenance Audit

> **Verdict:** **`CLEARED FOR MIT DISTRIBUTION`** — provided all upstream copyright & third-party notices are preserved and every ported rule/fixture is recorded in a provenance ledger.

## 1. Historical & HEAD License Verification (`mulesoft/data-weave-tmLanguage`)

Checked directly via Git inside the pinned local clone:

- **Diff of `LICENSE.txt` and `ThirdPartyNotices.txt` between `d91ad42^` (`ff3f79a`) and `HEAD` (`279d396`):** **Empty (byte-identical!).**
- **`LICENSE.txt`:** MIT License — `Copyright (c) Mulesoft inc. All rights reserved.`
- **`ThirdPartyNotices.txt` (133 lines):** Permissive notices covering:
  1. `babel-sublime` (MIT, Copyright (c) 2015 Andres Suarez)
  2. `language-javascript` (MIT, Copyright (c) 2015 GitHub Inc., derived from `textmate/javascript.tmbundle` permissive grant)
  3. `TypeScript-TmLanguage` (MIT, Copyright (c) Microsoft Corporation)
- **Proprietary tooling check:** **Zero** proprietary grammar contents from `salesforce.mule-dx-data-weave-client` (Salesforce MSA) were downloaded, extracted, or inspected — only public `Microsoft.VisualStudio.Code.Manifest` metadata JSON was queried from the VS Code Marketplace gallery API.
- **Community extension `carlosxfelipe.dataweave-syntax`:** Public manifest declares `"license": "MIT"`. No rules have been copied from it.

## 2. Attribution Obligations for `dataweave-syntax`

Every published artifact (`@dataweave-syntax/grammar`, `@dataweave-syntax/shiki`, VS Code/Open VSX `.vsix`) **must** include:
1. Root project `LICENSE` (MIT, project owner's copyright).
2. `THIRD_PARTY_NOTICES.md` containing:
   - MuleSoft's full `LICENSE.txt` (`Copyright (c) Mulesoft inc`).
   - All three embedded notices from MuleSoft's `ThirdPartyNotices.txt` (`babel-sublime`, `language-javascript` / `textmate/javascript.tmbundle`, `TypeScript-TmLanguage`) **if any rule or fixture from `mulesoft/data-weave-tmLanguage` is reused**.

## 3. Recommended Rule & Fixture Provenance Ledger (`packages/grammar/PROVENANCE.md`)

Record every reused upstream rule or fixture in a lightweight markdown table:

| Local Rule / Fixture | Source Repository | Exact Commit SHA | Original Path / Rule | License | Attribution Required | Local Modifications |
| --- | --- | --- | --- | --- | --- | --- |
| *(Example)* `regex` lookahead heuristic | `mulesoft/data-weave-tmLanguage` | `ff3f79a0c848a8937bdf17ef3e3e9ea4a5106bef` | `DataWeave.YAML-tmLanguage#L746-L767` | MIT | MuleSoft + `language-javascript` | Adapted scope suffix `.dw` → `.dataweave`, added division tests |
| *(Example)* `regexp` sub-token rules | `mulesoft/data-weave-tmLanguage` | `ff3f79a0c848a8937bdf17ef3e3e9ea4a5106bef` | `DataWeave.YAML-tmLanguage#L769-L830` | MIT | MuleSoft + `language-javascript` | Optional — record if imported |
| *(Example)* `template` tagged strings | `mulesoft/data-weave-tmLanguage` | `ff3f79a0c848a8937bdf17ef3e3e9ea4a5106bef` | `DataWeave.YAML-tmLanguage#L437-L450` | MIT | MuleSoft | Adapted scopes & escapes |
| *(Example)* DW 2.x keywords (`internal`, `<~`, `???`, `annotation`) | `mulesoft/data-weave-tmLanguage` | `279d3962e0bef35b11d2a0eaec438b48cd36afa1` | `DataWeave.YAML-tmLanguage` | MIT | MuleSoft | Integrated into `prototype` JSON rules |
| *(Example)* Reused `.dwl` test cases | `mulesoft/data-weave-tmLanguage` | `279d3962e0bef35b11d2a0eaec438b48cd36afa1` | `tests/cases/*.dwl` | MIT | MuleSoft | Exclude/quarantine unverified DW syntax |

*(No unresolved licensing blocker exists for reusing `mulesoft/data-weave-tmLanguage` rules or fixtures under MIT.)*
