import { MOTIFS } from '../motifs'
import { RECIPES } from '../recipes'
import { paletteById, resolveSettings } from './settings'
import { rngFor, type Rng } from './random'
import { makeCanvas, type Ctx2D } from './canvas'
import type { Palette } from './palettes'
import { hexToOklab } from './color'
import { tonePalette } from './tone'
import { stateDims, type WallpaperState } from './state'
import { worldById } from './worlds'

/** Grain at slider 100. */
const MAX_GRAIN = 0.1

/**
 * Monochrome film grain, added equally to R, G and B. Also acts as
 * dithering, which hides banding in the smooth gradients underneath.
 */
export function addGrain(data: Uint8ClampedArray, rng: Rng, amount: number): void {
  const strength = amount * 255
  for (let i = 0; i < data.length; i += 4) {
    // Sum of two uniforms: a cheap triangular distribution, softer than flat noise.
    const n = (rng() + rng() - 1) * strength
    data[i] += n
    data[i + 1] += n
    data[i + 2] += n
  }
}

/** Draft renders work at this fraction of the export size. */
const DRAFT_SCALE = 1 / 3

/**
 * Draws the wallpaper at full export size. With `draft`, it renders at a
 * third of the size (and recipes may use a coarser field), then upscales, for live feedback
 * while a slider is dragged. The grain looks coarser in a draft, so a full
 * render should follow once the drag settles.
 */
export function renderWallpaper(canvas: HTMLCanvasElement | OffscreenCanvas, state: WallpaperState, draft = false): void {
  const { width, height } = stateDims(state)
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
  const ctx = canvas.getContext('2d') as Ctx2D | null
  if (!ctx) throw new Error('Canvas 2D is not available')

  if (!draft) {
    drawAt(ctx, state, width, height, false)
    return
  }
  const small = makeCanvas(Math.round(width * DRAFT_SCALE), Math.round(height * DRAFT_SCALE))
  const sctx = small.getContext('2d') as Ctx2D | null
  if (!sctx) throw new Error('Canvas 2D is not available')
  drawAt(sctx, state, small.width, small.height, true)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'low'
  ctx.drawImage(small, 0, 0, width, height)
}

/** Motif colours for a palette without its own: the lightest and the darkest. */
function inkFor(palette: Palette): [string, string] {
  const byLight = [...palette.colors].sort((a, b) => hexToOklab(b)[0] - hexToOklab(a)[0])
  return [byLight[0], byLight[byLight.length - 1]]
}

function drawAt(
  ctx: Ctx2D,
  state: WallpaperState,
  width: number,
  height: number,
  draft: boolean,
): void {
  const world = worldById(state.world)
  const settings = resolveSettings(state.seed, state.locked, world)
  const palette = tonePalette(paletteById(settings.palette), state.tone)
  RECIPES[state.recipe].draw(ctx, {
    seed: state.seed,
    width,
    height,
    palette,
    density: settings.density / 100,
    scale: settings.scale / 100,
    draft,
  })

  if (world) {
    const unit = Math.min(width, height)
    ctx.save()
    ctx.scale(unit, unit)
    MOTIFS[world.motif](ctx, {
      seed: state.seed,
      W: width / unit,
      H: height / unit,
      ink: palette.ink ?? inkFor(palette),
      density: settings.density / 100,
      scale: settings.scale / 100,
    })
    ctx.restore()
  }

  if (settings.grain > 0) {
    const image = ctx.getImageData(0, 0, width, height)
    addGrain(image.data, rngFor(state.seed, 'grain'), (settings.grain / 100) * MAX_GRAIN)
    ctx.putImageData(image, 0, 0)
  }
}

/**
 * A small, full-recipe render for contact sheets and the saved list. Recipes
 * lay out in short-side units, so this matches the real wallpaper's look.
 */
export function renderThumbnail(canvas: HTMLCanvasElement | OffscreenCanvas, state: WallpaperState, longSide: number): void {
  const { width, height } = stateDims(state)
  const k = longSide / Math.max(width, height)
  const w = Math.max(1, Math.round(width * k))
  const h = Math.max(1, Math.round(height * k))
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d') as Ctx2D | null
  if (!ctx) throw new Error('Canvas 2D is not available')
  drawAt(ctx, state, w, h, false)
}

/**
 * Average brightness (0-1) of the top third of the picture, where a lock
 * screen puts its clock. Cheap: the region is shrunk to 16x16 first.
 */
export function topLuma(canvas: HTMLCanvasElement | OffscreenCanvas): number {
  const small = makeCanvas(16, 16)
  const ctx = small.getContext('2d') as Ctx2D | null
  if (!ctx || canvas.width === 0 || canvas.height === 0) return 0
  ctx.drawImage(canvas, 0, 0, canvas.width, canvas.height * 0.33, 0, 0, 16, 16)
  const d = ctx.getImageData(0, 0, 16, 16).data
  let sum = 0
  for (let i = 0; i < d.length; i += 4) sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]
  return sum / (16 * 16 * 255)
}
