import { range, rngFor } from '../core/random'
import { alpha, lerp, type Motif } from './types'

/**
 * Something bright hangs over a pine forest and shines straight down through
 * the mist. Only its light is visible, never the thing itself.
 */
export const beam: Motif = (ctx, { seed, W, H, ink, density, scale }) => {
  const rng = rngFor(seed, 'motif')
  const x = W * range(rng, 0.25, 0.75)
  const y = H * range(rng, 0.2, 0.34)
  const half = lerp(0.07, 0.15, scale)
  const floor = H * range(rng, 0.84, 0.9)
  const foot = half * range(rng, 2.2, 3.2)
  const lean = range(rng, -0.12, 0.12)

  // Glow in the sky, wider than tall.
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(1, 0.55)
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, half * 6)
  halo.addColorStop(0, alpha(ink[0], 0.7))
  halo.addColorStop(0.25, alpha(ink[0], 0.22))
  halo.addColorStop(1, alpha(ink[0], 0))
  ctx.fillStyle = halo
  ctx.beginPath()
  ctx.arc(0, 0, half * 6, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Nested cones, so the beam has a soft edge and a bright core.
  const layers = 26
  for (let i = 0; i < layers; i++) {
    const k = 1 - (i / layers) * 0.8
    const g = ctx.createLinearGradient(0, y, 0, floor)
    g.addColorStop(0, alpha(ink[0], 0.05))
    g.addColorStop(1, alpha(ink[0], 0.012))
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(x - half * k, y)
    ctx.lineTo(x + half * k, y)
    ctx.lineTo(x + lean + foot * k, floor)
    ctx.lineTo(x + lean - foot * k, floor)
    ctx.closePath()
    ctx.fill()
  }

  // The source: a thin lens of light with a row of lamps.
  ctx.fillStyle = alpha(ink[0], 0.95)
  ctx.beginPath()
  ctx.ellipse(x, y, half * 1.15, half * 0.11, 0, 0, Math.PI * 2)
  ctx.fill()
  for (const side of [-1, 1]) {
    for (const [d, r] of [[1.45, 0.05], [1.8, 0.035]]) {
      ctx.beginPath()
      ctx.arc(x + side * d * half, y - half * 0.04, r * half, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  const pine = (px: number, base: number, h: number) => {
    const w = h * range(rng, 0.17, 0.24)
    const tiers = 7
    ctx.beginPath()
    ctx.moveTo(px, base - h)
    for (let i = 1; i <= tiers; i++) {
      const t = i / tiers
      ctx.lineTo(px + w * t * range(rng, 0.8, 1.15), base - h * (1 - t))
      ctx.lineTo(px + w * t * 0.5, base - h * (1 - t) - h * 0.02)
    }
    for (let i = tiers; i >= 1; i--) {
      const t = i / tiers
      ctx.lineTo(px - w * t * 0.5, base - h * (1 - t) - h * 0.02)
      ctx.lineTo(px - w * t * range(rng, 0.8, 1.15), base - h * (1 - t))
    }
    ctx.closePath()
    ctx.fill()
  }

  // Back to front: each row is taller and darker, with mist in between.
  const rows = [
    { base: floor, h: 0.13, tint: 0.45 },
    { base: lerp(floor, H, 0.45), h: 0.2, tint: 0.75 },
    { base: H + 0.03, h: 0.3, tint: 1 },
  ]
  for (const { base, h, tint } of rows) {
    const mist = ctx.createLinearGradient(0, base - h * 1.3, 0, base)
    mist.addColorStop(0, alpha(ink[0], 0))
    mist.addColorStop(1, alpha(ink[0], 0.16))
    ctx.fillStyle = mist
    ctx.fillRect(0, base - h * 1.3, W, H)
    ctx.fillStyle = alpha(ink[1], tint)
    const gap = h * lerp(0.42, 0.2, density)
    for (let px = -gap; px < W + gap; px += gap * range(rng, 0.6, 1.4)) pine(px, base, h * range(rng, 0.6, 1.15))
    // The forest floor closes over the foot of the trees, so no row ends in a line.
    const ground = ctx.createLinearGradient(0, base - h * 0.55, 0, base)
    ground.addColorStop(0, alpha(ink[1], 0))
    ground.addColorStop(1, ink[1])
    ctx.fillStyle = ground
    ctx.fillRect(0, base - h * 0.55, W, H)
  }
}
