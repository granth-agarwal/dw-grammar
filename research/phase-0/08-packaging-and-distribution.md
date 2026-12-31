# 08 — Package and Distribution Strategy

> **Accessed:** 2026-12-30

## 1. Recommended Tooling & Workspace Decisions

| Area | Recommendation | Rationale |
| --- | --- | --- |
| **Package manager** | **pnpm** (`pnpm@11.x` already configured in workspace `package.json`) | Fast, strict dependency isolation, native workspace protocol (`workspace:*`). |
| **Workspace config** | `pnpm-workspace.yaml` with `packages/*` (`grammar`, `shiki`, `vscode`) | Minimal, already initialized; avoid Turborepo/Nx overhead for 3 small packages. |
| **Language / Build** | TypeScript (`strict: true`), lightweight build (`tsc` or `tsup`) only for `packages/shiki`; plain build script copying `dataweave.tmLanguage.json` into `packages/vscode/syntaxes/` and bundling into `packages/shiki` | Keeps build < 1–2 seconds with minimal deps. |
| **Module format** | **ESM-first** with TypeScript `.d.ts` declarations (dual ESM+CJS optional via `tsup` ONLY if CJS consumers report need; Shiki v1+ is ESM-first) | Matches Shiki, Astro, VitePress, unified, and modern Node (`>=18` / `>=20`). |
| **Versioning & Releases** | **Simple single-version lockstep + GitHub Actions** for v1 (defer Changesets until multiple packages evolve independently!) | With 3 tightly coupled packages shipping from one canonical grammar, Changesets adds ceremony without value initially. Re-evaluate post-v1 if `packages/obsidian` or independent ports ship. |
| **CI/CD** | GitHub Actions: `pnpm test`, `pnpm validate`, `pnpm build`, VSIX packaging dry-run (`@vscode/vsce package --no-dependencies`), Shiki dual-engine test | Free for public OSS repos; automates release artifacts on tag push. |
| **Artifact sync** | `packages/vscode/syntaxes/dataweave.tmLanguage.json` (and any JSON embedded/re-exported by `packages/shiki`) is **generated at build time** from `packages/grammar` and gitignored or verified fresh in CI (`git diff --exit-code`) | Prevents drifting manual copies! |

## 2. Package Naming & Availability Check

| Target | Candidate Name / ID | Public Availability Check (2026-12-30) | Confidence |
| --- | --- | --- | --- |
| npm (grammar) | `@dataweave-syntax/grammar` | `site:npmjs.com "@dataweave-syntax"` → **0 matches** | **Unverified org ownership** (scope may be free; verify directly on `npmjs.com` before publishing — do NOT reserve during Phase 0) |
| npm (Shiki) | `@dataweave-syntax/shiki` | `site:npmjs.com "shiki-dataweave" OR "@dataweave-syntax"` → **0 matches** | **Unverified org ownership** |
| npm (unscoped alt) | `dataweave-syntax` | `site:npmjs.com "dataweave-syntax"` → **0 matches** | **Unverified** (direct registry check needed) |
| npm (current draft scope) | `@dw-grammar/grammar` | `site:npmjs.com "@dw-grammar"` → **0 matches** | **Unverified** (`dataweave-syntax` is clearer & matches repo goal) |
| VS Code Marketplace | `<publisher>.dataweave-syntax` | **`carlosxfelipe.dataweave-syntax` ALREADY EXISTS!** (different publisher, same extension slug `dataweave-syntax` is allowed per-publisher, but visually confusing in search!) | `VERIFIED` collision on display slug |
| VS Code Marketplace (alternative) | `<publisher>.dataweave-syntax-highlighting` or `<publisher>.dataweave-markdown-syntax` | `UNVERIFIED` | Differentiate title & slug cleanly from `carlosxfelipe.dataweave-syntax` |
| Open VSX Registry | Same `<publisher>.<ext-id>` | `UNVERIFIED` — no official MuleSoft extension present; verify namespace claim rules (`open-vsx.org` requires Eclipse/Open VSX publisher agreement + GitHub-verified namespace) | `UNVERIFIED` |

## 3. Dependency Boundaries

- **`packages/grammar`** (`@dataweave-syntax/grammar`): **Zero runtime dependencies.** Ships `dataweave.tmLanguage.json`, `LICENSE`, `THIRD_PARTY_NOTICES.md`, `README.md`, and optional `language-configuration.json`.
- **`packages/shiki`** (`@dataweave-syntax/shiki`): **Zero heavy runtime dependencies** (declare `shiki` / `@shikijs/types` as `peerDependencies` optional or type-only devDep). Exports a plain `LanguageRegistration`-compatible object (`dataweaveLanguage`) so consumers get full typing without bundling Shiki twice or dragging in WASM.
- **`packages/vscode`**: **Zero runtime dependencies** (pure declarative grammar + language configuration + Markdown injection extension — NO activation script/JS bundle needed at all!). Ships `.vsix` containing copied grammar, injection grammar, `language-configuration.json`, `LICENSE`, and `THIRD_PARTY_NOTICES.md`.

## 4. Publishing Channels

1. **npm:** `npm publish --access public` with npm **Trusted Publishing / Provenance** (`--provenance` via GitHub Actions OIDC).
2. **VS Code Marketplace:** `@vscode/vsce publish` (requires Azure DevOps Personal Access Token + publisher profile).
3. **Open VSX Registry:** `ovsx publish` (requires Open VSX publisher namespace + access token).
4. **GitHub Releases:** Attach `.vsix` binary directly for air-gapped/enterprise installs and manual Cursor/Windsurf/VSCodium installation.

## 5. Minimum `LanguageRegistration` Contract for `@dataweave-syntax/shiki`

```ts
export const dataweaveLanguage = {
  ...grammar, // dataweave.tmLanguage.json (scopeName: "source.data-weave")
  name: "dataweave",
  aliases: ["dw", "dwl"],
} as const;
```

*(Exact Shiki v1/v2/v3 field requirements — e.g., `name` vs `id` and `scopeName` top-level placement — should be verified against the exact installed Shiki major version in Phase 1 Milestone 2.)*
