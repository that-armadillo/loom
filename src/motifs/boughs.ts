import type { Ctx2D } from '../core/canvas'
import { range, rngFor, type Rng } from '../core/random'
import { alpha, lerp, type Motif } from './types'

interface Bough {
  x: number
  y: number
  /** Heading at the root, in radians. */
  dir: number
  length: number
  width: number
  /** Which way it curls: -1 or 1. */
  curl: number
  depth: number
}

/** One pointed leaf with a pale midrib. */
function leaf(ctx: Ctx2D, x: number, y: number, dir: number, size: number, [light, dark]: readonly [string, string], opacity: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(dir)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(size * 0.45, -size * 0.42, size, 0)
  ctx.quadraticCurveTo(size * 0.45, size * 0.42, 0, 0)
  ctx.closePath()
  ctx.fillStyle = alpha(light, opacity)
  ctx.fill()
  ctx.strokeStyle = alpha(dark, 0.55)
  ctx.lineWidth = size * 0.035
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(size * 0.85, 0)
  ctx.stroke()
  ctx.restore()
}

/** Draws a bough that winds tighter toward its tip, with smaller ones and leaves along it. */
function grow(ctx: Ctx2D, rng: Rng, b: Bough, ink: readonly [string, string], leaves: number): void {
  const steps = 64
  const turns = range(rng, 1.05, 1.5) * Math.PI * 2 * b.curl
  const path: Array<[number, number, number]> = []
  let { x, y, dir } = b
  for (let i = 0; i <= steps; i++) {
    path.push([x, y, dir])
    const t = i / steps
    dir += (turns * 2.6 * t ** 1.6) / steps
    // Steps shorten as it winds in, which makes the end a spiral and not a circle.
    const step = (b.length / steps) * lerp(1.35, 0.35, t)
    x += Math.cos(dir) * step
    y += Math.sin(dir) * step
  }

  // Smaller boughs go first, so they join from behind.
  if (b.depth > 0) {
    const count = 4
    for (let k = 0; k < count; k++) {
      const [cx, cy, cdir] = path[Math.round(steps * lerp(0.12, 0.56, k / (count - 1)))]
      const way = k % 2 ? b.curl : -b.curl
      grow(ctx, rng, {
        x: cx, y: cy, dir: cdir + way * range(rng, 0.25, 0.6),
        length: b.length * range(rng, 0.38, 0.56), width: b.width * 0.5, curl: way, depth: b.depth - 1,
      }, ink, leaves)
    }
  }

  ctx.lineCap = 'round'
  for (const [color, grown, shift] of [[ink[1], 1.5, 0.004], [ink[0], 1, 0]] as const) {
    ctx.strokeStyle = color
    for (let i = 1; i <= steps; i++) {
      ctx.lineWidth = b.width * grown * lerp(1, 0.22, i / steps)
      ctx.beginPath()
      ctx.moveTo(path[i - 1][0] + shift, path[i - 1][1] + shift)
      ctx.lineTo(path[i][0] + shift, path[i][1] + shift)
      ctx.stroke()
    }
  }
  ctx.fillStyle = ink[0]
  ctx.beginPath()
  ctx.arc(path[steps][0], path[steps][1], b.width * 0.5, 0, Math.PI * 2)
  ctx.fill()

  for (let k = 0; k < leaves; k++) {
    const [lx, ly, ldir] = path[Math.round(steps * lerp(0.1, 0.72, (k + rng() * 0.6) / leaves))]
    const way = k % 2 ? 1 : -1
    leaf(ctx, lx, ly, ldir + way * range(rng, 0.5, 1), (0.018 + b.width * 2.2) * range(rng, 0.75, 1.25), ink, range(rng, 0.65, 1))
  }
}

/**
 * Gilded boughs curl in from two opposite corners like the border of an old
 * book, with drifting motes of light in the open middle.
 */
export const boughs: Motif = (ctx, { seed, W, H, ink, density, scale }) => {
  const rng = rngFor(seed, 'motif')

  const motes = Math.round((22 + density * 60) * W * H)
  for (let i = 0; i < motes; i++) {
    const mx = rng() * W
    const my = rng() * H
    const r = 0.0012 + rng() ** 4 * 0.006
    const glow = ctx.createRadialGradient(mx, my, 0, mx, my, r * 6)
    glow.addColorStop(0, alpha(ink[0], 0.55))
    glow.addColorStop(0.2, alpha(ink[0], 0.22))
    glow.addColorStop(1, alpha(ink[0], 0))
    ctx.fillStyle = glow
    ctx.fillRect(mx - r * 6, my - r * 6, r * 12, r * 12)
  }

  const side = rng() < 0.5 ? -1 : 1
  const leaves = 5 + Math.round(density * 9)
  const length = lerp(0.72, 1.3, scale)
  for (const end of [-1, 1]) {
    // `end` is -1 for the top corner and 1 for the bottom one, on the other side.
    const s = side * end
    const x = s > 0 ? W + 0.03 : -0.03
    const inward = s > 0 ? Math.PI : 0
    for (const [along, lean, size] of [[0.02, 0.5, 0.8], [0.3, 1.05, 1]]) {
      const y = end > 0 ? H * (1 - along * 0.6) + 0.02 : H * along * 0.6 - 0.02
      // Up from the bottom corner, down from the top one.
      const climb = s * end * lean * range(rng, 0.8, 1.15)
      grow(ctx, rng, {
        x, y, dir: inward + climb,
        length: length * size * range(rng, 0.85, 1.1), width: lerp(0.011, 0.017, scale), curl: -s * end, depth: 2,
      }, ink, leaves)
    }
  }
}
