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

export function renderWallpaper(canvas: HTMLCanvasElement, state: WallpaperState): void {
  const { width, height } = SIZES[state.size]
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D is not available')

  const settings = resolveSettings(state.seed, state.locked)
  RECIPES[state.recipe].draw(ctx, {
    seed: state.seed,
    width,
    height,
    palette: paletteById(settings.palette),
    density: settings.density / 100,
    scale: settings.scale / 100,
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
