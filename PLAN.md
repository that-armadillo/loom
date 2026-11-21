# Loom: plan

A browser tool that weaves wallpapers from code. No AI calls, no backend, no accounts.

**Core idea:** a wallpaper is a **seed + a recipe + settings**. The same inputs always give the same image, and sharing, saving and exporting all come from that.

## Architecture decisions (already built)

| Decision | Why |
|---|---|
| **Facet streams:** `rngFor(seed, 'palette' \| 'layout' \| 'warp' \| 'grain')` | Each part of a wallpaper draws from its own random stream. Changing one part never shifts the others, which makes per-setting locks almost free in Phase 3. |
| **Settings come from the seed unless locked** | `state.locked` holds only fixed settings; everything else is derived from the seed. Shuffle = new seed, same `locked`. |
| **Readable seeds** (`amber-harbor-417`) | Easy to say out loud, fine in a filename, and any typed text (a name, a date) is a valid seed. Today's seed can simply be `2026-11-21`. |
| **`v=1` in every URL**, `version` on every recipe | Tweaking a recipe silently breaks old links. A version makes that visible. Pinned-value tests catch accidental generator changes. |
| **Preview = export** | The preview canvas is rendered at full export size and scaled with CSS, so what you see is exactly what you download. |
| **Low-res colour field, upscaled + full-res grain** | Gradients are low-frequency, so they're computed on a 240px grid (fast, and the same at any output size). The grain also dithers away banding. |
| **Oklab blending + a small chroma lift** | Gradients don't turn grey or muddy in the middle. |
| **Shared palettes and grain** | Palettes and grain live outside the recipes, so switching recipe changes the *style* but keeps the *mood*. |
| **Browser Back = previous wallpaper** | Each Shuffle pushes a history entry, so you get undo for free. |

## Phases

**1. First wallpaper — ✅ built**
Canvas, seed, soft-gradient recipe, Shuffle (button + Space), PNG at phone size (1179×2556).

**2. Shareable — ✅ built (it fell out of the architecture)**
State in the URL, Copy link, Back/Forward. *Still to check:* open a link on a second device and compare (canvas output can differ slightly between GPUs/browsers; see Risks).

**3. Control — ✅ built**
Palette picker (12 curated), Density / Scale / Grain sliders (0–100), a lock per setting.
Rules: every setting follows the seed unless locked. Picking a palette or moving a slider locks it. Lock pins the value you see; unlock hands it back to the seed. Only locked settings go in the URL (`p`, `n`, `z`, `g`). A slider drag is a single Back step.
Next idea: show the seed as editable text, so typing "jonas" gives *your* wallpaper.

**4. More recipes**
Flow fields next, then waves or constellations. Recipes take the same `palette` + facet streams.

**5. Polish**
Device presets (phone / desktop / ultrawide / square), today's seed, the tool's own look and feel.

## My suggestions (not built, pick what you like)

1. **Lock-screen overlay.** A toggle that draws a faint clock + widgets over the preview, so you can judge the wallpaper where the clock actually sits. Cheap, and very wallpaper-specific.
2. **Phone save via Share sheet.** On iOS, `navigator.share({ files })` gives "Save Image" straight to Photos, which is smoother than a download into Files.
3. **Contact sheet / "loom" view.** A grid of 9–16 seeds at once, tap one to open it. Exploring is the fun part, and a grid lets you browse more than one Shuffle at a time. (I already used a throwaway version to tune the recipe.)
4. **Render in a Web Worker** (OffscreenCanvas) once recipes get heavier (flow fields), so Shuffle never stutters. Right now a render takes ~130 ms on the main thread, which is fine.
5. **Name: lean into weaving.** Recipes as "weaves", seed as "thread"? Only if it feels right. Not built.

## Open questions, with my lean

- **Phone-first or desktop too?** Phone-first: default size, layout tuned for 390px. Desktop costs little since a preset only changes width × height. Add it in Phase 5.
- **Tool UI: quiet or characterful?** Quiet for now (dark, neutral, the wallpaper is the hero, a soft neutral grey glow behind it; a palette-tinted wash was tried and dropped as distracting). Revisit in Phase 5 once there's more to look at.

## Risks

- **Cross-device determinism.** The colour field and grain are pure JS and identical everywhere. Canvas upscaling (`drawImage` smoothing) can differ by a pixel value between browsers. Invisible to the eye, but not bit-identical. If bit-exact ever matters, upscale in JS too.
- **Big exports.** A 4K/ultrawide canvas is ~35–60 MB of pixels; fine on desktop, but test on older phones.

## Portfolio angle

Randomness you can control: **lock, shuffle and share-link** as the key UX decisions, plus facet streams as the technical idea that makes locks possible.
