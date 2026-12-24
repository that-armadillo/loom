import { range, rngFor } from '../core/random'
import { alpha, lerp, type Motif } from './types'

/**
 * Comic impact: speed lines rushing in to one point, and a splash of ink
 * thrown out from it. Flat colour and hard edges, no glow.
 */
export const burst: Motif = (ctx, { seed, W, H, ink, density, scale }) => {
  const rng = rngFor(seed, 'motif')
  const x = W * range(rng, 0.25, 0.75)
  const y = H * range(rng, 0.3, 0.62)
  const reach = Math.hypot(W, H)

  // Speed lines: thin wedges, wide at the edge and closed before the middle.
  const lines = 40 + Math.round(density * 70)
  ctx.fillStyle = alpha(ink[0], 0.92)
  for (let i = 0; i < lines; i++) {
    const a = ((i + range(rng, -0.45, 0.45)) / lines) * Math.PI * 2
    const w = (range(rng, 0.1, 0.62) * Math.PI) / lines
    const from = lerp(0.3, 0.52, scale) * range(rng, 0.85, 1.7)
    ctx.beginPath()
    ctx.moveTo(x + Math.cos(a) * from, y + Math.sin(a) * from)
    ctx.lineTo(x + Math.cos(a - w) * reach, y + Math.sin(a - w) * reach)
    ctx.lineTo(x + Math.cos(a + w) * reach, y + Math.sin(a + w) * reach)
    ctx.closePath()
    ctx.fill()
  }

  // Splash: a ragged blob, with drops thrown further out along its spikes.
  const R = lerp(0.09, 0.2, scale)
  const spikes = 26
  const lengths = Array.from({ length: spikes }, () => (rng() < 0.4 ? range(rng, 1.2, 2.3) : range(rng, 0.75, 1.05)))
  ctx.fillStyle = ink[1]
  ctx.beginPath()
  for (let i = 0; i <= spikes; i++) {
    const step = (Math.PI * 2) / spikes
    const a = i * step
    const tip = lengths[i % spikes] * R
    if (i === 0) ctx.moveTo(x + Math.cos(a) * tip, y + Math.sin(a) * tip)
    const prev = a - step / 2
    if (i > 0) ctx.quadraticCurveTo(x + Math.cos(prev) * R * 0.55, y + Math.sin(prev) * R * 0.55, x + Math.cos(a) * tip, y + Math.sin(a) * tip)
  }
  ctx.fill()
  lengths.forEach((len, i) => {
    const a = (i / spikes) * Math.PI * 2
    const drops = len > 1.1 ? 3 : 1
    for (let k = 0; k < drops; k++) {
      const d = R * (len + range(rng, 0.15, 0.6) + k * range(rng, 0.3, 0.7))
      const size = R * range(rng, 0.02, 0.1) * (1 - k * 0.2)
      const dir = a + range(rng, -0.1, 0.1)
      ctx.beginPath()
      ctx.ellipse(x + Math.cos(dir) * d, y + Math.sin(dir) * d, size * range(rng, 1, 2.4), size, dir, 0, Math.PI * 2)
      ctx.fill()
    }
  })
}
