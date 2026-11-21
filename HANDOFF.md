# Handoff

## Shipped
Repo: https://github.com/that-armadillo/loom (private). Work on feature branches, squash-merge PRs into `main`.

- Phase 1–2 (ee55da4, now the base of `main`): engine, soft gradients recipe, Shuffle, PNG download, URL state, Copy link.
- Phase 3 (PR #1, merged as cae3340): settings panel with palette picker, Density / Scale / Grain sliders and a lock per setting.
  - `src/core/settings.ts`: settings derived from seed unless locked
  - `src/core/state.ts`: `locked` in URL (`p`, `n`, `z`, `g`) + pure transitions `withSeed`, `withSetting`, `toggleLock`
  - `src/SettingsPanel.tsx`, panel styles in `src/styles.css` (right column ≥900px, below the preview on phones)
  - Rendering is coalesced to one per frame; a slider drag is one history entry.

- CI (`chore/ci`): `.github/workflows/ci.yml` runs typecheck, lint, tests and build on PRs and pushes to `main`.

- Phase 4 (`feat/flow-field`, stacked on `chore/ci`): second recipe `src/recipes/flow.ts` (noise-driven flow lines, laid out in short-side units so preview = export), a Style switch at the top of the settings panel, `withRecipe` transition. Switching style keeps seed and locks. `flowLayout` is pure and tested (22 tests).

## Commands
- `npm run dev`: dev server (preview config uses port 5179)
- `npm test`: Vitest (22 tests)
- `npx tsc -b --noEmit`: typecheck
- `npm run build`: production build

- `feat/smooth-drag`: while a slider moves, a draft render (1/3 size, 120px colour field) takes ~18 ms instead of ~100 ms; the full render follows 150 ms after the slider stops, and Download always exports full quality.

## Open items
- Shuffle and palette clicks still do a ~100 ms full render on the main thread. A Web Worker (OffscreenCanvas) would help once Phase 4 recipes get heavier.
- Density/scale now drive the recipe, so images for a given seed differ from the Phase 1 commit. Nothing was shared yet, so `version` stays 1.
- Not checked: the same link on a second device; Download on iOS Safari.
- Not deployed to Vercel yet.

## Next steps
Phase 4 continues: a third recipe (waves or constellations). Then Phase 5, see PLAN.md.
