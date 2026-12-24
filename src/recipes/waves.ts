import type { Ctx2D } from '../core/canvas'
import { hexToOklab, writeOklabAsRgb, type Oklab } from '../core/color'
import { createNoise2D } from '../core/noise'
import { colorOrder, type Palette } from '../core/palettes'
import { int, range, rngFor } from '../core/random'
import type { Recipe } from './types'

/**
 * Waves: overlapping ridges stacked from back to front, like layered dunes
 * or distant hills. Each layer is a noise-shaped edge filled down to the
 * bottom; colours step through the palette in Oklab, so the stack fades
 * smoothly. Laid out in units of the short side, so preview = export.
 */

/** Samples across the width per unit. */
const SAMPLES_PER_UNIT = 90

export interface WavesOptions {
  /** 0-1: how many layers. */
  density: number
  /** 0-1: how long the waves are. */
  scale: number
}

export interface WaveLayer {
  color: Oklab
  /** y of the top edge at each sample, in units. Sample i is at x = i / SAMPLES_PER_UNIT. */
  edge: number[]
}

export interface WavesLayout {
  ground: Oklab
  layers: WaveLayer[]
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export function wavesLayout(
  seed: string,
  opts: WavesOptions,
  aspect: number,
  colors: readonly string[],
  fixedRoles = false,
): WavesLayout {
  const { density, scale } = opts
  const W = aspect >= 1 ? aspect : 1
  const H = aspect >= 1 ? 1 : 1 / aspect

  const layout = rngFor(seed, 'layout')
  const lab = colors.map(hexToOklab)
  const order = colorOrder(layout, lab.length, fixedRoles)
  const ground = lab[order[0]]
  // Layer colours run through the accents ordered by lightness, so the
  // stack reads as depth rather than a random stripe pattern.
  const accents = order
    .slice(1, 1 + int(layout, 3, 4))
    .map((i) => lab[i])
    .sort((a, b) => a[0] - b[0])
  if (layout() < 0.5) accents.reverse()

  const count = 4 + Math.round(density * 8)
  const warp = rngFor(seed, 'warp')
  const noise = createNoise2D(warp)
  const wavelength = lerp(0.7, 2.2, scale)
  const freq = range(warp, 0.8, 1.2) / wavelength
  const amp = range(warp, 0.07, 0.16)
  const phase = range(warp, 0, 100)
  const tilt = range(warp, -0.12, 0.12)

  const n = Math.ceil(W * SAMPLES_PER_UNIT) + 1
  const layers: WaveLayer[] = []
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1)
    const pos = accents.length - 1
    const k = Math.min(Math.floor(t * pos), pos - 1)
    const f = t * pos - k
    const a = accents[k]
    const b = accents[k + 1] ?? a
    const color: Oklab = [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]

    // Front layers sit lower and swing wider.
    const baseY = lerp(0.18 * H, 0.9 * H, t)
    const swing = amp * lerp(0.6, 1.4, t)
    const edge: number[] = []
    for (let s = 0; s < n; s++) {
      const x = s / SAMPLES_PER_UNIT
      edge.push(baseY + tilt * (x - W / 2) + swing * noise(x * freq + phase, i * 3.7))
    }
    layers.push({ color, edge })
  }
  return { ground, layers }
}

function css([L, A, B]: Oklab): string {
  const px = new Uint8ClampedArray(4)
  writeOklabAsRgb(L, A, B, px, 0)
  return `rgb(${px[0]} ${px[1]} ${px[2]})`
}

function drawWaves(ctx: Ctx2D, seed: string, width: number, height: number, palette: Palette, opts: WavesOptions) {
  const unit = Math.min(width, height)
  const { ground, layers } = wavesLayout(seed, opts, width / height, palette.colors, palette.ink !== undefined)
  const H = height / unit

  ctx.save()
  ctx.fillStyle = css(ground)
  ctx.fillRect(0, 0, width, height)
  ctx.scale(unit, unit)
  for (const layer of layers) {
    ctx.fillStyle = css(layer.color)
    ctx.beginPath()
    ctx.moveTo(0, H + 0.05)
    layer.edge.forEach((y, s) => ctx.lineTo(s / SAMPLES_PER_UNIT, y))
    ctx.lineTo(width / unit + 0.05, layer.edge[layer.edge.length - 1])
    ctx.lineTo(width / unit + 0.05, H + 0.05)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()
}

export const waves: Recipe = {
  id: 'waves',
  name: 'Waves',
  version: 1,
  draw(ctx, { seed, width, height, palette, density, scale }) {
    drawWaves(ctx, seed, width, height, palette, { density, scale })
  },
}
