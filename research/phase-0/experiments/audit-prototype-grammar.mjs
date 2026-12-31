/**
 * DISPOSABLE PHASE 0 RESEARCH EXPERIMENT — NOT PRODUCTION CODE
 *
 * Validates structural invariants and JavaScript RegExp compatibility of the
 * existing prototype grammar at ../../../packages/grammar/dataweave.tmLanguage.json.
 * Uses only Node.js built-ins (no external dependencies or network access).
 *
 * Run: node research/phase-0/experiments/audit-prototype-grammar.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const grammarPath = path.resolve(
  __dirname,
  "../../../packages/grammar/dataweave.tmLanguage.json"
);

const raw = fs.readFileSync(grammarPath, "utf8");
const grammar = JSON.parse(raw);

console.log("=== Grammar Metadata ===");
console.log("name:", grammar.name);
console.log("scopeName:", grammar.scopeName);
console.log("fileTypes:", grammar.fileTypes);
console.log("repository rules:", Object.keys(grammar.repository ?? {}).length);

// 1. Check #include references and unused rules
const included = new Set();
const missing = [];
const regexEntries = [];

function walk(node, loc) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    node.forEach((item, i) => walk(item, `${loc}[${i}]`));
    return;
  }
  if (typeof node.include === "string" && node.include.startsWith("#")) {
    const target = node.include.slice(1);
    included.add(target);
    if (!grammar.repository?.[target]) {
      missing.push({ loc, target });
    }
  }
  for (const field of ["match", "begin", "end", "while"]) {
    if (typeof node[field] === "string") {
      regexEntries.push({ loc: `${loc}.${field}`, pattern: node[field] });
    }
  }
  for (const [key, val] of Object.entries(node)) {
    if (key !== "match" && key !== "begin" && key !== "end" && key !== "while") {
      walk(val, `${loc}.${key}`);
    }
  }
}

walk(grammar.patterns, "patterns");
walk(grammar.repository, "repository");

const repoKeys = Object.keys(grammar.repository ?? {});
const unused = repoKeys.filter((k) => !included.has(k));

console.log("\n=== Reference Integrity ===");
console.log("missing #include targets:", missing.length, missing);
console.log("unused repository rules:", unused.length, unused);

// 2. Test JS RegExp compilation (checks native ES RegExp compatibility)
console.log("\n=== Native JS RegExp Compatibility ===");
const jsFailures = [];
const onigFeatures = [];
for (const { loc, pattern } of regexEntries) {
  try {
    new RegExp(pattern, "u");
  } catch (err) {
    jsFailures.push({ loc, pattern, error: err.message });
  }
  if (/\(\?>/.test(pattern)) onigFeatures.push({ loc, feature: "atomic group (?>...)", pattern });
  if (/\(\?[imsx-]+[:)]/.test(pattern)) onigFeatures.push({ loc, feature: "inline flags", pattern });
  if (/\\G/.test(pattern)) onigFeatures.push({ loc, feature: "\\G anchor", pattern });
  if (/\\[AzZ]/.test(pattern)) onigFeatures.push({ loc, feature: "\\A/\\z/\\Z anchor", pattern });
  if (/\(\?#/.test(pattern)) onigFeatures.push({ loc, feature: "comment group", pattern });
}
console.log("total regexes:", regexEntries.length);
console.log("JS RegExp /u compile failures:", jsFailures.length);
for (const f of jsFailures) {
  console.log(`  - ${f.loc}: ${f.error}\n    pattern: ${f.pattern}`);
}
console.log("Oniguruma-specific features detected:", onigFeatures.length);
for (const o of onigFeatures) {
  console.log(`  - ${o.loc}: ${o.feature}`);
}

// 3. Test specific language/semantic edge cases against prototype rules
console.log("\n=== Prototype Edge-Case Checks ===");
const hasInterpolationSimple = Boolean(grammar.repository?.["interpolation-simple"]);
console.log("contains non-DW2.0 $var interpolation-simple rule:", hasInterpolationSimple);

const kwControl = grammar.repository?.["keyword-control"]?.match ?? "";
console.log("keyword-control includes DW 1.0 'unless':", /\bunless\b/.test(kwControl));
console.log("keyword-control includes deprecated 'using':", /\busing\b/.test(kwControl));
console.log("keyword-control includes DW 2.3+ 'update':", /\bupdate\b/.test(kwControl));

const varEnd = grammar.repository?.["var-directive"]?.end;
const funEnd = grammar.repository?.["fun-directive"]?.end;
const typeEnd = grammar.repository?.["type-directive"]?.end;
console.log("directive end patterns (single-line truncation risk):", { varEnd, funEnd, typeEnd });

const sepMatch = grammar.repository?.["separator"]?.match;
const sepRe = sepMatch ? new RegExp(sepMatch) : null;
const sepSamples = [
  "---",
  "--- // comment",
  "--- /* comment */",
  "--- {}",
  '--- "hello"',
  "--- payload",
];
console.log("separator match checks:");
for (const s of sepSamples) {
  console.log(`  ${JSON.stringify(s)} -> ${sepRe?.test(s)}`);
}

// 4. Test date/regex rules against sample literals and division edge cases
const dateRe = new RegExp(grammar.repository.date.match);
const dateSamples = [
  "|2019-07-31T22:13:00Z|",
  "|2003-10-01|",
  "|09:30:00|",
  "|09:30:00.123-05:00|", // Time with timezone offset
  "|P1Y|",
  "|PT5M|",
  "|-03:00|",
];
console.log("date literal match checks:");
for (const d of dateSamples) {
  console.log(`  ${JSON.stringify(d)} -> ${dateRe.test(d)}`);
}

// Convert atomic group to non-atomic for JS test of division false positives
const regexPatternRaw = grammar.repository.regex.match;
const regexApprox = new RegExp(regexPatternRaw.replace("(?>", "(?:"));
const divSamples = [
  'a / b / c',
  '10 / 2 + 6 / 3',
  '(a + b) / (c + d)',
  'arr[0] / arr[1]',
  'payload.price / payload.qty',
  'x = /[A-Z]+/',
  'case role matches /admin|editor/ -> role',
];
console.log("regex-vs-division match checks (non-atomic JS approximation):");
for (const s of divSamples) {
  const m = s.match(regexApprox);
  console.log(`  ${JSON.stringify(s)} -> ${m ? `MATCH ${JSON.stringify(m[0])}` : "no match"}`);
}
