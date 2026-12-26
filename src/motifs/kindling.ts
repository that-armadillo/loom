import { createNoise2D } from '../core/noise'
import { range, rngFor } from '../core/random'
import { alpha, lerp, type Motif } from './types'

/**
 * Bare woodland at night with a fire somewhere behind it: trunks stand dark
 * against the glow, smoke hangs between them and sparks stream upward.
 */
export const kindling: Motif = (ctx, { seed, W, H, ink, density, scale }) => {
  const rng = rngFor(seed, 'motif')
  const noise = createNoise2D(rngFor(seed, 'motif-noise'))
  const fx = W * range(rng, 0.28, 0.72)
  const fy = H * range(rng, 0.76, 0.86)

  // The fire is only ever seen as light.
  ctx.save()
  ctx.translate(fx, fy)
  ctx.scale(1, 1.25)
  const reach = lerp(0.6, 0.9, scale)
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, reach)
  glow.addColorStop(0, alpha(ink[0], 0.95))
  glow.addColorStop(0.16, alpha(ink[0], 0.6))
  glow.addColorStop(0.5, alpha(ink[0], 0.18))
  glow.addColorStop(1, alpha(ink[0], 0))
  ctx.fillStyle = glow
  ctx.fillRect(-reach, -reach, reach * 2, reach * 2)
  ctx.restore()

  // Trunks from far (thin, pale with smoke) to near (thick and black).
  const rows = 4
  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1)
    const thick = lerp(0.009, 0.05, t ** 1.4) * lerp(0.8, 1.25, scale)
    const gap = lerp(0.055, 0.34, t) * lerp(1.35, 0.8, density)
    const ground = lerp(fy + 0.02, H + 0.08, t)
    // The feet of the trunks sink into the smoke, so no row ends in a line.
    const bark = ctx.createLinearGradient(0, ground - lerp(0.16, 0.05, t), 0, ground)
    bark.addColorStop(0, alpha(ink[1], lerp(0.38, 1, t)))
    bark.addColorStop(1, alpha(ink[1], 0))
    ctx.fillStyle = bark
    ctx.strokeStyle = bark
    ctx.lineCap = 'round'
    for (let px = -gap * rng(); px < W + thick; px += gap * range(rng, 0.55, 1.5)) {
      const w = thick * range(rng, 0.6, 1.2)
      const lean = range(rng, -0.05, 0.05)
      const phase = rng() * 50
      const steps = 24
      const middle = (k: number) => px + lean * (k / steps) + noise(phase, (k / steps) * 2.2) * w * 0.55
      const width = (k: number) => w * (lerp(0.5, 0.3, k / steps) + 0.45 * (1 - k / steps) ** 9)
      const y = (k: number) => ground - (k / steps) * (ground + 0.05)
      ctx.beginPath()
      for (let k = 0; k <= steps; k++) ctx.lineTo(middle(k) - width(k), y(k))
      for (let k = steps; k >= 0; k--) ctx.lineTo(middle(k) + width(k), y(k))
      ctx.closePath()
      ctx.fill()

      // Bare branches, only on the upper part, each with a twig or two.
      const branches = 3 + Math.floor(rng() * 4)
      for (let b = 0; b < branches; b++) {
        const k = Math.floor(range(rng, steps * 0.38, steps))
        const way = rng() < 0.5 ? -1 : 1
        const len = lerp(0.07, 0.26, t) * range(rng, 0.5, 1.2)
        const rise = len * range(rng, 0.45, 1.1)
        const bx = middle(k)
        const by = y(k)
        ctx.lineWidth = w * 0.17
        ctx.beginPath()
        ctx.moveTo(bx, by)
        ctx.quadraticCurveTo(bx + way * len * 0.6, by - rise * 0.2, bx + way * len, by - rise)
        ctx.stroke()
        ctx.lineWidth = w * 0.08
        ctx.beginPath()
        ctx.moveTo(bx + way * len * 0.55, by - rise * 0.35)
        ctx.lineTo(bx + way * len * range(rng, 0.95, 1.3), by - rise * range(rng, 0.2, 0.5))
        ctx.stroke()
      }
    }

    // Smoke in front of each row but the last, so the woods have depth.
    if (i === rows - 1) break
    for (let k = 0; k < 7; k++) {
      const r = range(rng, 0.16, 0.36)
      ctx.save()
      ctx.translate(fx + range(rng, -0.6, 0.6), fy - range(rng, -0.08, 0.55))
      ctx.scale(1.8, 0.6)
      const puff = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
      puff.addColorStop(0, alpha(ink[0], 0.12))
      puff.addColorStop(1, alpha(ink[0], 0))
      ctx.fillStyle = puff
      ctx.fillRect(-r, -r, r * 2, r * 2)
      ctx.restore()
    }
  }

  const floor = ctx.createLinearGradient(0, fy, 0, H)
  floor.addColorStop(0, alpha(ink[1], 0))
  floor.addColorStop(1, alpha(ink[1], 0.95))
  ctx.fillStyle = floor
  ctx.fillRect(0, fy, W, H - fy)

  // Sparks: short streaks along a shared draught, cooling as they climb.
  const sparks = Math.round(110 + density * 260)
  for (let i = 0; i < sparks; i++) {
    const up = rng() ** 1.5
    const y = fy - up * fy * 1.02
    const drift = noise(up * 2.2, 7) * 0.22 * up
    const x = fx + drift + (rng() + rng() - 1) * lerp(0.16, 0.75, up)
    const size = lerp(0.0011, 0.0042, rng() ** 4) * lerp(0.8, 1.3, scale)
    const heat = lerp(1, 0.4, up) * range(rng, 0.6, 1)
    const tail = size * range(rng, 1, 7)
    const slant = noise(x * 3, y * 3) * 0.8
    if (size > 0.002) {
      const halo = ctx.createRadialGradient(x, y, 0, x, y, size * 6)
      halo.addColorStop(0, alpha(ink[0], 0.45 * heat))
      halo.addColorStop(1, alpha(ink[0], 0))
      ctx.fillStyle = halo
      ctx.fillRect(x - size * 6, y - size * 6, size * 12, size * 12)
    }
    ctx.strokeStyle = alpha(ink[0], heat)
    ctx.lineWidth = size
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + slant * tail, y - tail)
    ctx.stroke()
  }
}
