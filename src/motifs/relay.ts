import { range, rngFor } from '../core/random'
import { alpha, lerp, type Motif } from './types'

/**
 * The lit edge of a huge dark planet, and above it a gate: a bright core in
 * turning rings, held by two long arms, throwing a line of light across the sky.
 */
export const relay: Motif = (ctx, { seed, W, H, ink, density, scale }) => {
  const rng = rngFor(seed, 'motif')

  // Planet: mostly below the picture, lit from one side.
  const R = Math.max(W, H) * range(rng, 0.62, 0.85)
  const px = W * range(rng, 0.1, 0.9)
  const top = H * range(rng, 0.68, 0.8)
  const py = top + R
  const air = ctx.createRadialGradient(px, py, R * 0.97, px, py, R * 1.16)
  air.addColorStop(0, alpha(ink[1], 0.75))
  air.addColorStop(0.3, alpha(ink[1], 0.25))
  air.addColorStop(1, alpha(ink[1], 0))
  ctx.fillStyle = air
  ctx.fillRect(0, 0, W, H)
  ctx.beginPath()
  ctx.arc(px, py, R, 0, Math.PI * 2)
  ctx.fillStyle = '#04060c'
  ctx.fill()
  const inner = ctx.createRadialGradient(px, py, R * 0.8, px, py, R)
  inner.addColorStop(0, alpha(ink[1], 0))
  inner.addColorStop(1, alpha(ink[1], 0.5))
  ctx.fillStyle = inner
  ctx.fill()
  const sun = W * (rng() < 0.5 ? 0.15 : 0.85)
  const rim = ctx.createRadialGradient(sun, top, 0, sun, top, Math.max(W, H) * 0.6)
  rim.addColorStop(0, alpha(ink[0], 1))
  rim.addColorStop(1, alpha(ink[0], 0.05))
  ctx.strokeStyle = rim
  ctx.lineWidth = 0.005
  ctx.stroke()

  const x = W * range(rng, 0.3, 0.7)
  const y = H * range(rng, 0.28, 0.44)
  const r = lerp(0.13, 0.26, scale)
  const tilt = range(rng, 0.25, 0.7) * (rng() < 0.5 ? 1 : -1)

  // The line of light, fading out both ways from the core.
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  const reach = Math.hypot(W, H)
  const streak = ctx.createLinearGradient(-reach, 0, reach, 0)
  streak.addColorStop(0, alpha(ink[0], 0))
  streak.addColorStop(0.5, alpha(ink[0], 0.95))
  streak.addColorStop(1, alpha(ink[0], 0))
  ctx.fillStyle = streak
  ctx.beginPath()
  ctx.moveTo(-reach, 0)
  ctx.quadraticCurveTo(0, -0.004, 0, -0.007)
  ctx.quadraticCurveTo(0, -0.004, reach, 0)
  ctx.quadraticCurveTo(0, 0.004, 0, 0.007)
  ctx.quadraticCurveTo(0, 0.004, -reach, 0)
  ctx.fill()

  // Two long arms along the line of light, open at one end.
  const arm = r * 2.6
  ctx.fillStyle = alpha(ink[0], 0.9)
  for (const s of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(-r * 0.95, s * r * 0.12)
    ctx.quadraticCurveTo(-r * 0.5, s * r * 0.62, r * 0.35, s * r * 0.5)
    ctx.quadraticCurveTo(r * 1.4, s * r * 0.34, arm, s * r * 0.12)
    ctx.quadraticCurveTo(r * 1.4, s * r * 0.28, r * 0.35, s * r * 0.4)
    ctx.quadraticCurveTo(-r * 0.4, s * r * 0.46, -r * 0.95, s * r * 0.12)
    ctx.fill()
  }

  // Rings around the core, all sharing one centre and turned like a gyroscope.
  const rings = 2 + Math.round(density * 2)
  for (let i = 0; i < rings; i++) {
    const rr = r * lerp(0.4, 0.26, i / rings)
    ctx.strokeStyle = alpha(ink[0], 0.9 - i * 0.12)
    ctx.lineWidth = 0.004 - i * 0.0006
    ctx.beginPath()
    ctx.ellipse(0, 0, rr, rr * lerp(1, 0.3, i / rings), i * 0.9, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()

  for (const [size, a] of [[2.4, 0.28], [0.7, 0.6], [0.22, 1]]) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * size)
    g.addColorStop(0, alpha(ink[0], a))
    g.addColorStop(1, alpha(ink[0], 0))
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r * size, 0, Math.PI * 2)
    ctx.fill()
  }
}
