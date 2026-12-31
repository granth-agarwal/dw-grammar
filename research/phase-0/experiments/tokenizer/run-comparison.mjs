/**
 * DISPOSABLE PHASE 0.1 RESEARCH EXPERIMENT — NOT PRODUCTION CODE
 *
 * Runs comparative tokenization using vscode-textmate@9.4.1 + vscode-oniguruma@2.0.1
 * (the exact tokenization engine used by VS Code) across three grammars:
 *   1. Local workspace prototype: packages/grammar/dataweave.tmLanguage.json
 *   2. Upstream MuleSoft HEAD (279d396): DataWeave.YAML-tmLanguage (152 lines)
 *   3. Upstream MuleSoft pre-Oct-2025 (d91ad42^): DataWeave-pre-oct2025.YAML-tmLanguage (830 lines)
 *
 * Threading ruleStack across every line to preserve multiline state.
 * Run: node research/phase-0/experiments/tokenizer/run-comparison.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import * as yaml from "js-yaml";
import vsctm from "vscode-textmate";
import oniguruma from "vscode-oniguruma";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const wasmPath = require.resolve("vscode-oniguruma/release/onig.wasm");
const wasmBin = fs.readFileSync(wasmPath).buffer;

await oniguruma.loadWASM(wasmBin);

const onigLib = {
  createOnigScanner(patterns) {
    return new oniguruma.OnigScanner(patterns);
  },
  createOnigString(s) {
    return new oniguruma.OnigString(s);
  },
};

function loadGrammarDef(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  if (filePath.endsWith(".json")) {
    return JSON.parse(raw);
  }
  return yaml.load(raw);
}

const grammarFiles = {
  prototype: path.resolve(__dirname, "../../../../packages/grammar/dataweave.tmLanguage.json"),
  upstreamHead: path.resolve(
    __dirname,
    "../upstream-grammar/data-weave-tmLanguage/DataWeave.YAML-tmLanguage"
  ),
  upstreamPre2025: path.resolve(
    __dirname,
    "../upstream-grammar/DataWeave-pre-oct2025.YAML-tmLanguage"
  ),
};

// Reproducible, DW-docs-aligned test cases covering all 18 Phase 0.1 categories.
// Each assertion specifies: line (0-based), text (exact substring), matchScope (regex on joined scopes),
// and optional rejectScope (regex that MUST NOT match).
const testCases = [
  {
    id: "01-header-version",
    category: "DataWeave headers",
    code: "%dw 2.0",
    assertions: [
      { line: 0, text: "%dw", matchScope: /(keyword|directive)/i },
      { line: 0, text: "2.0", matchScope: /constant\.numeric/i },
    ],
  },
  {
    id: "02-directives-mime",
    category: "Directives & MIME (no regex false positive)",
    code: "output application/json indent = false\ninput payload application/xml // trailing",
    assertions: [
      { line: 0, text: "output", matchScope: /(keyword|storage\.type)/i },
      { line: 0, text: "application/json", rejectScope: /string\.regexp/i },
      { line: 1, text: "application/xml", rejectScope: /string\.regexp/i },
      { line: 1, text: "// trailing", matchScope: /comment\.line/i },
    ],
  },
  {
    id: "03-body-separator-variants",
    category: "Body separators",
    code: "---\n--- /* inline block */\n--- {}\nvar a = x -- y",
    assertions: [
      { line: 0, text: "---", matchScope: /(separator\.document|body-marker)/i },
      { line: 1, text: "---", matchScope: /(separator\.document|body-marker)/i },
      { line: 1, text: "/* inline block */", matchScope: /comment\.block/i },
      { line: 2, text: "---", matchScope: /(separator\.document|body-marker)/i },
      { line: 3, text: "--", rejectScope: /(separator\.document|body-marker)/i },
    ],
  },
  {
    id: "04-multiline-declarations",
    category: "Multiline declarations",
    code: "var config = {\n  retries: 3,\n  enabled: true\n}\n---\nconfig.retries",
    assertions: [
      { line: 0, text: "var", matchScope: /(keyword|storage\.type)/i },
      { line: 1, text: "3", matchScope: /constant\.numeric/i },
      { line: 2, text: "true", matchScope: /constant\.language/i },
      { line: 4, text: "---", matchScope: /(separator\.document|body-marker)/i },
    ],
  },
  {
    id: "05-nested-functions-generics",
    category: "Nested functions & generics",
    code: "fun outer<T>(x: T): T = do {\n  fun inner(y: T): T = y\n  ---\n  inner(x)\n}",
    assertions: [
      { line: 0, text: "fun", matchScope: /(keyword|storage\.type)/i },
      { line: 0, text: "outer", matchScope: /entity\.name\.function/i },
      { line: 1, text: "inner", matchScope: /entity\.name\.function/i },
      { line: 2, text: "---", matchScope: /(separator\.document|body-marker)/i },
    ],
  },
  {
    id: "06-comments-multiline-and-doc",
    category: "Comments (line, block, doc)",
    code: "/** Doc comment @param x */\n/* line 1\n   --- still comment\n   line 3 */\nvar x = 1 // end",
    assertions: [
      { line: 0, text: "/** Doc comment", matchScope: /comment\.block/i },
      { line: 2, text: "---", matchScope: /comment\.block/i, rejectScope: /(separator\.document|body-marker)/i },
      { line: 4, text: "// end", matchScope: /comment\.line/i },
    ],
  },
  {
    id: "07-strings-and-escapes",
    category: "Strings & escapes",
    code: 'var a = "escaped \\"quote\\" end"\nvar b = \'single \\\'q\\\'\'\nvar c = "line one\nline two"\nvar d = 1',
    assertions: [
      { line: 0, text: "end", matchScope: /string\.quoted\.double/i },
      { line: 1, text: "q", matchScope: /string\.quoted\.single/i },
      { line: 3, text: "line two", matchScope: /string\.quoted\.double/i },
      { line: 4, text: "1", matchScope: /constant\.numeric/i, rejectScope: /string\.quoted/i },
    ],
  },
  {
    id: "08-nested-interpolation",
    category: "Nested string interpolation",
    code: 'var s = "Hello $(upper("world $(1 + 2)"))!"\nvar lit = "cost $price"',
    assertions: [
      { line: 0, text: "$(", matchScope: /(interpolation|keyword\.other|template)/i },
      { line: 0, text: "1", matchScope: /constant\.numeric/i },
      { line: 0, text: "!", matchScope: /string\.quoted\.double/i },
      // In DW 2.0, bare $price is literal string text, NOT interpolation!
      { line: 1, text: "$price", rejectScope: /(interpolation|variable\.other|entity\.name\.variable)/i },
    ],
  },
  {
    id: "09-selectors",
    category: "Selectors (.. .* .? .@ .& .^ ! ?)",
    code: "{\n  a: p..name,\n  b: p.*item,\n  c: p.@id,\n  d: p.&k,\n  e: p.^raw,\n  f: p.k!,\n  g: p.k?,\n  h: p[?($.active)]\n}",
    assertions: [
      { line: 1, text: "..", matchScope: /(selector|storage\.type)/i },
      { line: 2, text: ".*", matchScope: /(selector|storage\.type)/i },
      { line: 3, text: ".@", matchScope: /(selector|storage\.type)/i },
      { line: 4, text: ".&", matchScope: /(selector|storage\.type)/i },
      { line: 5, text: ".^", matchScope: /(selector|storage\.type)/i },
      { line: 6, text: "!", matchScope: /selector/i },
      { line: 7, text: "?", matchScope: /selector/i },
    ],
  },
  {
    id: "10-namespaces",
    category: "Namespaces (URL not treated as comment)",
    code: "ns soap http://schemas.xmlsoap.org/soap/envelope/\n---\nsoap#Envelope",
    assertions: [
      { line: 0, text: "ns", matchScope: /(keyword|storage\.type)/i },
      { line: 0, text: "http://", rejectScope: /comment\.line/i },
      { line: 2, text: "#", matchScope: /(namespace|punctuation|selector)/i },
    ],
  },
  {
    id: "11-lambdas-implicit-params",
    category: "Lambdas & implicit parameters ($, $$, $$$)",
    code: "payload map ((item, idx) -> {\n  v: $,\n  k: $$,\n  i: $$$\n})",
    assertions: [
      { line: 0, text: "->", matchScope: /keyword\.operator/i },
      { line: 1, text: "$", matchScope: /variable/i },
      { line: 2, text: "$$", matchScope: /variable/i },
      { line: 3, text: "$$$", matchScope: /variable/i },
    ],
  },
  {
    id: "12-date-time-period-vs-union",
    category: "Temporal literals vs union types",
    code: "type T = String | Number | Null\nvar d = |2023-05-01|\nvar t = |09:30:00.123-05:00|\nvar p = |P1Y2M|",
    assertions: [
      { line: 0, text: "String", rejectScope: /(datetime|date|constant\.numeric)/i },
      { line: 1, text: "|2023-05-01|", matchScope: /(datetime|date|constant)/i },
      { line: 2, text: "|09:30:00.123-05:00|", matchScope: /(datetime|date|constant)/i },
      { line: 3, text: "|P1Y2M|", matchScope: /(datetime|date|period|constant)/i },
    ],
  },
  {
    id: "13-regex-literals",
    category: "Regex literals",
    code: "var r = /[A-Z]+[0-9]{2}/\nvar u = /http[s]?:\\/\\/*/",
    assertions: [
      { line: 0, text: "/[A-Z]+[0-9]{2}/", matchScope: /string\.regexp/i },
      { line: 1, text: "/http[s]?:\\/\\/*/", matchScope: /string\.regexp/i },
    ],
  },
  {
    id: "14-division-vs-regex",
    category: "Division expressions (NOT regex)",
    code: "var r1 = a / b / c\nvar r2 = 10 / 2 + 6 / 3\nvar r3 = (x + y) / (z + w)",
    assertions: [
      { line: 0, text: "/", matchScope: /arithmetic/i, rejectScope: /string\.regexp/i },
      { line: 1, text: "/", matchScope: /arithmetic/i, rejectScope: /string\.regexp/i },
      { line: 2, text: "/", matchScope: /arithmetic/i, rejectScope: /string\.regexp/i },
    ],
  },
  {
    id: "15-pattern-matching",
    category: "Pattern matching",
    code: 'x match {\n  case s is String -> s\n  else -> "other"\n}',
    assertions: [
      { line: 0, text: "match", matchScope: /keyword/i },
      { line: 1, text: "case", matchScope: /keyword/i },
      { line: 1, text: "is", matchScope: /keyword/i },
      { line: 2, text: "else", matchScope: /keyword/i },
    ],
  },
  {
    id: "16-update-and-dw2x",
    category: "Update expressions (DW 2.3+) & DW 2.5+ <~ / ??? / internal",
    code: 'internal var meta = { k: 1 } <~ "v"\nvar stub = ???\nvar u = payload update {\n  case .status! -> "active"\n}',
    assertions: [
      { line: 0, text: "internal", matchScope: /(storage\.modifier|keyword)/i },
      { line: 0, text: "<~", matchScope: /keyword\.operator/i },
      { line: 1, text: "???", matchScope: /keyword\.operator/i },
      { line: 2, text: "update", matchScope: /keyword/i },
      { line: 3, text: "case", matchScope: /keyword/i },
    ],
  },
  {
    id: "17-numbers-scientific",
    category: "Numeric literals incl. negative exponent",
    code: "var n1 = 1.5e-3\nvar n2 = 42",
    assertions: [
      { line: 0, text: "1.5e-3", matchScope: /constant\.numeric/i },
      { line: 1, text: "42", matchScope: /constant\.numeric/i },
    ],
  },
  {
    id: "18-malformed-and-keys",
    category: "Object keys vs keywords & unterminated string",
    code: 'var obj = { map: 1, type: "ok" }\nvar broken = "unterminated',
    assertions: [
      { line: 0, text: "map", rejectScope: /support\.function/i },
      { line: 0, text: "type", rejectScope: /keyword\.declaration/i },
      { line: 1, text: "unterminated", matchScope: /string\.quoted\.double/i },
    ],
  },
];

function findScopesForSubstring(tokens, line, needle) {
  const start = line.indexOf(needle);
  if (start === -1) return { found: false, scopes: [] };
  const end = start + needle.length;
  // Require ALL characters inside [start, end) to be covered by matching tokens or collect union
  const overlapping = tokens.filter((t) => t.startIndex < end && t.endIndex > start);
  const fullMatchToken = overlapping.find((t) => t.startIndex <= start && t.endIndex >= end);
  const joined = fullMatchToken
    ? fullMatchToken.scopes.join(" ")
    : overlapping.map((t) => t.scopes.join(" ")).join(" | ");
  const perToken = overlapping.map((t) => ({
    text: line.slice(Math.max(t.startIndex, start), Math.min(t.endIndex, end)),
    scopes: t.scopes.join(" "),
  }));
  return { found: true, scopes: joined, perToken, overlapping };
}

function runAssertions(grammar, name) {
  let passed = 0;
  let failed = 0;
  const failures = [];

  for (const tc of testCases) {
    const lines = tc.code.split("\n");
    let ruleStack = vsctm.INITIAL;
    const lineTokens = [];
    for (const line of lines) {
      const res = grammar.tokenizeLine(line, ruleStack);
      lineTokens.push(res.tokens);
      ruleStack = res.ruleStack;
    }

    for (const a of tc.assertions) {
      const line = lines[a.line];
      const tokens = lineTokens[a.line];
      const res = findScopesForSubstring(tokens, line, a.text);
      let ok = res.found;
      let reason = "";
      if (!res.found) {
        reason = "substring not found";
      } else {
        if (a.matchScope) {
          // For single-token or multi-token literals, require every overlapping slice to match
          const allMatch = res.perToken.every((p) => a.matchScope.test(p.scopes));
          if (!allMatch) {
            ok = false;
            reason = `expected ${a.matchScope} across all slices, got ${JSON.stringify(res.perToken)}`;
          }
        }
        if (ok && a.rejectScope) {
          const anyRejected = res.perToken.some((p) => a.rejectScope.test(p.scopes));
          if (anyRejected) {
            ok = false;
            reason = `forbidden ${a.rejectScope} matched, got ${JSON.stringify(res.perToken)}`;
          }
        }
      }
      if (ok) {
        passed++;
      } else {
        failed++;
        failures.push({ id: tc.id, category: tc.category, needle: a.text, line: a.line, reason });
      }
    }
  }

  // Performance test: 1,000-line realistic script + pathological lines
  const baseBlock = [
    "  item: {",
    '    id: payload.id!,',
    '    label: upper("hello $(payload.name default \'guest\')"),',
    "    ratio: (payload.total / payload.count) + 1.5e-3,",
    "    matched: payload.role match { case s is String -> s else -> null }",
    "  },",
  ];
  const bigLines = ["%dw 2.0", "output application/json", "---", "["];
  while (bigLines.length < 1000) bigLines.push(...baseBlock);
  bigLines.push("]");

  const t0 = performance.now();
  let stack = vsctm.INITIAL;
  for (const line of bigLines) {
    stack = grammar.tokenizeLine(line, stack).ruleStack;
  }
  const bigMs = performance.now() - t0;

  const pathoLine = 'var x = ' + "a / ".repeat(80) + "b";
  const t1 = performance.now();
  grammar.tokenizeLine(pathoLine, vsctm.INITIAL);
  const pathoSlashMs = performance.now() - t1;

  const pathoStr = 'var s = "' + "x".repeat(5000);
  const t2 = performance.now();
  grammar.tokenizeLine(pathoStr, vsctm.INITIAL);
  const pathoStrMs = performance.now() - t2;

  return {
    name,
    passed,
    failed,
    total: passed + failed,
    failures,
    perf: {
      lines1000Ms: Number(bigMs.toFixed(2)),
      pathoSlashesMs: Number(pathoSlashMs.toFixed(2)),
      pathoUnclosedStrMs: Number(pathoStrMs.toFixed(2)),
    },
  };
}

const results = [];
for (const [key, filePath] of Object.entries(grammarFiles)) {
  const rawGrammar = loadGrammarDef(filePath);
  const registry = new vsctm.Registry({
    onigLib: Promise.resolve(onigLib),
    loadGrammar: async (scopeName) => {
      if (scopeName === rawGrammar.scopeName) return rawGrammar;
      return null;
    },
  });
  const grammar = await registry.loadGrammar(rawGrammar.scopeName);
  const r = runAssertions(grammar, key);
  r.scopeName = rawGrammar.scopeName;
  results.push(r);
}

console.log(JSON.stringify(results, null, 2));
