import type { Ctx2D } from '../core/canvas'
import { hexToOklab, writeOklabAsRgb, type Oklab } from '../core/color'
import { createNoise2D } from '../core/noise'
import type { Palette } from '../core/palettes'
import { range, rngFor } from '../core/random'
import type { Recipe } from './types'

/**
 * Stars: a night sky of soft glowing points, clustered by noise and joined
 * to their nearest neighbours by faint lines, over a few drifting washes of
 * colour. The ground is the darkest palette colour. Laid out in units of
 * the short side, so a preview and an export draw the same sky.
 */

export interface StarsOptions {
  /** 0-1: how many stars. */
  density: number
  /** 0-1: how big the stars are and how far the lines reach. */
  scale: number
}

export interface Star {
  x: number
  y: number
  /** Core radius, in units. */
  r: number
  color: Oklab
}

export interface Haze {
  x: number
  y: number
  r: number
  color: Oklab
}

export interface StarsLayout {
  ground: Oklab
  haze: Haze[]
  stars: Star[]
  /** Index pairs with an opacity 0-1. */
  links: Array<[number, number, number]>
}

const MAX_STARS = 1500
const MAX_LINKS_PER_STAR = 2

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const mix = (a: Oklab, b: Oklab, t: number): Oklab => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]

export function starsLayout(seed: string, opts: StarsOptions, aspect: number, colors: readonly string[]): StarsLayout {
  const { density, scale } = opts
  const W = aspect >= 1 ? aspect : 1
  const H = aspect >= 1 ? 1 : 1 / aspect

  const lab = colors.map(hexToOklab).sort((a, b) => a[0] - b[0])
  const ground = lab[0]
  const lights = lab.slice(1)

  const rng = rngFor(seed, 'layout')
  const haze: Haze[] = Array.from({ length: 3 }, (_, i) => ({
    x: range(rng, 0, W),
    y: range(rng, 0, H),
    r: range(rng, 0.5, 1.1) * Math.max(W, H) * 0.6,
    color: mix(ground, lights[Math.min(i, lights.length - 1)], 0.55),
  }))

  // Candidates are kept more often where a slow noise field is high, so
  // stars gather in loose clusters with quiet gaps between them.
  const noise = createNoise2D(rngFor(seed, 'clusters'))
  const count = Math.min(MAX_STARS, Math.round((30 + density * 170) * W * H))
  const sizeK = lerp(0.7, 1.7, scale)
  const stars: Star[] = []
  for (let tries = 0; stars.length < count && tries < count * 30; tries++) {
    const x = rng() * W
    const y = rng() * H
    if (rng() > 0.3 + 0.7 * (noise(x * 1.6, y * 1.6) * 0.5 + 0.5)) continue
    const size = rng() ** 3
    stars.push({
      x,
      y,
      r: (0.0012 + size * 0.0045) * sizeK,
      // Bigger stars take the lighter colours.
      color: lights[Math.min(lights.length - 1, Math.floor((size * 0.6 + rng() * 0.4) * lights.length))],
    })
  }

  const maxD = lerp(0.07, 0.18, scale)
  const seen = new Set<number>()
  const links: StarsLayout['links'] = []
  for (let i = 0; i < stars.length; i++) {
    const near: Array<[number, number]> = []
    for (let j = 0; j < stars.length; j++) {
      if (i === j) continue
      const d = Math.hypot(stars[i].x - stars[j].x, stars[i].y - stars[j].y)
      if (d < maxD) near.push([d, j])
    }
    near.sort((a, b) => a[0] - b[0])
    for (const [d, j] of near.slice(0, MAX_LINKS_PER_STAR)) {
      const key = Math.min(i, j) * (MAX_STARS + 1) + Math.max(i, j)
      if (seen.has(key)) continue
      seen.add(key)
      links.push([Math.min(i, j), Math.max(i, j), 1 - d / maxD])
    }
  }
  return { ground, haze, stars, links }
}

function css([L, A, B]: Oklab, alpha = 1): string {
  const px = new Uint8ClampedArray(4)
  writeOklabAsRgb(L, A, B, px, 0)
  return `rgb(${px[0]} ${px[1]} ${px[2]} / ${alpha})`
}

function drawStars(ctx: Ctx2D, seed: string, width: number, height: number, palette: Palette, opts: StarsOptions) {
  const unit = Math.min(width, height)
  const { ground, haze, stars, links } = starsLayout(seed, opts, width / height, palette.colors)

  ctx.save()
  ctx.fillStyle = css(ground)
  ctx.fillRect(0, 0, width, height)
  ctx.scale(unit, unit)
  const W = width / unit
  const H = height / unit

  for (const h of haze) {
    const g = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, h.r)
    g.addColorStop(0, css(h.color, 0.55))
    g.addColorStop(1, css(h.color, 0))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }

  ctx.lineWidth = 0.0016
  ctx.lineCap = 'round'
  for (const [i, j, strength] of links) {
    const a = stars[i]
    const b = stars[j]
    ctx.strokeStyle = css(mix(a.color, b.color, 0.5), 0.18 + strength * 0.5)
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
  }

  for (const s of stars) {
    const glow = s.r * 7
    const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, glow)
    g.addColorStop(0, css(s.color, 0.55))
    g.addColorStop(1, css(s.color, 0))
    ctx.fillStyle = g
    ctx.fillRect(s.x - glow, s.y - glow, glow * 2, glow * 2)
    ctx.fillStyle = css(s.color)
    ctx.beginPath()
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

export const stars: Recipe = {
  id: 'stars',
  name: 'Stars',
  version: 1,
  draw(ctx, { seed, width, height, palette, density, scale }) {
    drawStars(ctx, seed, width, height, palette, { density, scale })
  },
}
