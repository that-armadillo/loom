import { createNoise2D } from '../core/noise'
import { range, rngFor } from '../core/random'
import { alpha, lerp, type Motif } from './types'

/**
 * A sheet of triangles that breaks up along a diagonal: calm hairlines at the
 * edges, then filled shards that lift off and shrink toward the break.
 */
export const facets: Motif = (ctx, { seed, W, H, ink, density, scale }) => {
  const rng = rngFor(seed, 'motif')
  const noise = createNoise2D(rngFor(seed, 'motif-noise'))
  const cell = lerp(0.085, 0.2, scale)
  const cols = Math.ceil(W / cell) + 3
  const rows = Math.ceil(H / cell) + 3

  const points = Array.from({ length: rows * cols }, (_, i) => [
    ((i % cols) - 1 + range(rng, -0.36, 0.36)) * cell,
    (Math.floor(i / cols) - 1 + range(rng, -0.36, 0.36)) * cell,
  ])

  // The break is a line through the picture at a steep angle.
  const angle = range(rng, 0.6, 1.1) * (rng() < 0.5 ? 1 : -1)
  const nx = Math.sin(angle)
  const ny = -Math.cos(angle)
  const ox = W * range(rng, 0.35, 0.65)
  const oy = H * range(rng, 0.35, 0.65)
  const spread = lerp(0.2, 0.42, density)

  ctx.lineJoin = 'round'
  const shard = (corners: number[][]) => {
    const cx = (corners[0][0] + corners[1][0] + corners[2][0]) / 3
    const cy = (corners[0][1] + corners[1][1] + corners[2][1]) / 3
    const side = (cx - ox) * nx + (cy - oy) * ny
    const near = Math.exp(-((side / spread) ** 2))
    const lift = near * range(rng, 0, 0.05) * Math.sign(side)
    const size = 1 - near * range(rng, 0, 0.3)
    const lit = noise(cx * 1.4, cy * 1.4) * 0.5 + 0.5
    const roll = rng()

    ctx.beginPath()
    for (const [px, py] of corners) ctx.lineTo(cx + (px - cx) * size + nx * lift, cy + (py - cy) * size + ny * lift)
    ctx.closePath()
    // Most shards are dark glass; a few near the break catch the light.
    if (roll < near * 0.34) ctx.fillStyle = alpha(ink[0], 0.25 + lit * 0.7)
    else ctx.fillStyle = alpha(ink[1], (0.15 + roll * 0.55) * (0.35 + near * 0.65))
    ctx.fill()
    ctx.lineWidth = 0.0012 + near * 0.0016
    ctx.strokeStyle = alpha(ink[0], 0.1 + near * 0.75 * (0.4 + lit * 0.6))
    ctx.stroke()
  }
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = points[r * cols + c]
      const b = points[r * cols + c + 1]
      const d = points[(r + 1) * cols + c]
      const e = points[(r + 1) * cols + c + 1]
      if (rng() < 0.5) {
        shard([a, b, d])
        shard([b, e, d])
      } else {
        shard([a, b, e])
        shard([a, e, d])
      }
    }
  }
}
