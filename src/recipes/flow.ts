import type { Ctx2D } from '../core/canvas'
import { createNoise2D } from '../core/noise'
import { colorOrder, type Palette } from '../core/palettes'
import { range, rngFor, int } from '../core/random'
import type { Recipe } from './types'

/**
 * Flow field: thousands of thin lines that follow a smooth noise field, like
 * combed fibre. Everything is laid out in "units" (1 unit = the short side
 * of the image), so a preview and a 4K export trace the same lines.
 */

/** Distance travelled per step, in units. */
const STEP = 0.01
const MAX_STEPS = 90

export interface FlowOptions {
  /** 0-1 */
  density: number
  /** 0-1 */
  scale: number
}

export interface FlowLine {
  /** Index into the accent list. */
  accent: number
  /** Stroke width, in units. */
  width: number
  alpha: number
  /** x0, y0, x1, y1, ... in units. */
  points: number[]
}

export interface FlowLayout {
  groundIndex: number
  /** Palette indexes used for strokes. */
  accents: number[]
  lines: FlowLine[]
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export function flowLayout(seed: string, opts: FlowOptions, aspect: number, colorCount: number, fixedRoles = false): FlowLayout {
  const { density, scale } = opts
  const W = aspect >= 1 ? aspect : 1
  const H = aspect >= 1 ? 1 : 1 / aspect

  const layout = rngFor(seed, 'layout')
  const order = colorOrder(layout, colorCount, fixedRoles)
  const groundIndex = order[0]
  const accents = order.slice(1, 1 + int(layout, 2, 3))

  const warp = rngFor(seed, 'warp')
  const noise = createNoise2D(warp)
  const sizeMul = lerp(0.6, 1.6, scale)
  const freq = range(warp, 0.7, 1.3) / sizeMul
  const swirl = range(warp, 1.1, 2.2)
  const angleAt = (x: number, y: number) => noise(x * freq, y * freq) * Math.PI * swirl

  const count = Math.round(250 + density * 1250)
  const strokes = rngFor(seed, 'strokes')
  const lines: FlowLine[] = []
  for (let i = 0; i < count; i++) {
    const x0 = range(strokes, -0.1, W + 0.1)
    const y0 = range(strokes, -0.1, H + 0.1)
    const accent = int(strokes, 0, accents.length - 1)
    const width = range(strokes, 0.0012, 0.0045)
    const alpha = range(strokes, 0.18, 0.6)
    const steps = int(strokes, 30, MAX_STEPS)

    const forward: number[] = []
    let x = x0
    let y = y0
    for (let s = 0; s < steps; s++) {
      const a = angleAt(x, y)
      x += Math.cos(a) * STEP
      y += Math.sin(a) * STEP
      forward.push(x, y)
    }
    // Trace backwards too, so a line is centred on its start point.
    const back: number[] = []
    x = x0
    y = y0
    for (let s = 0; s < steps / 2; s++) {
      const a = angleAt(x, y)
      x -= Math.cos(a) * STEP
      y -= Math.sin(a) * STEP
      back.push(x, y)
    }
    const points: number[] = []
    for (let k = back.length - 2; k >= 0; k -= 2) points.push(back[k], back[k + 1])
    points.push(x0, y0, ...forward)
    lines.push({ accent, width, alpha, points })
  }
  return { groundIndex, accents, lines }
}

function drawFlow(ctx: Ctx2D, seed: string, width: number, height: number, palette: Palette, opts: FlowOptions) {
  const unit = Math.min(width, height)
  const { groundIndex, accents, lines } = flowLayout(seed, opts, width / height, palette.colors.length, palette.ink !== undefined)

  ctx.save()
  ctx.fillStyle = palette.colors[groundIndex]
  ctx.fillRect(0, 0, width, height)
  ctx.scale(unit, unit)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const line of lines) {
    ctx.strokeStyle = palette.colors[accents[line.accent]]
    ctx.globalAlpha = line.alpha
    ctx.lineWidth = line.width
    ctx.beginPath()
    ctx.moveTo(line.points[0], line.points[1])
    for (let i = 2; i < line.points.length; i += 2) ctx.lineTo(line.points[i], line.points[i + 1])
    ctx.stroke()
  }
  ctx.restore()
}

export const flow: Recipe = {
  id: 'flow',
  name: 'Flow',
  version: 1,
  draw(ctx, { seed, width, height, palette, density, scale }) {
    drawFlow(ctx, seed, width, height, palette, { density, scale })
  },
}
