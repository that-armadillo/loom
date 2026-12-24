import type { Ctx2D } from '../core/canvas'
import { range, rngFor } from '../core/random'
import { alpha, lerp, type Motif } from './types'

/**
 * A web hung from a point near a top corner: straight spokes, with threads
 * sagging between them toward the middle. Printed twice, slightly out of
 * register, like cheap comic ink.
 */
export const web: Motif = (ctx, { seed, W, H, ink, density, scale }) => {
  const rng = rngFor(seed, 'motif')
  const right = rng() < 0.5
  const x = right ? W * range(rng, 0.72, 1.04) : W * range(rng, -0.04, 0.28)
  const y = H * range(rng, -0.03, 0.24)

  const count = 16 + Math.round(density * 14)
  const spokes = Array.from({ length: count }, (_, i) => ((i + range(rng, -0.28, 0.28)) / count) * Math.PI * 2)
  const reach = Math.hypot(W, H) * 1.1

  // Threads spread out with distance from the middle.
  const rings: number[] = []
  for (let r = lerp(0.03, 0.07, scale); r < reach; r = r * lerp(1.2, 1.36, scale) + 0.012) rings.push(r)
  const wobble = rings.map(() => spokes.map(() => range(rng, 0.94, 1.06)))

  const draw = (c: Ctx2D, color: string, opacity: number, dx: number, dy: number) => {
    const at = (i: number, r: number) => [x + dx + Math.cos(spokes[i]) * r, y + dy + Math.sin(spokes[i]) * r] as const
    // Fades with distance, so the far side of the picture stays calm.
    const g = c.createRadialGradient(x, y, 0, x, y, reach)
    g.addColorStop(0, alpha(color, opacity))
    g.addColorStop(0.45, alpha(color, opacity * 0.75))
    g.addColorStop(1, alpha(color, opacity * 0.12))
    c.strokeStyle = g
    c.lineCap = 'round'

    c.lineWidth = 0.0042
    c.beginPath()
    for (let i = 0; i < count; i++) {
      c.moveTo(x + dx, y + dy)
      c.lineTo(...at(i, reach))
    }
    c.stroke()

    c.lineWidth = 0.003
    c.beginPath()
    rings.forEach((r, k) => {
      for (let i = 0; i < count; i++) {
        const j = (i + 1) % count
        const mid = (spokes[i] + spokes[j] + (j === 0 ? Math.PI * 2 : 0)) / 2
        const sag = r * 0.84
        c.moveTo(...at(i, r * wobble[k][i]))
        c.quadraticCurveTo(x + dx + Math.cos(mid) * sag, y + dy + Math.sin(mid) * sag, ...at(j, r * wobble[k][j]))
      }
    })
    c.stroke()
  }
  draw(ctx, ink[1], 0.8, 0.007, 0.009)
  draw(ctx, ink[0], 0.9, 0, 0)
}
