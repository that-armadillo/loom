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

- Lock-screen preview (PR #11, merged as c9a2556): a Preview switch (Plain / Lock screen), shown only for Phone size, draws a live clock, date, camera cutout, quick-action buttons and home bar over the preview (`src/LockScreenOverlay.tsx`, SVG in the export's pixel space inside a `.frame` wrapper that shrink-wraps the canvas). Per-browser preference (`localStorage`), not in the URL, never in the download.
- Same PR: the background glow is one neutral grey for every palette (the palette-tinted wash was distracting), and segmented controls switch selection instantly (the 150 ms cross-fade read as a flicker).

- Smooth mobile (PR #13, merged): rendering moved to a Web Worker (`src/renderWorker.ts`, `src/renderer.ts`; the visible canvas is handed over with `transferControlToOffscreen`, main-thread fallback where unsupported). Only the latest request is drawn. During a slider drag the main thread never blocked over one frame (17 ms) in a test. Full render now follows on slider release (or 600 ms still), URL replaces are debounced 250 ms (Safari rate-limits `replaceState`). On phones (<900px) the settings work like a photo editor: one tool at a time (Style, Size, Palette, Density, Scale, Grain tabs above the buttons), in a fixed 84px area so the preview doesn't jump; nothing scrolls and the preview gets ~590px of an 844px screen (was ~380px). Seed moves next to the wordmark. Desktop column unchanged. Other options considered: pull-up sheet, full-screen preview with floating panel.
  - Download goes through the worker (`convertToBlob`). The canvas element only gets its first size from React; the worker resizes it after that.

- Library, sharing and more (PR #15, merged as fac0bb4):
  - **Save / share**: on touch devices (`pointer: coarse` + `navigator.canShare` with files) the Download button becomes **Save** and opens the share sheet ("Save Image" → Photos); if the browser refuses the share it falls back to a download. Button shows Saving… / Saved / Failed; a toast explains an export failure. The worker now exports anything the screen isn't showing on a scratch `OffscreenCanvas` (no flash of another image) and catches `convertToBlob` failures (before, a failed export left the promise hanging).
  - **Favourites** (`src/favourites.ts`): heart in the header, stored in `localStorage` (`loom.favourites`, newest first, max 60) as the same query string a shared link uses.
  - **Explore / Saved sheet** (`src/Library.tsx`, grid icon in the header): a 3×3 contact sheet of new seeds in the current style, size, tone and locks ("More" for a new batch), plus the saved list. Thumbnails are full-recipe renders at 260px via `renderThumbnail` in `src/core/render.ts`, one per frame.
  - **Light / dark pair** (`src/core/tone.ts`): Tone switch (Auto / Light / Dark) shifts the palette's lightness in Oklab, same layout. "Save light + dark" exports both (one share sheet with two files, or two downloads). URL key `t` only when not auto, so existing links are unchanged.
  - **Editable seed**: the seed is a text field (Enter/blur applies, Esc reverts). Date seeds (from Today) get ‹ › buttons for the previous/next day (`shiftDaySeed`).
  - **Sizes**: iPhone (renamed from Phone, id `phone`), Android 1080×2400, iPad 2048×2732, Desktop, Ultrawide, Square, and **Custom** (URL `w`, `h`; 320–6000 px per side, 24M px total, clamped in `clampDims`). Lock-screen preview still only for the iPhone size.
  - **Fourth recipe, Stars** (`src/recipes/stars.ts`): noise-clustered glowing stars joined by faint lines over soft washes; density = star count (max 1500), scale = star size and link reach.
  - **UI**: undo/redo buttons in the header (the browser's Back/Forward, with a position index `i` kept in `history.state`; Cmd/Ctrl+Z and Shift+Cmd/Ctrl+Z); slider value bubble while dragging and double-click to hand a slider back to the seed; locks made visible (a "· locked" tag, a dot on locked tabs on phones, a "Shuffle keeps: …  Unlock all" line, and a one-time toast the first time a change locks a setting).
  - No existing seed renders differently (new URL keys are additive), so `version` stays 1.

- **Worlds** (branch `claude/fervent-lovelace-p1oy7y`): a World picker (None by default) that keeps Shuffle inside a franchise mood. Spider-Man (web), Fallout (vault door, starbursts, scanlines), Deus Ex: Mankind Divided (breaking triangles), The X-Files (light beam over pines), Mass Effect (gate over a planet), Invincible (speed lines, ink splash), Skyrim (two moons, aurora, peaks).
  - `src/core/worlds.ts` is data: 2-3 palettes, the style it switches to, a motif, optional slider ranges. `src/motifs/*` draws the motif between recipe and grain, in short-side units; Density and Scale drive it too.
  - A palette with `ink` (world palettes only) fixes the colour roles: `colors[0]` is always the ground, the rest are accents in order, and `ink` is what the motif draws with. An ordinary palette picked inside a world lends its lightest and darkest colours instead.
  - Decisions: the real franchise names are used as labels (owner's choice); shapes stay abstract, with no logos, characters or traced artwork. Entering a world drops a locked palette and sets the style; both can be changed after. Slider locks stay.
  - URL key `f`, only when set. World palettes are not in `PALETTES`, because seeds pick by position there. All earlier golden tests pass unchanged, so `version` stays 1.
  - To add a world: an entry in `worlds.ts`, plus a motif file only if no existing one fits, then `npx vitest run -u` and check that only new snapshots were added.
  - Five more worlds (branch `claude/adoring-tesla-0rry3b`): Star Wars (`giant`: ringed planet over dunes), Daredevil (`echo`: rings of sound over rooftops in rain), The Lord of the Rings (`boughs`: curling gilded branches from two corners), Supernatural (`road`: empty road, poles and lightning), The Hunger Games (`kindling`: bare woods lit by a fire, with sparks). All are original scenes that suggest the mood, with nothing copied from the films or shows. They come last in `WORLDS`. Long names on phone cards are now cut with an ellipsis. Only new snapshots were added, so URL `version` stays 1.
  - Not checked on a real phone. The X-Files, Mass Effect and dark palettes are dark by nature, so Tone: Dark makes them very dark.

- **Phone redesign** (branch `claude/lucid-galileo-a1rjbc`): the phone layout (<900px) was cramped (30px tabs, 34px icons, eight text tabs in one row). Desktop keeps its layout and shares only the new wordmark and wording.
  - **Structure**: a large preview, a row of six icon tools, and one action bar (Favourite, Shuffle, Save). The tray starts closed. Tap a tool to open it and tap again to close it. All tools share one tray height, so the preview does not jump between them.
  - **Tools**: World, Style and Tone show cards with this wallpaper in each option. Density, Scale and Grain are together under Detail. Size shows shapes, with the lock-screen preview as a switch.
  - **More menu** (`src/MoreMenu.tsx`, native popover): the seed, Today, Copy link and Unlock all. These moved off the main screen on phones.
  - **Art style**: weaving. Shuffle is a shuttle (`src/ActionBar.tsx`), the thread through the bar uses the wallpaper's palette, and palettes are spools. The thread is the only colour outside the wallpaper; the background stays neutral.
  - **Sizes**: every phone control is at least 44px to touch, and text fields are 16px so iOS does not zoom on focus. `viewport-fit=cover` makes the safe-area insets work.
  - Shuffle does not move or animate, by the owner's choice. An earlier version slid the shuttle and redrew the thread. Now it only darkens when pressed.
  - **Mass Effect motif** (`src/motifs/relay.ts`): redrawn to look more like the gates in the game, at the owner's request. It has a dark plated body, two long arms with a lit slot between them, and larger rings. Position, tilt and planet use the same random draws. Existing Mass Effect links show the new gate. Only the `relay` golden snapshot changed, and URL `version` stays 1.
  - `src/Thumbnail.tsx` draws thumbnails for the panel and the library, one per frame. Before, a grid drew in one frame.
  - The "Saved" tab is now "Favourites", because "Save" exports the image.
  - Checked in Chromium at 320, 360, 393 and 430px wide and in landscape at 320px tall. Not checked in Safari or on a real phone. Phones wider than 900px in landscape still get the desktop layout.

## Commands
- `npm run dev`: dev server (preview config uses port 5179)
- `npm test`: Vitest (51 tests)
- `npm run typecheck` (`tsc -b --noEmit`), `npm run lint` (oxlint), `npm run build`
- `npm run build`: production build

- Smooth drag (PR #3): while a slider moves, a draft render (1/3 size, 120px colour field) takes ~18 ms instead of ~100 ms; the full render follows 150 ms after the slider stops, and Download always exports full quality.

## Open items
- **Audit (Dec 2026)**, all confirmed in code; fixed on the feature branch except the last two:
  - Lock-screen overlay text was always white. Fixed: the renderer reports the brightness of the top third after each draw (`topLuma`), and the overlay switches to dark ink above 0.6.
  - Phone landscape left a ~136 px preview. Fixed: a landscape rule (short screens under 900 px wide) puts the preview left and tools plus buttons in a 340 px column right.
  - No golden tests. Fixed: `golden output` in `core.test.ts` pins a hash per recipe, derived settings and tones. A failure means existing shared links changed: bump the recipe `version` and the URL `version`, or restore the output. URL `version` stays 1.
  - A failed export hung forever. Fixed, with a toast.
  - Open: output uses `Math.cbrt` / `**` / trig, so the same link may differ by a level on another GPU or engine. **Seen for real:** the flow layout hashed differently on the Linux CI runner than on a Mac (last float digits), so golden hashes round numbers to 4 decimals. The visible effect of such differences is unchecked; needs a second device.
  - Open: iOS Safari download and share could not be tried without a device.
- Not checked on a real device for the new branch: the share sheet (Safari may need a fresh tap after a slow export; it then falls back to a download), saving to Photos, and the export-failure toast (could not be triggered in the preview).
- Stars links were made a little stronger (alpha 0.18 + 0.5×strength); tune in `stars.ts` if wanted.
- Not checked on a real phone: worker smoothness, Download on iOS Safari via the worker blob, phone landscape (short screen, small preview).
- Density/scale now drive the recipe, so images for a given seed differ from the Phase 1 commit. Nothing was shared yet, so `version` stays 1.
- CI ran green on PR #4 (first run).
- Not checked: the same link on a second device; Download on iOS Safari.
- Not checked: ultrawide exports (~5M px) on older phones; 390px layout after the look-and-feel PR.

- Not checked: lock-screen preview on a real phone; overlay text is always white, so it may be hard to read on very light wallpapers.

## Next steps
- Check a shared link on a second device (canvas output can differ slightly between GPUs/browsers).
- From a look at similar apps (Nov 2026), users most praise device-fit wallpapers, simple controls and easy saving: Share-sheet save to Photos, favourites (seeds stored locally) and a light/dark pair from one seed are the strongest next picks.
- Done on the feature branch (see Shipped): Share-sheet save, favourites, light/dark pair, contact sheet, editable seed, more sizes, Stars recipe, daily stepper.
- Next: test the branch on a real phone (share sheet, Photos, landscape, overlay on light wallpapers), run `/ship`, and merge. After that: favourites export/import, a PWA manifest.
