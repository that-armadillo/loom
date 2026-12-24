import { range, rngFor } from '../core/random'
import type { Ctx2D } from '../core/canvas'
import { alpha, lerp, type Motif } from './types'

/**
 * One half of the gate's body, in ring radii with the core at 0,0: a short
 * tail behind, a bulge around the rings, then a long arm. `s` (1 or -1) is the side.
 */
function half(ctx: Ctx2D, s: number) {
  ctx.beginPath()
  ctx.moveTo(-2.3, s * 0.05)
  ctx.lineTo(-2.2, s * 0.24)
  ctx.bezierCurveTo(-1.75, s * 0.5, -1.4, s * 1.2, -0.55, s * 1.42)
  ctx.bezierCurveTo(0.1, s * 1.58, 0.7, s * 1.42, 1.5, s * 1.14)
  ctx.lineTo(3.7, s * 0.6)
  ctx.lineTo(4.2, s * 0.3)
  // Back along the inside: the slot between the arms, then around the rings.
  ctx.lineTo(4.1, s * 0.13)
  ctx.lineTo(1.75, s * 0.17)
  ctx.bezierCurveTo(1.35, s * 0.2, 1.15, s * 0.5, 0.98, s * 0.68)
  ctx.bezierCurveTo(0.5, s * 1.35, -0.55, s * 1.35, -0.98, s * 0.68)
  ctx.bezierCurveTo(-1.12, s * 0.45, -1.3, s * 0.1, -1.6, s * 0.05)
  ctx.closePath()
}

/**
 * The lit edge of a huge dark planet, and above it a gate: a bright core in
 * turning rings, set in a dark metal body whose two long arms run forward side
 * by side, throwing a line of light across the sky.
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

  // From here on, one unit is the radius of the rings: the whole gate is about
  // three rings long. The arms point to the side with more room.
  const u = r * 0.6
  const px1 = 0.0022 / u
  ctx.scale(x < W / 2 ? u : -u, u)

  // Light in the slot between the arms, brightest at the core.
  const slot = ctx.createLinearGradient(0, 0, 5, 0)
  slot.addColorStop(0, alpha(ink[0], 0.9))
  slot.addColorStop(0.4, alpha(ink[1], 0.75))
  slot.addColorStop(1, alpha(ink[1], 0))
  ctx.fillStyle = slot
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(1.75, -0.17)
  ctx.lineTo(4.1, -0.13)
  ctx.lineTo(5, 0)
  ctx.lineTo(4.1, 0.13)
  ctx.lineTo(1.75, 0.17)
  ctx.fill()

  // Dark metal, lit along its outer edge and by the core.
  for (const s of [-1, 1]) {
    half(ctx, s)
    ctx.fillStyle = '#070a12'
    ctx.fill()
    const metal = ctx.createLinearGradient(0, 0, 0, s * 1.56)
    metal.addColorStop(0.1, alpha(ink[1], 0.06))
    metal.addColorStop(0.6, alpha(ink[1], 0.28))
    metal.addColorStop(1, alpha(ink[0], 0.42))
    ctx.fillStyle = metal
    ctx.fill()
    const lit = ctx.createRadialGradient(0, 0, 1, 0, 0, 1.9)
    lit.addColorStop(0, alpha(ink[0], 0.4))
    lit.addColorStop(1, alpha(ink[0], 0))
    ctx.fillStyle = lit
    ctx.fill()
    ctx.strokeStyle = alpha(ink[0], 0.85)
    ctx.lineWidth = px1
    ctx.stroke()

    // Plating: seams swept back across the metal.
    ctx.save()
    ctx.clip()
    ctx.strokeStyle = '#070a12b0'
    ctx.lineWidth = 0.05
    ctx.beginPath()
    for (const at of [-1.5, -0.7, 0.25, 1.15, 1.95, 2.75, 3.45]) {
      ctx.moveTo(at + 0.3, 0)
      ctx.lineTo(at + 0.12, s * 0.9)
      ctx.lineTo(at - 0.2, s * 1.6)
    }
    ctx.stroke()
    ctx.restore()

    // Small lights along each arm.
    const lights = 5 + Math.round(density * 6)
    ctx.fillStyle = alpha(ink[0], 0.9)
    for (let i = 0; i < lights; i++) {
      const t = (i + 0.5) / lights
      ctx.fillRect(lerp(1.6, 3.9, t), s * lerp(0.34, 0.24, t) - px1 / 2, 0.09, px1)
    }
  }

  // Rings around the core, all sharing one centre and turned like a gyroscope.
  const rings = 2 + Math.round(density * 2)
  for (let i = 0; i < rings; i++) {
    const rr = lerp(0.98, 0.5, i / rings)
    ctx.strokeStyle = alpha(ink[0], 0.95 - i * 0.1)
    ctx.lineWidth = 0.085 - i * 0.014
    ctx.beginPath()
    ctx.ellipse(0, 0, rr, rr * lerp(1, 0.25, i / rings), 0.5 + i * 0.95, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()

  for (const [size, a] of [[2.4, 0.26], [0.6, 0.5], [0.26, 1]]) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * size)
    g.addColorStop(0, alpha(ink[0], a))
    g.addColorStop(1, alpha(ink[0], 0))
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r * size, 0, Math.PI * 2)
    ctx.fill()
  }
}
