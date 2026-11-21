# Handoff

## Shipped
Repo: https://github.com/that-armadillo/loom (private). Work on feature branches, squash-merge PRs into `main`.

- Phase 1–2 (ee55da4, now the base of `main`): engine, soft gradients recipe, Shuffle, PNG download, URL state, Copy link.
- Phase 3 (PR #1, merged as cae3340): settings panel with palette picker, Density / Scale / Grain sliders and a lock per setting.
  - `src/core/settings.ts`: settings derived from seed unless locked
  - `src/core/state.ts`: `locked` in URL (`p`, `n`, `z`, `g`) + pure transitions `withSeed`, `withSetting`, `toggleLock`
  - `src/SettingsPanel.tsx`, panel styles in `src/styles.css` (right column ≥900px, below the preview on phones)
  - Rendering is coalesced to one per frame; a slider drag is one history entry.

## Commands
- `npm run dev`: dev server (preview config uses port 5179)
- `npm test`: Vitest (18 tests)
- `npx tsc -b --noEmit`: typecheck
- `npm run build`: production build

## Open items
- A full-size render takes ~100 ms, so slider drags update at ~8–10 fps. Fine, but a quick low-res preview while dragging (or a Web Worker) would make it feel smooth.
- Density/scale now drive the recipe, so images for a given seed differ from the Phase 1 commit. Nothing was shared yet, so `version` stays 1.
- Not checked: the same link on a second device; Download on iOS Safari.
- Not deployed to Vercel yet.
- No CI: PRs report no checks. A GitHub Action running typecheck + tests would make `/ship`'s check step meaningful.

## Next steps
Phase 4: a second recipe (flow fields). See PLAN.md.
