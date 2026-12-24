import { makeCanvas, type Ctx2D } from '../core/canvas'
import { hexToOklab, writeOklabAsRgb, type Oklab } from '../core/color'
import { createNoise2D } from '../core/noise'
import { colorOrder, type Palette } from '../core/palettes'
import { int, range, rngFor } from '../core/random'
import type { Recipe } from './types'

/**
 * Soft gradients: a handful of coloured "lights" blended in Oklab over a
 * ground colour, with a gentle noise warp so edges drift instead of
 * looking like circles.
 *
 * The colour field is low-frequency, so it's computed on a small grid
 * (FIELD_SHORT_SIDE on the short edge) and upscaled. The grid is fixed in
 * proportion to the image, so a preview and a 4K export compute the same
 * field.
 */
const FIELD_SHORT_SIDE = 240
/** Draft fields use a coarser grid: 4x fewer points. */
const DRAFT_FIELD_SHORT_SIDE = 120
/** Blending pulls colours toward grey; push chroma back out a little. */
const CHROMA_LIFT = 1.12

interface Light {
  x: number
  y: number
  /** 1 / radius², precomputed. */
  invR2: number
  color: Oklab
}

export interface SoftOptions {
  palette: Palette
  /** 0-1 */
  density: number
  /** 0-1 */
  scale: number
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export function softField(seed: string, opts: SoftOptions, fw: number, fh: number): Uint8ClampedArray<ArrayBuffer> {
  const { palette, density, scale } = opts
  const unit = Math.min(fw, fh)
  const W = fw / unit
  const H = fh / unit

  const colors = palette.colors.map(hexToOklab)
  const layout = rngFor(seed, 'layout')
  const order = colorOrder(layout, colors.length, palette.ink !== undefined)
  const ground = colors[order[0]]
  // Two or three accents read as a deliberate scheme; all five turn to mud.
  const accents = order.slice(1, 1 + int(layout, 2, 3))

  // Density adds lights; extra lights are appended, so raising density
  // keeps the existing ones where they were.
  const count = 2 + Math.round(density * 4)
  const sizeMul = lerp(0.55, 1.45, scale)
  const falloff = range(layout, 2.4, 4)
  const groundWeight = range(layout, 0.04, 0.18)
  const lights: Light[] = []
  for (let i = 0; i < count; i++) {
    const r = range(layout, 0.45, 1.05) * sizeMul
    lights.push({
      x: range(layout, -0.15 * W, 1.15 * W),
      y: range(layout, -0.15 * H, 1.15 * H),
      invR2: 1 / (r * r),
      color: colors[accents[i % accents.length]],
    })
  }

  const warpRng = rngFor(seed, 'warp')
  const noise = createNoise2D(warpRng)
  const freq = range(warpRng, 0.3, 0.75) / sizeMul
  const amount = range(warpRng, 0.2, 0.5)

  const out = new Uint8ClampedArray(fw * fh * 4)
  for (let py = 0; py < fh; py++) {
    const y = (py + 0.5) / unit
    for (let px = 0; px < fw; px++) {
      const x = (px + 0.5) / unit
      const wx = x + amount * noise(x * freq, y * freq)
      const wy = y + amount * noise(x * freq + 31.7, y * freq + 17.3)

      let wSum = groundWeight
      let L = ground[0] * groundWeight
      let A = ground[1] * groundWeight
      let B = ground[2] * groundWeight
      for (const light of lights) {
        const dx = wx - light.x
        const dy = wy - light.y
        const w = Math.exp(-(dx * dx + dy * dy) * light.invR2 * falloff)
        wSum += w
        L += light.color[0] * w
        A += light.color[1] * w
        B += light.color[2] * w
      }
      const o = (py * fw + px) * 4
      writeOklabAsRgb(L / wSum, (A / wSum) * CHROMA_LIFT, (B / wSum) * CHROMA_LIFT, out, o)
      out[o + 3] = 255
    }
  }
  return out
}

export const soft: Recipe = {
  id: 'soft',
  name: 'Soft',
  version: 1,
  draw(ctx, { seed, width, height, palette, density, scale, draft }) {
    const fieldScale = (draft ? DRAFT_FIELD_SHORT_SIDE : FIELD_SHORT_SIDE) / Math.min(width, height)
    const fw = Math.max(1, Math.round(width * fieldScale))
    const fh = Math.max(1, Math.round(height * fieldScale))
    const field = softField(seed, { palette, density, scale }, fw, fh)

    const small = makeCanvas(fw, fh)
    ;(small.getContext('2d') as Ctx2D).putImageData(new ImageData(field, fw, fh), 0, 0)

    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(small, 0, 0, width, height)
  },
}
