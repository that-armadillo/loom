import { createNoise2D } from '../core/noise'
import { range, rngFor } from '../core/random'
import { alpha, lerp, type Motif } from './types'

/**
 * A banded giant with thin rings, seen from the dunes of one of its moons:
 * dust in the air, a few early stars, and a long low horizon.
 */
export const giant: Motif = (ctx, { seed, W, H, ink, density, scale }) => {
  const rng = rngFor(seed, 'motif')
  const noise = createNoise2D(rngFor(seed, 'motif-noise'))
  const side = rng() < 0.5 ? -1 : 1
  const horizon = H * range(rng, 0.7, 0.78)
  const R = lerp(0.22, 0.38, scale)
  const x = W / 2 + side * W * range(rng, 0.08, 0.26)
  const y = horizon - R * range(rng, 0.75, 1.5)
  const tilt = side * range(rng, 0.2, 0.5)

  const stars = Math.round((25 + density * 80) * W * H)
  for (let i = 0; i < stars; i++) {
    ctx.fillStyle = alpha(ink[0], range(rng, 0.2, 0.8))
    ctx.beginPath()
    ctx.arc(rng() * W, rng() ** 1.4 * horizon, 0.0008 + rng() ** 5 * 0.004, 0, Math.PI * 2)
    ctx.fill()
  }

  const rings = Array.from({ length: 9 + Math.round(density * 12) }, (_, i) => ({
    r: R * (1.32 + i * 0.045 + range(rng, 0, 0.02)),
    width: R * range(rng, 0.006, 0.03),
    strength: range(rng, 0.2, 0.8),
  }))
  // The far half goes behind the disc and the near half in front of it.
  const halfRings = (from: number) => {
    for (const { r, width, strength } of rings) {
      ctx.strokeStyle = alpha(ink[0], strength)
      ctx.lineWidth = width
      ctx.beginPath()
      ctx.ellipse(x, y, r, r * 0.17, tilt, from, from + Math.PI)
      ctx.stroke()
    }
  }
  halfRings(Math.PI)

  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, R, 0, Math.PI * 2)
  ctx.clip()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  ctx.fillStyle = ink[1]
  ctx.fillRect(-R, -R, R * 2, R * 2)
  ctx.fillStyle = alpha(ink[0], 0.5)
  ctx.fillRect(-R, -R, R * 2, R * 2)
  const bands = 22
  for (let i = 0; i < bands; i++) {
    const top = -R + (i / bands) * R * 2
    const tall = (R * 2 * range(rng, 0.6, 2.4)) / bands
    ctx.fillStyle = alpha(rng() < 0.55 ? ink[0] : ink[1], range(rng, 0.08, 0.34))
    ctx.beginPath()
    const n = 36
    for (let k = 0; k <= n; k++) ctx.lineTo(-R + (k / n) * R * 2, top + noise((k / n) * 1.6, i * 5) * R * 0.014)
    for (let k = n; k >= 0; k--) ctx.lineTo(-R + (k / n) * R * 2, top + tall + noise((k / n) * 1.6, i * 5 + 2) * R * 0.014)
    ctx.closePath()
    ctx.fill()
  }
  // Night side, turned away from a sun outside the picture.
  const shade = ctx.createRadialGradient(-side * R * 0.55, -R * 0.4, R * 0.35, -side * R * 0.55, -R * 0.4, R * 1.75)
  shade.addColorStop(0, alpha(ink[1], 0))
  shade.addColorStop(0.5, alpha(ink[1], 0.5))
  shade.addColorStop(0.95, ink[1])
  ctx.fillStyle = shade
  ctx.fillRect(-R, -R, R * 2, R * 2)
  ctx.restore()
  halfRings(0)

  const haze = ctx.createLinearGradient(0, horizon - 0.4, 0, horizon + 0.05)
  haze.addColorStop(0, alpha(ink[0], 0))
  haze.addColorStop(1, alpha(ink[0], 0.42))
  ctx.fillStyle = haze
  ctx.fillRect(0, horizon - 0.4, W, H)

  // Dunes, far to near. Each has a lit crest that falls away into shadow.
  const dunes = 5
  for (let i = 0; i < dunes; i++) {
    const t = i / (dunes - 1)
    const base = lerp(horizon, H * 0.96, t ** 1.2)
    const swing = lerp(0.03, 0.17, t)
    const freq = lerp(1.9, 0.75, t)
    const shift = range(rng, 0, 50)
    ctx.beginPath()
    ctx.moveTo(-0.05, H + 0.05)
    for (let px = -0.05; px < W + 0.06; px += 0.01) {
      // Folding the noise gives the sharp crests that wind leaves on sand.
      ctx.lineTo(px, base - (1 - Math.abs(noise(px * freq + shift, i * 9))) * swing)
    }
    ctx.lineTo(W + 0.06, H + 0.05)
    ctx.closePath()
    ctx.fillStyle = ink[1]
    ctx.fill()
    const light = ctx.createLinearGradient(0, base - swing, 0, base + lerp(0.04, 0.12, t))
    light.addColorStop(0, alpha(ink[0], lerp(0.72, 0.42, t)))
    light.addColorStop(1, alpha(ink[0], lerp(0.3, 0, t)))
    ctx.fillStyle = light
    ctx.fill()
  }
}
