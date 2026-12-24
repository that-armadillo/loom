import { int, range, rngFor } from '../core/random'
import { alpha, lerp, type Motif } from './types'

/**
 * A giant toothed door seen face on, atomic-age starbursts above it, and
 * scanlines over the whole picture like an old phosphor screen.
 */
export const vault: Motif = (ctx, { seed, W, H, ink, density, scale }) => {
  const rng = rngFor(seed, 'motif')
  const [light, dark] = ink
  const R = lerp(0.42, 0.72, scale)
  // Runs off one side and usually the bottom: too big for the picture.
  const x = W / 2 + (rng() < 0.5 ? -1 : 1) * range(rng, 0.12, 0.42) * W
  const y = H - R * range(rng, 0.45, 0.95)
  const turn = range(rng, 0, Math.PI)
  const teeth = int(rng, 10, 12)
  const step = (Math.PI * 2) / teeth

  const glow = ctx.createRadialGradient(x, y, R * 0.6, x, y, R * 2)
  glow.addColorStop(0, alpha(light, 0.28))
  glow.addColorStop(1, alpha(light, 0))
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  // Broad square teeth with narrow gaps: a door, not a clockwork gear.
  ctx.beginPath()
  for (let i = 0; i < teeth; i++) {
    const a = turn + i * step
    ctx.arc(x, y, R * 0.88, a - step * 0.5, a - step * 0.34)
    ctx.arc(x, y, R, a - step * 0.27, a + step * 0.27)
    ctx.arc(x, y, R * 0.88, a + step * 0.34, a + step * 0.5)
  }
  ctx.closePath()
  ctx.fillStyle = alpha(dark, 0.92)
  ctx.fill()
  ctx.strokeStyle = light
  ctx.lineWidth = 0.007
  ctx.lineJoin = 'round'
  ctx.stroke()

  const ring = (r: number, width: number, opacity: number) => {
    ctx.beginPath()
    ctx.arc(x, y, R * r, 0, Math.PI * 2)
    ctx.lineWidth = width
    ctx.strokeStyle = alpha(light, opacity)
    ctx.stroke()
  }
  ring(0.8, 0.0025, 0.55)
  ring(0.62, R * 0.035, 0.9)
  ring(0.57, 0.002, 0.5)
  ring(0.3, 0.0025, 0.5)

  // A slot in each tooth and a bolt between each pair.
  for (let i = 0; i < teeth; i++) {
    const a = turn + i * step
    ctx.strokeStyle = alpha(light, 0.6)
    ctx.lineWidth = 0.004
    ctx.beginPath()
    ctx.moveTo(x + Math.cos(a) * R * 0.85, y + Math.sin(a) * R * 0.85)
    ctx.lineTo(x + Math.cos(a) * R * 0.94, y + Math.sin(a) * R * 0.94)
    ctx.stroke()
    ctx.fillStyle = alpha(light, 0.85)
    ctx.beginPath()
    ctx.arc(x + Math.cos(a + step / 2) * R * 0.72, y + Math.sin(a + step / 2) * R * 0.72, R * 0.02, 0, Math.PI * 2)
    ctx.fill()
  }

  // Dial marks around the hub.
  const marks = 24 + Math.round(density * 4) * 12
  ctx.strokeStyle = alpha(light, 0.55)
  ctx.lineWidth = 0.002
  ctx.beginPath()
  for (let i = 0; i < marks; i++) {
    const a = turn + (i / marks) * Math.PI * 2
    const from = i % 6 === 0 ? 0.42 : 0.48
    ctx.moveTo(x + Math.cos(a) * R * from, y + Math.sin(a) * R * from)
    ctx.lineTo(x + Math.cos(a) * R * 0.52, y + Math.sin(a) * R * 0.52)
  }
  ctx.stroke()
  ctx.fillStyle = alpha(light, 0.9)
  ctx.beginPath()
  ctx.arc(x, y, R * 0.2, 0, Math.PI * 2)
  ctx.fill()

  // Starbursts: long and short rays in turn, in the free part of the picture.
  const bursts = Math.round((2 + density * 5) * Math.max(1, W * 0.8))
  ctx.fillStyle = alpha(light, 0.9)
  for (let i = 0; i < bursts; i++) {
    const bx = W * range(rng, 0.06, 0.94)
    const by = H * range(rng, 0.05, 0.6)
    const size = range(rng, 0.05, 0.13)
    if (Math.hypot(bx - x, by - y) < R + size * 1.5) continue
    ctx.beginPath()
    for (let k = 0; k < 32; k++) {
      const a = (k / 32) * Math.PI * 2
      const r = k % 2 ? 0.1 : k % 8 === 0 ? 1 : k % 4 === 0 ? 0.6 : 0.38
      ctx.lineTo(bx + Math.cos(a) * size * r, by + Math.sin(a) * size * r)
    }
    ctx.closePath()
    ctx.fill()
  }

  ctx.fillStyle = alpha(dark, 0.2)
  for (let sy = 0; sy < H; sy += 0.011) ctx.fillRect(0, sy, W, 0.0045)
}
