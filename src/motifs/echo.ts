import { createNoise2D } from '../core/noise'
import { range, rngFor } from '../core/random'
import { alpha, lerp, type Motif } from './types'

/**
 * A city heard rather than seen: rings of sound spread from a few points,
 * shaken where they cross, over dark rooftops in heavy rain.
 */
export const echo: Motif = (ctx, { seed, W, H, ink, density, scale }) => {
  const rng = rngFor(seed, 'motif')
  const noise = createNoise2D(rngFor(seed, 'motif-noise'))
  const side = rng() < 0.5 ? -1 : 1
  const sources = [
    { x: W / 2 + side * W * range(rng, 0.05, 0.25), y: H * range(rng, 0.36, 0.5), reach: lerp(0.6, 1, scale), strength: 1 },
    { x: W / 2 - side * W * range(rng, 0.3, 0.45), y: H * range(rng, 0.14, 0.28), reach: lerp(0.25, 0.45, scale), strength: 0.6 },
    { x: W / 2 - side * W * range(rng, 0.15, 0.4), y: H * range(rng, 0.6, 0.72), reach: lerp(0.2, 0.4, scale), strength: 0.6 },
  ]

  const gap = lerp(0.036, 0.017, density)
  sources.forEach(({ x, y, reach, strength }, s) => {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, reach * 0.6)
    glow.addColorStop(0, alpha(ink[0], 0.4 * strength))
    glow.addColorStop(1, alpha(ink[0], 0))
    ctx.fillStyle = glow
    ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2)

    let k = 0
    for (let r = gap; r < reach; r += gap * range(rng, 0.7, 1.3)) {
      const fade = (1 - r / reach) ** 1.3 * strength
      const steps = 180
      const at = (i: number) => {
        const a = (i / steps) * Math.PI * 2
        const shake = noise(Math.cos(a) * 2.6 + s * 20, Math.sin(a) * 2.6 + r * 5)
        // Quiet near the source, or the small rings tangle into a star.
        const buzz = noise(Math.cos(a) * 16 + k * 3, Math.sin(a) * 16 + s * 20) * Math.max(0, shake) * Math.min(1, r / (gap * 9))
        const d = r * (1 + shake * 0.05) + buzz * gap * 1.1
        return [x + Math.cos(a) * d, y + Math.sin(a) * d] as const
      }
      ctx.strokeStyle = alpha(ink[0], fade * range(rng, 0.45, 1))
      ctx.lineWidth = lerp(0.0014, 0.0046, fade * rng())
      ctx.beginPath()
      ctx.moveTo(...at(0))
      for (let i = 1; i < steps; i++) ctx.lineTo(...at(i))
      ctx.closePath()
      ctx.stroke()
      k++
    }
  })

  // Rooftops, far to near, with a few windows still lit.
  for (const { base, tall, tint } of [
    { base: 0.8, tall: 0.2, tint: 0.55 },
    { base: 0.93, tall: 0.2, tint: 1 },
  ]) {
    let px = -range(rng, 0, 0.1)
    while (px < W) {
      const w = range(rng, 0.07, 0.19)
      const top = H * base - tall * range(rng, 0.1, 1)
      ctx.fillStyle = alpha(ink[1], tint)
      ctx.fillRect(px, top, w, H - top)
      if (rng() < 0.35) ctx.fillRect(px + w * range(rng, 0.2, 0.7), top - range(rng, 0.03, 0.08), 0.004, 0.09)
      ctx.fillStyle = alpha(ink[0], tint * 0.55)
      for (let wy = top + 0.025; wy < H; wy += 0.032) {
        for (let wx = px + 0.014; wx < px + w - 0.016; wx += 0.02) {
          if (rng() < 0.07) ctx.fillRect(wx, wy, 0.008, 0.014)
        }
      }
      px += w + (rng() < 0.3 ? range(rng, 0.005, 0.03) : 0)
    }
  }

  const drops = Math.round((90 + density * 220) * W * H)
  const slant = range(rng, -0.12, 0.12)
  ctx.lineCap = 'round'
  for (let i = 0; i < drops; i++) {
    const near = rng() ** 3
    const len = lerp(0.02, 0.11, near)
    const rx = range(rng, -0.05, W + 0.05)
    const ry = range(rng, -0.1, H)
    ctx.strokeStyle = alpha(ink[0], lerp(0.16, 0.55, near))
    ctx.lineWidth = lerp(0.0009, 0.0022, near)
    ctx.beginPath()
    ctx.moveTo(rx, ry)
    ctx.lineTo(rx + slant * len, ry + len)
    ctx.stroke()
  }
}
