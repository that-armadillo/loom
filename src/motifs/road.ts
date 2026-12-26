import { range, rngFor } from '../core/random'
import { alpha, lerp, type Motif } from './types'

/**
 * An empty two-lane road runs to the horizon at night, with poles and slack
 * wires along one side and a storm breaking at the far end.
 */
export const road: Motif = (ctx, { seed, W, H, ink, density, scale }) => {
  const rng = rngFor(seed, 'motif')
  const side = rng() < 0.5 ? -1 : 1
  const horizon = H * range(rng, 0.62, 0.7)
  const vx = W / 2 + W * range(rng, -0.14, 0.14)

  // Storm: dark banks of cloud, flat underneath, piled up over the horizon.
  const clouds = 26 + Math.round(density * 34)
  for (let i = 0; i < clouds; i++) {
    const cx = range(rng, -0.1, W + 0.1)
    const cy = horizon * range(rng, 0, 0.62)
    const r = range(rng, 0.12, 0.34)
    ctx.save()
    ctx.translate(cx, cy)
    ctx.scale(1.7, 0.55)
    const lit = rng() < 0.3
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
    g.addColorStop(0, alpha(lit ? ink[0] : ink[1], lit ? 0.13 : 0.4))
    g.addColorStop(1, alpha(lit ? ink[0] : ink[1], 0))
    ctx.fillStyle = g
    ctx.fillRect(-r, -r, r * 2, r * 2)
    ctx.restore()
  }

  // Lightning: a jagged walk down to the horizon that throws off thinner forks.
  const strike = vx - side * W * range(rng, 0.08, 0.26)
  const from = horizon * range(rng, 0.2, 0.36)
  const flash = ctx.createRadialGradient(strike, from, 0, strike, from, 0.7)
  flash.addColorStop(0, alpha(ink[0], 0.5))
  flash.addColorStop(0.35, alpha(ink[0], 0.16))
  flash.addColorStop(1, alpha(ink[0], 0))
  ctx.fillStyle = flash
  ctx.fillRect(0, 0, W, horizon)
  const bolt = (x: number, y: number, bottom: number, drift: number, width: number, forks: number) => {
    const steps = 18
    const points: Array<[number, number]> = [[x, y]]
    for (let i = 1; i <= steps; i++) {
      x += drift / steps + range(rng, -0.026, 0.026)
      points.push([x, lerp(y, bottom, (i + (i < steps ? range(rng, -0.35, 0.35) : 0)) / steps)])
    }
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    for (const [spread, opacity] of [[7, 0.1], [3, 0.22], [1, 1]]) {
      ctx.strokeStyle = alpha(ink[0], opacity)
      ctx.lineWidth = width * spread
      ctx.beginPath()
      for (const p of points) ctx.lineTo(...p)
      ctx.stroke()
    }
    for (let k = 0; k < forks; k++) {
      const [fx, fy] = points[Math.floor(range(rng, 2, steps * 0.7))]
      bolt(fx, fy, lerp(fy, bottom, range(rng, 0.3, 0.7)), range(rng, 0.08, 0.24) * (rng() < 0.5 ? -1 : 1), width * 0.45, 0)
    }
  }
  bolt(strike, from, horizon, range(rng, -0.1, 0.1), 0.0045, 2 + Math.round(density * 3))

  // Light along the horizon, then the fields.
  const dawn = ctx.createLinearGradient(0, horizon - 0.22, 0, horizon)
  dawn.addColorStop(0, alpha(ink[0], 0))
  dawn.addColorStop(1, alpha(ink[0], 0.4))
  ctx.fillStyle = dawn
  ctx.fillRect(0, horizon - 0.22, W, 0.22)
  const field = ctx.createLinearGradient(0, horizon, 0, H)
  field.addColorStop(0, alpha(ink[1], 0.82))
  field.addColorStop(0.3, alpha(ink[1], 0.96))
  field.addColorStop(1, ink[1])
  ctx.fillStyle = field
  ctx.fillRect(0, horizon, W, H - horizon)

  // Everything on the ground is placed by depth: z = 1 at the bottom edge,
  // and further away as z grows. Offsets are from the middle of the road.
  const drop = H - horizon
  const at = (offset: number, z: number) => [vx + offset / z, horizon + drop / z] as const
  const half = lerp(0.42, 0.62, scale)
  const strip = (offset: number, width: number, z0: number, z1: number) => {
    ctx.beginPath()
    ctx.moveTo(...at(offset - width, z0))
    ctx.lineTo(...at(offset - width, z1))
    ctx.lineTo(...at(offset + width, z1))
    ctx.lineTo(...at(offset + width, z0))
    ctx.closePath()
    ctx.fill()
  }
  const wet = ctx.createLinearGradient(0, horizon, 0, H)
  wet.addColorStop(0, alpha(ink[0], 0.42))
  wet.addColorStop(0.25, alpha(ink[0], 0.16))
  wet.addColorStop(1, alpha(ink[0], 0.07))
  ctx.fillStyle = wet
  strip(0, half, 0.9, 60)
  ctx.fillStyle = alpha(ink[0], 0.55)
  for (const edge of [-1, 1]) strip(edge * half * 0.93, 0.006, 0.9, 40)
  ctx.fillStyle = alpha(ink[0], 0.9)
  const phase = rng()
  for (let k = 0; k < 24; k++) strip(0, 0.011, 0.75 + (k + phase) * 0.8, 0.75 + (k + phase) * 0.8 + 0.4)

  // Poles, far to near, each wired to the one behind it.
  const tall = lerp(0.85, 1.15, scale)
  const poles = Array.from({ length: 9 }, (_, i) => {
    const z = 1.5 + (8 - i) * 1.15
    const [x, foot] = at(side * (half + 0.16), z)
    return { x, foot, top: foot - tall / z, arm: 0.12 / z, thick: 0.02 / z, lean: range(rng, -0.05, 0.05) / z }
  })
  poles.forEach((p, i) => {
    const far = poles[i - 1]
    ctx.strokeStyle = ink[1]
    ctx.lineCap = 'butt'
    ctx.lineWidth = p.thick
    ctx.beginPath()
    ctx.moveTo(p.x, p.foot)
    ctx.lineTo(p.x + p.lean, p.top)
    ctx.moveTo(p.x + p.lean - p.arm, p.top + p.arm * 0.5)
    ctx.lineTo(p.x + p.lean + p.arm, p.top + p.arm * 0.5)
    ctx.stroke()
    if (!far) return
    ctx.lineWidth = Math.max(0.0012, p.thick * 0.16)
    ctx.beginPath()
    for (const end of [-1, 1]) {
      const x0 = far.x + far.lean + end * far.arm
      const y0 = far.top + far.arm * 0.5
      const x1 = p.x + p.lean + end * p.arm
      const y1 = p.top + p.arm * 0.5
      ctx.moveTo(x0, y0)
      ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + p.arm * 0.9, x1, y1)
    }
    ctx.stroke()
  })

  // Mist lies low over the far fields.
  const mist = ctx.createLinearGradient(0, horizon - 0.05, 0, horizon + 0.16)
  mist.addColorStop(0, alpha(ink[0], 0))
  mist.addColorStop(0.3, alpha(ink[0], 0.26))
  mist.addColorStop(1, alpha(ink[0], 0))
  ctx.fillStyle = mist
  ctx.fillRect(0, horizon - 0.05, W, 0.21)
}
