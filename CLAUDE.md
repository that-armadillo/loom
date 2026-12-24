# Loom

Generative wallpaper maker: React + TypeScript + Vite, with rendering in a worker. Live at https://loom-wallpapers.vercel.app/ (Vercel deploys on merge to `main`). Read `HANDOFF.md` first: it lists what shipped, the decisions behind it and the open items.

## Commands
- `npm run dev` (port 5179, strict; launch config `loom`). Start servers with `preview_start`, not Bash.
- Before every commit: `npm run typecheck`, `npm run lint` (oxlint), `npm test` and `npm run build`. CI (`.github/workflows/ci.yml`) runs the same four on PRs.

## Where things live
- `src/core/`: pure engine. `seed.ts`, `random.ts`, `noise.ts`, `palettes.ts`, `color.ts`, `sizes.ts`; `settings.ts` derives settings from the seed unless locked; `state.ts` holds URL state and the pure transitions (`withSeed`, `withSetting`, `withRecipe`, `withSize`, `toggleLock`). Tests in `src/core/core.test.ts`.
- `src/recipes/`: one file per style (`soft`, `flow`, `waves`), registered in `index.ts`, typed in `types.ts`.
- `src/core/worlds.ts`: worlds (franchise moods): palettes, style and motif each. `src/motifs/`: one file per motif, registered in `index.ts`, drawn over the recipe and under the grain.
- `src/renderer.ts` + `src/renderWorker.ts`: rendering and PNG export (`convertToBlob`) in the worker. The canvas only gets its first size from React; the worker resizes it after that.
- `src/SettingsPanel.tsx`, `src/App.tsx`, styles in `src/styles.css`.
- Phone layout (<900px, `src/usePhone.ts`): `src/ActionBar.tsx`, `src/MoreMenu.tsx`, and the phone branch of `SettingsPanel.tsx` with cards from `src/Thumbnail.tsx`.

## Rules
- Core and recipes stay pure and deterministic for a given seed. Lay recipes out in short-side units so the preview matches the export.
- URL state keys (for example `p`, `n`, `z`, `g`, `d`, `f` in `src/core/state.ts`) are in shared links: don't rename them. A change that alters output for an existing seed needs a decision about the URL `version` (see `HANDOFF.md`).
- Never add to or reorder `PALETTES`, `WORLDS[].palettes` or a recipe's random draws casually: seeds pick by position. New worlds are safe to add.
- Motifs are abstract shapes: no logos, characters or traced artwork.
- Slider drags render a draft first, then full quality after the slider stops. Download always exports full quality.
- Feature branch per change, squash-merge PRs into `main`. Update `HANDOFF.md` at the end of a session.
- macOS: `sed -i ''`.
