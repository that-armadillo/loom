# Handoff

## Shipped
Repo: https://github.com/that-armadillo/loom (private). Live: https://loom-wallpapers.vercel.app/ (Vercel, imported from the repo, deploys on merge to `main`). Work on feature branches, squash-merge PRs into `main`.

- Phase 1–2 (ee55da4, now the base of `main`): engine, soft gradients recipe, Shuffle, PNG download, URL state, Copy link.
- Phase 3 (PR #1, merged as cae3340): settings panel with palette picker, Density / Scale / Grain sliders and a lock per setting.
  - `src/core/settings.ts`: settings derived from seed unless locked
  - `src/core/state.ts`: `locked` in URL (`p`, `n`, `z`, `g`) + pure transitions `withSeed`, `withSetting`, `toggleLock`
  - `src/SettingsPanel.tsx`, panel styles in `src/styles.css` (right column ≥900px, below the preview on phones)
  - Rendering is coalesced to one per frame; a slider drag is one history entry.

- CI (PR #4): `.github/workflows/ci.yml` runs typecheck, lint, tests and build on PRs and pushes to `main`.

- Phase 4 (PR #4): second recipe `src/recipes/flow.ts` (noise-driven flow lines, laid out in short-side units so preview = export), a Style switch at the top of the settings panel, `withRecipe` transition. Switching style keeps seed and locks. `flowLayout` is pure and tested (26 tests).

- Third recipe (PR #4): `src/recipes/waves.ts`, layered ridges stepping through the palette in Oklab (density = layers, scale = wavelength). Recipe names shortened to Soft / Flow / Waves to fit the Style switch. 24 tests.

- Phase 5 (PR #6): Size switch (Phone / Desktop 2560×1440 / Ultrawide 3440×1440 / Square 2048²) in the settings panel, `withSize` transition (keeps seed and locks, `d` in URL), and a Today button that sets the seed to the local date. 26 tests.

- Phase 5 look and feel (PR #7, #8): buttons stay on one row below 480px; kept the quiet dark UI, wallpaper settles in with a 450 ms fade on shuffle/style/size/palette changes (not on slider drags, off with reduced motion), wider wordmark spacing, hover/focus states. A warmer "character" direction was mocked and not chosen.

- Lock-screen preview (branch `lock-screen-preview`, not merged yet): a Preview switch (Plain / Lock screen) in the settings panel draws a live clock, date and the usual lock-screen furniture over the preview, in the export's own pixel space (`src/LockScreenOverlay.tsx`, SVG in a `.frame` wrapper that shrink-wraps the canvas). Phone size only: the switch is hidden for other sizes. The background glow is now one neutral grey for every palette (was a wash of the palette's first colour; it changed with each palette and distracted). Segment selection now switches instantly (the 150 ms cross-fade read as a flicker). It's a per-browser preference (`localStorage`), not in the URL, and never in the download.

## Commands
- `npm run dev`: dev server (preview config uses port 5179)
- `npm test`: Vitest (26 tests)
- `npx tsc -b --noEmit`: typecheck
- `npm run build`: production build

- Smooth drag (PR #3): while a slider moves, a draft render (1/3 size, 120px colour field) takes ~18 ms instead of ~100 ms; the full render follows 150 ms after the slider stops, and Download always exports full quality.

## Open items
- Shuffle and palette clicks still do a ~100 ms full render on the main thread. A Web Worker (OffscreenCanvas) would help once Phase 4 recipes get heavier.
- Density/scale now drive the recipe, so images for a given seed differ from the Phase 1 commit. Nothing was shared yet, so `version` stays 1.
- CI ran green on PR #4 (first run).
- Not checked: the same link on a second device; Download on iOS Safari.
- Not checked: ultrawide exports (~5M px) on older phones; 390px layout after the look-and-feel PR.

## Next steps
- Check a shared link on a second device (canvas output can differ slightly between GPUs/browsers).
- Optional, see PLAN.md: iOS Share-sheet save, contact-sheet view, editable seed text, Web Worker rendering, Constellations as a fourth recipe.
