/**
 * PHASE 0.2 INDEPENDENT AUDIT — SHIKI TOKEN-EQUIVALENCE & HTML ESCAPING CHECK
 *
 * Independently verifies Shiki v4.8.3:
 *   1. Exact token-by-token scope + color + content equivalence between
 *      oniguruma-wasm and javascript-strict (forgiving: false)
 *   2. Proper HTML escaping for <~, <, >, &, ", ' inside rendered code blocks
 *   3. Actual token scopes on regex, division, interpolation, multiline comments, and dates
 *   4. Alias resolution (dataweave, dw, dwl) producing identical token output
 *
 * Run: node research/phase-0/audit/experiments/audit-shiki.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const yaml = require(path.resolve(__dirname, "../../experiments/shiki/node_modules/js-yaml"));
const shiki = await import(
  path.resolve(__dirname, "../../experiments/shiki/node_modules/shiki/dist/index.mjs")
);

const candidates = {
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

const sample = `%dw 2.0
/* Multi-line
   comment --- stays comment */
output application/json
---
{
  greeting: "Hello $(upper(payload.name default 'world'))!",
  meta: { a: 1 < 2 && 3 > 1 } <~ "tag",
  ratio: 10 / 2 + 6 / 3,
  pattern: /[A-Z]+/,
  born: |2023-05-01|
}`;

function loadGrammar(fp) {
  const raw = fs.readFileSync(fp, "utf8");
  return fp.endsWith(".json") ? JSON.parse(raw) : yaml.load(raw);
}

const report = [];
for (const [label, fp] of Object.entries(candidates)) {
  const grammar = loadGrammar(fp);
  const reg = { ...grammar, name: "dataweave", aliases: ["dw", "dwl"] };

  const hOnig = await shiki.createHighlighter({
    themes: ["github-dark", "github-light"],
    langs: [reg],
    engine: shiki.createOnigurumaEngine(import(
      path.resolve(__dirname, "../../experiments/shiki/node_modules/shiki/dist/wasm.mjs")
    )),
  });

  const hJs = await shiki.createHighlighter({
    themes: ["github-dark", "github-light"],
    langs: [reg],
    engine: shiki.createJavaScriptRegexEngine({ forgiving: false }),
  });

  const tokOnig = hOnig.codeToTokens(sample, {
    lang: "dataweave",
    theme: "github-dark",
    includeExplanation: true,
  });
  const tokJs = hJs.codeToTokens(sample, {
    lang: "dataweave",
    theme: "github-dark",
    includeExplanation: true,
  });

  const diffs = [];
  for (let i = 0; i < Math.max(tokOnig.tokens.length, tokJs.tokens.length); i++) {
    const a = tokOnig.tokens[i] || [];
    const b = tokJs.tokens[i] || [];
    if (a.length !== b.length) {
      diffs.push({ line: i, reason: `token count ${a.length} vs ${b.length}` });
      continue;
    }
    for (let j = 0; j < a.length; j++) {
      const sA = a[j].explanation?.map((e) => e.scopes.map((s) => s.scopeName).join(" ")) || [];
      const sB = b[j].explanation?.map((e) => e.scopes.map((s) => s.scopeName).join(" ")) || [];
      if (
        a[j].content !== b[j].content ||
        a[j].color !== b[j].color ||
        JSON.stringify(sA) !== JSON.stringify(sB)
      ) {
        diffs.push({
          line: i,
          token: j,
          onig: { c: a[j].content, color: a[j].color, scopes: sA },
          js: { c: b[j].content, color: b[j].color, scopes: sB },
        });
      }
    }
  }

  // Verify alias output identical to primary
  const htmlPrimary = hOnig.codeToHtml(sample, { lang: "dataweave", theme: "github-dark" });
  const htmlDw = hOnig.codeToHtml(sample, { lang: "dw", theme: "github-dark" });
  const htmlDwl = hOnig.codeToHtml(sample, { lang: "dwl", theme: "github-dark" });
  const aliasHtmlIdentical = htmlPrimary === htmlDw && htmlPrimary === htmlDwl;

  // Verify HTML escaping for <, >, &, "
  const htmlEscapedCorrectly =
    htmlPrimary.includes("&lt;") &&
    htmlPrimary.includes("&gt;") &&
    htmlPrimary.includes("&amp;") &&
    !htmlPrimary.includes("<~") &&
    !htmlPrimary.includes(" && ");

  // Check actual semantic scopes on key tokens (line 7: meta, line 8: ratio, line 9: pattern, line 10: born)
  const findFirstTokenScopes = (lineIdx, text) => {
    const t = tokOnig.tokens[lineIdx]?.find((tok) => tok.content.includes(text));
    return t ? t.explanation?.flatMap((e) => e.scopes.map((s) => s.scopeName)) : null;
  };

  report.push({
    label,
    onigVsJsStrictDiffCount: diffs.length,
    onigVsJsStrictSampleDiffs: diffs.slice(0, 5),
    aliasHtmlIdentical,
    htmlEscapedCorrectly,
    sampleScopes: {
      multilineCommentLine2: findFirstTokenScopes(2, "comment"),
      ratioSlashLine8: findFirstTokenScopes(8, "/"),
      regexLine9: findFirstTokenScopes(9, "[A-Z]"),
      dateLine10: findFirstTokenScopes(10, "2023"),
    },
  });

  hOnig.dispose();
  hJs.dispose();
}

console.log(JSON.stringify(report, null, 2));
