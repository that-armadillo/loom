import type { Ctx2D } from '../core/canvas'
import { createNoise2D } from '../core/noise'
import { range, rngFor, type Rng } from '../core/random'
import { alpha, lerp, type Motif } from './types'

/** Jagged line from one height to another: halve, displace, repeat. */
function ridge(rng: Rng, from: number, to: number, rough: number, depth: number): number[] {
  if (depth === 0) return [from, to]
  const mid = (from + to) / 2 + range(rng, -rough, rough)
  const left = ridge(rng, from, mid, rough * 0.52, depth - 1)
  return [...left.slice(0, -1), ...ridge(rng, mid, to, rough * 0.52, depth - 1)]
}

function moon(ctx: Ctx2D, rng: Rng, x: number, y: number, r: number, [color, shade]: readonly [string, string], opacity: number) {
  const halo = ctx.createRadialGradient(x, y, r * 0.9, x, y, r * 2.2)
  halo.addColorStop(0, alpha(color, 0.28 * opacity))
  halo.addColorStop(1, alpha(color, 0))
  ctx.fillStyle = halo
  ctx.beginPath()
  ctx.arc(x, y, r * 2.2, 0, Math.PI * 2)
  ctx.fill()

  const face = ctx.createLinearGradient(x - r, y - r, x + r, y + r)
  face.addColorStop(0, alpha(color, opacity))
  face.addColorStop(1, alpha(color, opacity * 0.35))
  ctx.fillStyle = face
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()

  // Soft dark seas, kept inside the disc.
  ctx.save()
  ctx.clip()
  for (let i = 0; i < 12; i++) {
    const a = rng() * Math.PI * 2
    const d = Math.sqrt(rng()) * r
    const sx = x + Math.cos(a) * d
    const sy = y + Math.sin(a) * d
    const size = r * range(rng, 0.2, 0.6)
    const sea = ctx.createRadialGradient(sx, sy, 0, sx, sy, size)
    sea.addColorStop(0, alpha(shade, 0.26))
    sea.addColorStop(0.6, alpha(shade, 0.12))
    sea.addColorStop(1, alpha(shade, 0))
    ctx.fillStyle = sea
    ctx.fillRect(sx - size, sy - size, size * 2, size * 2)
  }
  ctx.restore()
}

/**
 * Two moons, one great and one small, over a snow-lit summit, with curtains
 * of northern light behind and snow in the air.
 */
export const peaks: Motif = (ctx, { seed, W, H, ink, density, scale }) => {
  const rng = rngFor(seed, 'motif')
  const noise = createNoise2D(rngFor(seed, 'motif-noise'))

  // Northern lights: thin upright strips along a slow curve.
  const strip = 0.006
  const base = H * range(rng, 0.34, 0.46)
  for (let x = 0; x < W; x += strip) {
    const foot = base + noise(x * 1.1, 3) * 0.16
    const tall = 0.2 + (noise(x * 2.3, 9) * 0.5 + 0.5) * 0.34
    const strength = Math.max(0, noise(x * 1.7, 21) * 0.6 + 0.5) * 0.7 * (0.75 + 0.25 * noise(x * 24, 40))
    const g = ctx.createLinearGradient(0, foot - tall, 0, foot)
    g.addColorStop(0, alpha(ink[0], 0))
    g.addColorStop(0.8, alpha(ink[0], strength))
    g.addColorStop(1, alpha(ink[0], 0))
    ctx.fillStyle = g
    ctx.fillRect(x, foot - tall, strip * 1.05, tall)
  }

  const side = rng() < 0.5 ? -1 : 1
  const mx = W / 2 + side * W * range(rng, 0.12, 0.28)
  const my = H * range(rng, 0.17, 0.27)
  const mr = lerp(0.12, 0.21, scale)
  const seas = rngFor(seed, 'motif-moons')
  moon(ctx, seas, mx, my, mr, ink, 0.85)
  moon(ctx, seas, mx - side * mr * range(rng, 1.5, 2), my + mr * range(rng, -0.7, 0.9), mr * 0.3, ink, 1)

  // Ranges from far (pale, low contrast) to near (dark rock, bright snow).
  const ranges = 3
  for (let i = 0; i < ranges; i++) {
    const t = i / (ranges - 1)
    const summitX = W * (i === 1 ? range(rng, 0.35, 0.65) : range(rng, 0.1, 0.9))
    const top = H * lerp(0.56, 0.78, t) - (i === 1 ? 0.2 : 0)
    const edge = H * lerp(0.7, 0.92, t)
    const left = ridge(rng, edge, top, 0.13, 7)
    const right = ridge(rng, top, edge, 0.13, 7)
    const at = (k: number, n: number, x0: number, x1: number) => x0 + ((x1 - x0) * k) / (n - 1)
    const line = [
      ...left.map((y, k) => [at(k, left.length, -0.05, summitX), y]),
      ...right.slice(1).map((y, k) => [at(k + 1, right.length, summitX, W + 0.05), y]),
    ]

    ctx.beginPath()
    ctx.moveTo(-0.05, H + 0.05)
    for (const [px, py] of line) ctx.lineTo(px, py)
    ctx.lineTo(W + 0.05, H + 0.05)
    ctx.closePath()
    ctx.fillStyle = alpha(ink[1], lerp(0.45, 1, t))
    ctx.fill()

    // The face toward the moons is snow-lit, split from the shadowed one by a
    // crease that wanders down from the summit. Spurs in shadow break it up.
    const lit = side > 0 ? line.slice(left.length - 1) : line.slice(0, left.length).reverse()
    const drop = edge - top
    const crease = (x0: number, y0: number, lean: number) =>
      Array.from({ length: 9 }, (_, k) => {
        const down = k / 8
        return [x0 + side * drop * (down * lean + (k % 2 ? 0.07 : -0.03) * down ** 0.5 * range(rng, 0.5, 1.4)), y0 + (edge - y0) * down]
      })
    const face = (color: string, strength: number, outline: number[][]) => {
      const g = ctx.createLinearGradient(0, top, 0, edge)
      g.addColorStop(0, alpha(color, strength))
      g.addColorStop(0.6, alpha(color, strength * 0.35))
      g.addColorStop(1, alpha(color, 0))
      ctx.fillStyle = g
      ctx.beginPath()
      for (const [px, py] of outline) ctx.lineTo(px, py)
      ctx.closePath()
      ctx.fill()
    }
    face(ink[0], lerp(0.5, 0.85, t), [...lit, ...crease(summitX, top, -0.1).reverse()])
    for (let k = 14; k < lit.length - 14; k += Math.round(range(rng, 16, 30))) {
      const [px, py] = lit[k]
      face(ink[1], 0.6, [...crease(px, py, 0.05), ...crease(px, py, range(rng, 0.25, 0.5)).reverse()])
    }

    const mist = ctx.createLinearGradient(0, edge - 0.12, 0, edge + 0.2)
    mist.addColorStop(0, alpha(ink[0], 0))
    mist.addColorStop(1, alpha(ink[0], lerp(0.35, 0.12, t)))
    ctx.fillStyle = mist
    ctx.fillRect(0, edge - 0.12, W, H)
  }

  const flakes = Math.round((40 + density * 160) * W * H)
  for (let i = 0; i < flakes; i++) {
    const r = 0.0008 + rng() ** 4 * 0.0055
    ctx.fillStyle = alpha(ink[0], range(rng, 0.25, 0.85))
    ctx.beginPath()
    ctx.arc(rng() * W, rng() * H, r, 0, Math.PI * 2)
    ctx.fill()
  }
}
