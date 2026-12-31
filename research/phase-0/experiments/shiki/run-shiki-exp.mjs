/**
 * DISPOSABLE PHASE 0.1 RESEARCH EXPERIMENT — NOT PRODUCTION CODE
 *
 * Tests Shiki v4.8.3 custom language registration with ALL THREE candidate grammars
 * under BOTH engines:
 *   - @shikijs/engine-oniguruma (WASM Oniguruma)
 *   - @shikijs/engine-javascript (WASM-free JS RegExp via oniguruma-to-es)
 *
 * Verifies: custom registration, aliases (dataweave, dw, dwl), multiline tokenization,
 * HTML generation, dark/light themes.
 *
 * Run: node research/phase-0/experiments/shiki/run-shiki-exp.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as yaml from "js-yaml";
import { createHighlighter, createJavaScriptRegexEngine, createOnigurumaEngine } from "shiki";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadGrammar(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  return filePath.endsWith(".json") ? JSON.parse(raw) : yaml.load(raw);
}

const candidates = {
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

const sample = `%dw 2.0
/* Multi-line
   comment --- stays comment */
output application/json
---
{
  greeting: "Hello $(upper(payload.name default 'world'))!",
  ratio: 10 / 2 + 6 / 3,
  pattern: /[A-Z]+/
}`;

async function testCandidate(label, filePath, engineName, makeEngine, engineOpts) {
  const grammar = loadGrammar(filePath);
  const langReg = {
    ...grammar,
    name: "dataweave",
    aliases: ["dw", "dwl"],
  };
  try {
    const highlighter = await createHighlighter({
      themes: ["github-dark", "github-light"],
      langs: [langReg],
      engine: makeEngine(engineOpts),
    });

    const loaded = highlighter.getLoadedLanguages();
    const aliasResults = {};
    for (const lang of ["dataweave", "dw", "dwl"]) {
      const htmlDark = highlighter.codeToHtml(sample, { lang, theme: "github-dark" });
      const htmlLight = highlighter.codeToHtml(sample, { lang, theme: "github-light" });
      const tokens = highlighter.codeToTokens(sample, { lang, theme: "github-dark" });
      const line2Colors = tokens.tokens[2].map((t) => `${t.content}:${t.color}`);
      const spanCount = (htmlDark.match(/<span/g) || []).length;
      aliasResults[lang] = {
        spanCount,
        darkHasBg: htmlDark.includes("background-color:"),
        lightDiffersFromDark: htmlDark !== htmlLight,
        multilineCommentLine3: line2Colors,
      };
    }
    highlighter.dispose();
    return { label, engineName, ok: true, scopeName: grammar.scopeName, loaded, aliasResults };
  } catch (err) {
    return {
      label,
      engineName,
      ok: false,
      scopeName: grammar.scopeName,
      error: `${err.name}: ${err.message}`,
    };
  }
}

const out = [];
for (const [label, filePath] of Object.entries(candidates)) {
  out.push(
    await testCandidate(
      label,
      filePath,
      "oniguruma-wasm",
      () => createOnigurumaEngine(import("shiki/wasm"))
    )
  );
  out.push(
    await testCandidate(
      label,
      filePath,
      "javascript-strict",
      () => createJavaScriptRegexEngine({ forgiving: false })
    )
  );
  out.push(
    await testCandidate(
      label,
      filePath,
      "javascript-forgiving",
      () => createJavaScriptRegexEngine({ forgiving: true })
    )
  );
}

console.log(JSON.stringify(out, null, 2));
