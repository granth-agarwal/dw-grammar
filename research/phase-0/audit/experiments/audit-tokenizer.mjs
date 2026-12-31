/**
 * PHASE 0.2 INDEPENDENT AUDIT — TOKENIZER, ADVERSARIAL & BENCHMARK HARNESS
 *
 * Strictly isolated under research/phase-0/audit/experiments/.
 * Reproduces Antigravity's benchmark AND tests:
 *   - All occurrences of substrings (fixes indexOf-first-only bias)
 *   - Literal union types vs temporal literals (exact commit b3d252d failure!)
 *   - Nested interpolation inner delimiters and surrounding string text
 *   - Escaped backslashes before closing quotes & interpolation
 *   - No-space division (a/b/c) vs spaced division (a / b / c)
 *   - Proper benchmark methodology: excludes WASM init, 5 warm-ups, 25 timed runs, min/median/p95/max
 *
 * Run: node research/phase-0/audit/experiments/audit-tokenizer.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const yaml = require(path.resolve(__dirname, "../../experiments/tokenizer/node_modules/js-yaml"));
const vsctm = require(path.resolve(__dirname, "../../experiments/tokenizer/node_modules/vscode-textmate"));
const oniguruma = require(path.resolve(__dirname, "../../experiments/tokenizer/node_modules/vscode-oniguruma"));

const wasmPath = require.resolve(
  path.resolve(__dirname, "../../experiments/tokenizer/node_modules/vscode-oniguruma/release/onig.wasm")
);
await oniguruma.loadWASM(fs.readFileSync(wasmPath).buffer);

const onigLib = {
  createOnigScanner: (patterns) => new oniguruma.OnigScanner(patterns),
  createOnigString: (s) => new oniguruma.OnigString(s),
};

const grammarFiles = {
  prototype: path.resolve(__dirname, "../../../../packages/grammar/dataweave.tmLanguage.json"),
  upstreamHead: path.resolve(
    __dirname,
    "../../experiments/upstream-grammar/data-weave-tmLanguage/DataWeave.YAML-tmLanguage"
  ),
  upstreamPre2025: path.resolve(
    __dirname,
    "../../experiments/upstream-grammar/DataWeave-pre-oct2025.YAML-tmLanguage"
  ),
};

function loadGrammarDef(fp) {
  const raw = fs.readFileSync(fp, "utf8");
  return fp.endsWith(".json") ? JSON.parse(raw) : yaml.load(raw);
}

function tokenizeDoc(grammar, code) {
  const lines = code.split("\n");
  let stack = vsctm.INITIAL;
  return lines.map((line) => {
    const res = grammar.tokenizeLine(line, stack);
    stack = res.ruleStack;
    return res.tokens;
  });
}

function sliceScopes(tokens, line, start, end) {
  return tokens
    .filter((t) => t.startIndex < end && t.endIndex > start)
    .map((t) => ({
      text: line.slice(Math.max(t.startIndex, start), Math.min(t.endIndex, end)),
      scopes: t.scopes.join(" "),
    }));
}

function allOccurrences(line, needle) {
  const hits = [];
  let idx = 0;
  while ((idx = line.indexOf(needle, idx)) !== -1) {
    hits.push([idx, idx + needle.length]);
    idx += needle.length;
  }
  return hits;
}

// Adversarial & unbiased assertions
const adversarialCases = [
  {
    id: "A01-literal-union-in-type",
    code: 'type Role = "admin" | "editor" | "viewer"\nvar x = 1',
    checks: [
      { line: 0, text: '"editor"', all: true, reject: /constant\.numeric|invalid|datetime/i },
      { line: 0, text: "|", all: true, reject: /constant\.numeric|datetime/i },
      { line: 1, text: "1", match: /constant\.numeric/i, reject: /string|datetime|invalid/i },
    ],
  },
  {
    id: "A02-literal-union-in-annotation",
    code: 'annotation AnnotationTarget(targets: Array<"Function" | "Parameter" | "Variable" | "Import">)\nvar ok = true',
    checks: [
      { line: 0, text: '"Parameter"', all: true, match: /string/i, reject: /invalid|datetime/i },
      { line: 0, text: "Import", all: true, match: /string/i, reject: /invalid|datetime/i },
      { line: 1, text: "true", match: /constant\.language/i, reject: /string|datetime|invalid/i },
    ],
  },
  {
    id: "A03-all-divisions-spaced",
    code: "var r1 = a / b / c\nvar r2 = 10 / 2 + 6 / 3",
    checks: [
      { line: 0, text: "/", all: true, reject: /string\.regexp/i },
      { line: 1, text: "/", all: true, reject: /string\.regexp/i },
    ],
  },
  {
    id: "A04-all-divisions-nospace",
    code: "var r1 = a/b/c\nvar r2 = 10/2+6/3\nvar r3 = payload.price/payload.qty",
    checks: [
      { line: 0, text: "/", all: true, reject: /string\.regexp/i },
      { line: 1, text: "/", all: true, reject: /string\.regexp/i },
      { line: 2, text: "/", all: true, reject: /string\.regexp/i },
    ],
  },
  {
    id: "A05-escaped-backslash-before-quote",
    code: 'var s = "path\\\\" + 42\nvar t = "next"',
    checks: [
      { line: 0, text: "42", match: /constant\.numeric/i, reject: /string\.quoted/i },
      { line: 1, text: '"next"', match: /string\.quoted\.double/i },
    ],
  },
  {
    id: "A06-escaped-dollar-and-backslash-interpolation",
    code: 'var a = "cost \\$(1 + 2)"\nvar b = "val \\\\$(1 + 2)"',
    checks: [
      { line: 0, text: "1", reject: /constant\.numeric/i }, // escaped \$ -> literal string!
      { line: 1, text: "1", match: /constant\.numeric/i }, // escaped \\ then real $(...)!
    ],
  },
  {
    id: "A07-nested-interpolation-full",
    code: 'var s = "outer $(upper("inner $(1 + 2)")) tail"',
    checks: [
      { line: 0, text: "$(", occurrence: 0, match: /(interpolation|keyword\.other|template)/i },
      { line: 0, text: "$(", occurrence: 1, match: /(interpolation|keyword\.other|template)/i },
      { line: 0, text: "inner", match: /string/i },
      { line: 0, text: "1", match: /constant\.numeric/i },
      { line: 0, text: "tail", match: /string\.quoted\.double/i },
    ],
  },
  {
    id: "A08-trailing-comments-on-directives",
    code: "output application/json // out comment\ninput payload application/xml // in comment\nimport * from dw::core::Arrays // imp comment",
    checks: [
      { line: 0, text: "// out comment", match: /comment\.line/i },
      { line: 1, text: "// in comment", match: /comment\.line/i },
      { line: 2, text: "// imp comment", match: /comment\.line/i },
    ],
  },
  {
    id: "A09-separator-and-identifier-dash",
    code: "var x = a---b\n---\n{ ok: true }",
    checks: [
      { line: 0, text: "---", reject: /(separator\.document|body-marker)/i },
      { line: 1, text: "---", match: /(separator\.document|body-marker)/i },
    ],
  },
  {
    id: "A10-strict-selector-scopes",
    code: "payload..a.*b.@c.&d.^e.f!.g?",
    checks: [
      { line: 0, text: "..", match: /(selector)/i },
      { line: 0, text: ".*", match: /(selector)/i },
      { line: 0, text: ".@", match: /(selector)/i },
      { line: 0, text: ".&", match: /(selector)/i },
      { line: 0, text: ".^", match: /(selector)/i },
      { line: 0, text: "!", match: /(selector|variable\.object\.member)/i },
      { line: 0, text: "?", match: /(selector|variable\.object\.member)/i },
    ],
  },
  {
    id: "A11-regex-after-operators-and-escaped-slash",
    code: 'x match { case s matches /a\\/b/ -> s }\nvar r = /foo/\nvar q = 2 / 1',
    checks: [
      { line: 0, text: "/a\\/b/", match: /string\.regexp/i },
      { line: 1, text: "/foo/", match: /string\.regexp/i },
      { line: 2, text: "/", all: true, reject: /string\.regexp/i },
    ],
  },
  {
    id: "A12-tagged-template-string",
    code: "var q = SQL`SELECT * FROM t WHERE id = $(1)`",
    checks: [
      { line: 0, text: "SELECT", match: /string/i },
      { line: 0, text: "1", match: /constant\.numeric/i },
    ],
  },
  {
    id: "A13-multiline-var-fun-type",
    code: "var obj = {\n  k: 1\n}\nfun f(a: Number): Number =\n  a + 1\ntype T = {\n  id: String\n}\n---\nobj.k",
    checks: [
      { line: 1, text: "1", match: /constant\.numeric/i },
      { line: 4, text: "1", match: /constant\.numeric/i },
      { line: 6, text: "String", match: /(type|variable)/i },
      { line: 8, text: "---", match: /(separator\.document|body-marker)/i },
    ],
  },
  {
    id: "A14-not-operator-and-leading-zero",
    code: "var b = (not(true))\nvar n = 09",
    checks: [
      { line: 0, text: "not", match: /(keyword|operator)/i, reject: /invalid/i },
      { line: 1, text: "09", match: /constant\.numeric/i, exactSingleToken: true },
    ],
  },
  {
    id: "A15-dw2x-inline-update-and-metadata",
    code: 'internal var m = { a: 1 } <~ "v"\nvar s = ???\nvar u = p update { case x at .x -> x + 1 }',
    checks: [
      { line: 0, text: "internal", match: /(storage\.modifier|keyword)/i },
      { line: 0, text: "<~", match: /keyword\.operator/i },
      { line: 1, text: "???", match: /(keyword\.operator|constant\.language\.undefined)/i },
      { line: 2, text: "update", match: /keyword/i },
      { line: 2, text: "case", match: /keyword/i },
      { line: 2, text: "at", match: /keyword/i },
    ],
  },
  {
    id: "A16-temporal-strict-vs-date-time",
    code: "var d = |2023-05-01|\nvar t = |09:30:00.123-05:00|\nvar p = |P1Y2M|",
    checks: [
      { line: 0, text: "|2023-05-01|", match: /(datetime|date|constant\.numeric)/i, reject: /invalid/i },
      { line: 1, text: "|09:30:00.123-05:00|", match: /(datetime|date|constant\.numeric)/i, reject: /invalid/i },
      { line: 2, text: "|P1Y2M|", match: /(datetime|date|period|constant\.numeric)/i, reject: /invalid/i },
    ],
  },
  {
    id: "A17-upstream-test-suite-collision",
    code: 'var c = "a"\nvar d = |2023-05-01|\nvar e = 1.5e-3',
    checks: [
      { line: 2, text: "1.5e-3", match: /constant\.numeric/i, exactSingleToken: true },
    ],
  },
];

// Pathological stress lines (bounded)
const pathologicalInputs = [
  { name: "slashes_500", line: "var x = " + "a / ".repeat(500) + "b" },
  { name: "unclosed_str_10000", line: 'var s = "' + "x".repeat(10000) },
  { name: "escaped_quotes_1000", line: 'var s = "' + '\\"'.repeat(1000) },
  { name: "deep_interp_15", line: 'var s = "' + "$(a(".repeat(15) + "1" + "))".repeat(15) + '"' },
  { name: "long_ident_5000", line: "var " + "a".repeat(5000) + " = 1" },
  { name: "malformed_selectors_100", line: "payload" + "..a[?(".repeat(100) },
  { name: "many_dashes_2000", line: "-".repeat(2000) },
];

function stats(arr) {
  const s = [...arr].sort((a, b) => a - b);
  const sum = s.reduce((a, b) => a + b, 0);
  const pick = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  return {
    min: Number(s[0].toFixed(2)),
    median: Number(pick(0.5).toFixed(2)),
    p95: Number(pick(0.95).toFixed(2)),
    max: Number(s[s.length - 1].toFixed(2)),
    mean: Number((sum / s.length).toFixed(2)),
  };
}

// Shared 1,000-line realistic fixture
const block = [
  "  item: {",
  "    id: payload.id!,",
  '    label: upper("hello $(payload.name default \'guest\')"),',
  "    ratio: (payload.total / payload.count) + 1.5e-3,",
  "    matched: payload.role match { case s is String -> s else -> null }",
  "  },",
];
const bigLines = ["%dw 2.0", "output application/json", "---", "["];
while (bigLines.length < 1000) bigLines.push(...block);
bigLines.push("]");

const summary = [];

for (const [name, fp] of Object.entries(grammarFiles)) {
  const def = loadGrammarDef(fp);
  const registry = new vsctm.Registry({
    onigLib: Promise.resolve(onigLib),
    loadGrammar: async (scope) => (scope === def.scopeName ? def : null),
  });
  const grammar = await registry.loadGrammar(def.scopeName);

  // Run adversarial assertions
  let passed = 0;
  let failed = 0;
  const failures = [];
  for (const tc of adversarialCases) {
    const lines = tc.code.split("\n");
    const tokenized = tokenizeDoc(grammar, tc.code);
    for (const chk of tc.checks) {
      const line = lines[chk.line];
      const toks = tokenized[chk.line];
      const occs = allOccurrences(line, chk.text);
      const targets = chk.all
        ? occs
        : chk.occurrence !== undefined
          ? occs[chk.occurrence]
            ? [occs[chk.occurrence]]
            : []
          : occs[0]
            ? [occs[0]]
            : [];
      if (targets.length === 0) {
        failed++;
        failures.push({ id: tc.id, text: chk.text, reason: "occurrence not found" });
        continue;
      }
      let ok = true;
      let reason = "";
      for (const [s, e] of targets) {
        const slices = sliceScopes(toks, line, s, e);
        if (chk.exactSingleToken && slices.length !== 1) {
          ok = false;
          reason = `expected single token for ${JSON.stringify(chk.text)}, got ${slices.length} slices: ${JSON.stringify(slices)}`;
          break;
        }
        if (chk.match && !slices.every((sl) => chk.match.test(sl.scopes))) {
          ok = false;
          reason = `expected ${chk.match} at [${s},${e}], got ${JSON.stringify(slices)}`;
          break;
        }
        if (chk.reject && slices.some((sl) => chk.reject.test(sl.scopes))) {
          ok = false;
          reason = `forbidden ${chk.reject} at [${s},${e}], got ${JSON.stringify(slices)}`;
          break;
        }
      }
      if (ok) passed++;
      else {
        failed++;
        failures.push({ id: tc.id, line: chk.line, text: chk.text, reason });
      }
    }
  }

  // Repeated benchmark: 5 warm-ups + 25 timed iterations (WASM init excluded!)
  const runBig = () => {
    let st = vsctm.INITIAL;
    for (const l of bigLines) st = grammar.tokenizeLine(l, st).ruleStack;
  };
  for (let i = 0; i < 5; i++) runBig();
  const times = [];
  for (let i = 0; i < 25; i++) {
    const t0 = performance.now();
    runBig();
    times.push(performance.now() - t0);
  }

  // Pathological inputs (3 warm-ups? no, 5 timed runs each; abort if > 500 ms)
  const pathoStats = {};
  for (const p of pathologicalInputs) {
    const pts = [];
    for (let i = 0; i < 5; i++) {
      const t0 = performance.now();
      grammar.tokenizeLine(p.line, vsctm.INITIAL);
      pts.push(performance.now() - t0);
      if (pts[pts.length - 1] > 500) break;
    }
    pathoStats[p.name] = stats(pts);
  }

  // 2,000-line multiline block comment test
  const commentLines = ["/*", ...Array.from({ length: 1998 }, (_, i) => ` line ${i} --- / *`), "*/"];
  const ct0 = performance.now();
  let cst = vsctm.INITIAL;
  for (const l of commentLines) cst = grammar.tokenizeLine(l, cst).ruleStack;
  const comment2000Ms = Number((performance.now() - ct0).toFixed(2));

  summary.push({
    name,
    scopeName: def.scopeName,
    passed,
    failed,
    total: passed + failed,
    failures,
    big1000LineStatsMs: stats(times),
    comment2000LineMs: comment2000Ms,
    pathoStatsMs: pathoStats,
  });
}

console.log(JSON.stringify(summary, null, 2));
