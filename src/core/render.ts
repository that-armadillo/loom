import { RECIPES } from '../recipes'
import { paletteById, resolveSettings } from './settings'
import { rngFor, type Rng } from './random'
import { SIZES } from './sizes'
import type { WallpaperState } from './state'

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
export function renderWallpaper(canvas: HTMLCanvasElement, state: WallpaperState, draft = false): void {
  const { width, height } = SIZES[state.size]
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D is not available')

  if (!draft) {
    drawAt(ctx, state, width, height, false)
    return
  }
  const small = document.createElement('canvas')
  small.width = Math.round(width * DRAFT_SCALE)
  small.height = Math.round(height * DRAFT_SCALE)
  const sctx = small.getContext('2d')
  if (!sctx) throw new Error('Canvas 2D is not available')
  drawAt(sctx, state, small.width, small.height, true)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'low'
  ctx.drawImage(small, 0, 0, width, height)
}

function drawAt(
  ctx: CanvasRenderingContext2D,
  state: WallpaperState,
  width: number,
  height: number,
  draft: boolean,
): void {
  const settings = resolveSettings(state.seed, state.locked)
  RECIPES[state.recipe].draw(ctx, {
    seed: state.seed,
    width,
    height,
    palette: paletteById(settings.palette),
    density: settings.density / 100,
    scale: settings.scale / 100,
    draft,
  })

  if (settings.grain > 0) {
    const image = ctx.getImageData(0, 0, width, height)
    addGrain(image.data, rngFor(state.seed, 'grain'), (settings.grain / 100) * MAX_GRAIN)
    ctx.putImageData(image, 0, 0)
  }
}

/** The ground-ish colour of a wallpaper, for tinting the UI around it. */
export function ambientColor(state: WallpaperState): string {
  return paletteById(resolveSettings(state.seed, state.locked).palette).colors[0]
}
