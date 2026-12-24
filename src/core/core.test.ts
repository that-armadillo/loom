import { describe, expect, it } from 'vitest'
import { flowLayout } from '../recipes/flow'
import { wavesLayout } from '../recipes/waves'
import { softField } from '../recipes/soft'
import { PALETTES, paletteForSeed } from './palettes'
import { hashString, mulberry32, rngFor } from './random'
import { cleanSeed, isDateSeed, randomSeed, shiftDaySeed, todaySeed } from './seed'
import { starsLayout } from '../recipes/stars'
import { clampDims, CUSTOM_LIMITS } from './sizes'
import { tonePalette } from './tone'
import { clearLocks, fromSearch, stateDims, toggleLock, toSearch, withCustomSize, withRecipe, withSeed, withSetting, withSize, withTone, withWorld, type WallpaperState } from './state'
import { derivedSetting, resolveSettings } from './settings'
import { addGrain } from './render'
import type { Ctx2D } from './canvas'
import { MOTIFS } from '../motifs'
import { worldById, WORLDS } from './worlds'

const take = (rng: () => number, n: number) => Array.from({ length: n }, rng)

describe('random', () => {
  it('is deterministic for the same seed', () => {
    expect(take(mulberry32(42), 5)).toEqual(take(mulberry32(42), 5))
    expect(hashString('amber-harbor-417')).toBe(hashString('amber-harbor-417'))
  })

  it('gives each facet its own stream', () => {
    expect(take(rngFor('s', 'palette'), 3)).not.toEqual(take(rngFor('s', 'layout'), 3))
  })

  it('pins known values so accidental changes to the generator break loudly', () => {
    // If this fails, every shared link changes. Only update on purpose.
    expect(hashString('loom')).toMatchInlineSnapshot(`1337098398`)
    expect(mulberry32(1)()).toMatchInlineSnapshot(`0.6270739405881613`)
  })
})

describe('seed', () => {
  it('makes readable seeds', () => {
    expect(randomSeed()).toMatch(/^[a-z]+-[a-z]+-\d{3}$/)
  })

  it('cleans user seeds', () => {
    expect(cleanSeed('  hello  ')).toBe('hello')
    expect(cleanSeed('   ')).toBeNull()
    expect(cleanSeed(null)).toBeNull()
    expect(cleanSeed('x'.repeat(200))).toHaveLength(64)
  })
})

describe('url state', () => {
  it('round-trips', () => {
    const plain: WallpaperState = { recipe: 'soft', seed: 'quiet harbor & co', size: 'phone', locked: {} }
    expect(fromSearch(toSearch(plain))).toEqual(plain)
    const locked: WallpaperState = { ...plain, locked: { palette: 'moss', density: 0, scale: 100, grain: 42 } }
    expect(fromSearch(toSearch(locked))).toEqual(locked)
  })

  it('needs a seed and falls back on unknown values', () => {
    expect(fromSearch('?r=soft')).toBeNull()
    expect(fromSearch('?s=abc&r=nope&d=fridge')).toEqual({ seed: 'abc', recipe: 'soft', size: 'phone', locked: {} })
  })

  it('ignores bad locked values and clamps sliders', () => {
    expect(fromSearch('?s=abc&p=nope&n=abc&z=&g=250')?.locked).toEqual({ grain: 100 })
    expect(fromSearch('?s=abc&n=-5&z=33.6')?.locked).toEqual({ density: 0, scale: 34 })
  })
})

describe('soft gradients', () => {
  const opts = { palette: PALETTES[0], density: 0.5, scale: 0.5 }

  it('renders the same field for the same seed', () => {
    expect(softField('a', opts, 40, 80)).toEqual(softField('a', opts, 40, 80))
  })

  it('renders a different field for a different seed', () => {
    expect(softField('a', opts, 40, 80)).not.toEqual(softField('b', opts, 40, 80))
  })

  it('produces opaque, valid pixels for every palette', () => {
    for (const p of PALETTES) {
      const data = softField('check', { ...opts, palette: p }, 24, 48)
      for (let i = 3; i < data.length; i += 4) expect(data[i]).toBe(255)
    }
  })

  it('responds to density and scale', () => {
    expect(softField('a', { ...opts, density: 0 }, 40, 80)).not.toEqual(softField('a', { ...opts, density: 1 }, 40, 80))
    expect(softField('a', { ...opts, scale: 0 }, 40, 80)).not.toEqual(softField('a', { ...opts, scale: 1 }, 40, 80))
  })

  it('picks palettes from the seed', () => {
    expect(paletteForSeed('a')).toBe(paletteForSeed('a'))
    const seen = new Set(Array.from({ length: 200 }, (_, i) => paletteForSeed(`s${i}`).id))
    expect(seen.size).toBe(PALETTES.length)
  })
})

describe('grain', () => {
  it('is deterministic and keeps alpha', () => {
    const a = new Uint8ClampedArray(64).fill(128)
    const b = new Uint8ClampedArray(64).fill(128)
    addGrain(a, rngFor('g', 'grain'), 0.05)
    addGrain(b, rngFor('g', 'grain'), 0.05)
    expect(a).toEqual(b)
    expect(a[3]).toBe(128)
    expect(a[0]).toBe(a[1])
  })
})

describe('locks', () => {
  const base: WallpaperState = { recipe: 'soft', seed: 'one', size: 'phone', locked: {} }

  it('derives every setting from the seed when nothing is locked', () => {
    const s = resolveSettings('one', {})
    expect(s).toEqual(resolveSettings('one', {}))
    for (const v of [s.density, s.scale, s.grain]) expect(Number.isInteger(v) && v >= 0 && v <= 100).toBe(true)
  })

  it('setting a value locks it and Shuffle keeps it', () => {
    const tuned = withSetting(withSetting(base, 'palette', 'ember'), 'grain', 5)
    const shuffled = withSeed(tuned, 'two')
    expect(resolveSettings(shuffled.seed, shuffled.locked)).toMatchObject({ palette: 'ember', grain: 5 })
    expect(resolveSettings(shuffled.seed, shuffled.locked).density).toBe(derivedSetting('two', 'density'))
  })

  it('re-selecting the same value is a no-op', () => {
    const tuned = withSetting(base, 'palette', 'ember')
    expect(withSetting(tuned, 'palette', 'ember')).toBe(tuned)
  })

  it('lock pins the shown value; unlock returns it to the seed', () => {
    const shown = resolveSettings('one', {}).scale
    const locked = toggleLock(base, 'scale')
    expect(locked.locked).toEqual({ scale: shown })
    const moved = withSetting(locked, 'scale', 99)
    expect(toggleLock(moved, 'scale').locked).toEqual({})
  })
})

describe('flow recipe', () => {
  const opts = { density: 0.5, scale: 0.5 }

  it('is deterministic for a seed', () => {
    expect(flowLayout('one', opts, 0.46, 5)).toEqual(flowLayout('one', opts, 0.46, 5))
    expect(flowLayout('one', opts, 0.46, 5)).not.toEqual(flowLayout('two', opts, 0.46, 5))
  })

  it('density adds lines and keeps the earlier ones', () => {
    const few = flowLayout('one', { density: 0.2, scale: 0.5 }, 0.46, 5)
    const many = flowLayout('one', { density: 0.9, scale: 0.5 }, 0.46, 5)
    expect(many.lines.length).toBeGreaterThan(few.lines.length)
    expect(many.lines[0]).toEqual(few.lines[0])
  })

  it('picks a ground that is not an accent', () => {
    const { groundIndex, accents } = flowLayout('one', opts, 0.46, 5)
    expect(accents).not.toContain(groundIndex)
  })
})

describe('recipe switching', () => {
  it('keeps seed and locks', () => {
    const s: WallpaperState = { recipe: 'soft', seed: 'one', size: 'phone', locked: { grain: 10 } }
    expect(withRecipe(s, 'flow')).toEqual({ ...s, recipe: 'flow' })
    expect(withRecipe(s, 'soft')).toBe(s)
  })
})

describe('waves recipe', () => {
  const colors = PALETTES[0].colors
  const opts = { density: 0.5, scale: 0.5 }

  it('is deterministic for a seed', () => {
    expect(wavesLayout('one', opts, 0.46, colors)).toEqual(wavesLayout('one', opts, 0.46, colors))
    expect(wavesLayout('one', opts, 0.46, colors)).not.toEqual(wavesLayout('two', opts, 0.46, colors))
  })

  it('density adds layers; every layer has a finite edge', () => {
    const few = wavesLayout('one', { density: 0, scale: 0.5 }, 0.46, colors)
    const many = wavesLayout('one', { density: 1, scale: 0.5 }, 0.46, colors)
    expect(many.layers.length).toBeGreaterThan(few.layers.length)
    for (const l of many.layers) expect(l.edge.every(Number.isFinite)).toBe(true)
  })
})

describe('size presets and today', () => {
  it('formats today as a local ISO date', () => {
    expect(todaySeed(new Date(2026, 10, 21))).toBe('2026-11-21')
    expect(todaySeed(new Date(2026, 0, 5))).toBe('2026-01-05')
  })

  it('round-trips every size and keeps seed and locks when switching', () => {
    const base: WallpaperState = { recipe: 'flow', seed: 'one', size: 'phone', locked: { grain: 10 } }
    for (const size of ['phone', 'android', 'tablet', 'desktop', 'ultrawide', 'square'] as const) {
      const next = withSize(base, size)
      expect(next.seed).toBe('one')
      expect(next.locked).toEqual({ grain: 10 })
      expect(fromSearch(toSearch(next))).toEqual(next)
    }
    expect(withSize(base, 'phone')).toBe(base)
  })
})

describe('stars recipe', () => {
  const colors = PALETTES[5].colors
  const opts = { density: 0.5, scale: 0.5 }

  it('is deterministic for a seed', () => {
    expect(starsLayout('one', opts, 0.46, colors)).toEqual(starsLayout('one', opts, 0.46, colors))
    expect(starsLayout('one', opts, 0.46, colors)).not.toEqual(starsLayout('two', opts, 0.46, colors))
  })

  it('density adds stars; links point at real stars and stay short', () => {
    const few = starsLayout('one', { density: 0, scale: 0.5 }, 0.46, colors)
    const many = starsLayout('one', { density: 1, scale: 0.5 }, 0.46, colors)
    expect(many.stars.length).toBeGreaterThan(few.stars.length)
    for (const [i, j, strength] of many.links) {
      expect(i).toBeLessThan(j)
      expect(j).toBeLessThan(many.stars.length)
      expect(strength).toBeGreaterThan(0)
      expect(strength).toBeLessThanOrEqual(1)
    }
  })

  it('keeps every star inside the picture', () => {
    const { stars } = starsLayout('one', opts, 0.46, colors)
    for (const s of stars) {
      expect(s.x).toBeGreaterThanOrEqual(0)
      expect(s.x).toBeLessThanOrEqual(1)
      expect(s.y).toBeGreaterThanOrEqual(0)
      expect(s.y).toBeLessThanOrEqual(1 / 0.46)
    }
  })
})

describe('tone', () => {
  it('leaves the palette alone for auto and shifts it for light and dark', () => {
    const p = PALETTES[0]
    expect(tonePalette(p, undefined)).toBe(p)
    expect(tonePalette(p, 'auto')).toBe(p)
    const light = tonePalette(p, 'light').colors
    const dark = tonePalette(p, 'dark').colors
    expect(light).toHaveLength(p.colors.length)
    expect(light).not.toEqual(dark)
    for (const c of [...light, ...dark]) expect(c).toMatch(/^#[0-9a-f]{6}$/)
  })

  it('is part of the link only when set, and round-trips', () => {
    const base: WallpaperState = { recipe: 'soft', seed: 'one', size: 'phone', locked: {} }
    expect(toSearch(base)).not.toContain('t=')
    const dark = withTone(base, 'dark')
    expect(fromSearch(toSearch(dark))).toEqual(dark)
    expect(withTone(dark, 'auto')).toEqual(base)
    expect(withTone(base, 'auto')).toBe(base)
    expect(fromSearch('?s=a&t=nope')?.tone).toBeUndefined()
  })
})

describe('custom size', () => {
  it('clamps to the limits, including the total pixel count', () => {
    expect(clampDims(10, 99999)).toEqual({ width: CUSTOM_LIMITS.min, height: CUSTOM_LIMITS.max })
    const big = clampDims(6000, 6000)
    expect(big.width * big.height).toBeLessThanOrEqual(CUSTOM_LIMITS.maxPixels)
    expect(clampDims(NaN, 1000.4)).toEqual({ width: 1920, height: 1000 })
  })

  it('round-trips through the link and keeps seed and locks', () => {
    const base: WallpaperState = { recipe: 'soft', seed: 'one', size: 'phone', locked: { grain: 10 } }
    const custom = withCustomSize(base, 1600, 900)
    expect(stateDims(custom)).toEqual({ width: 1600, height: 900 })
    expect(custom.seed).toBe('one')
    expect(custom.locked).toEqual({ grain: 10 })
    expect(fromSearch(toSearch(custom))).toEqual(custom)
    expect(withCustomSize(custom, 1600, 900)).toBe(custom)
    expect(stateDims(withSize(base, 'custom'))).toEqual({ width: 1920, height: 1080 })
  })

  it('falls back to a safe size when the link has none', () => {
    expect(fromSearch('?s=a&d=custom')?.custom).toEqual({ width: 1920, height: 1080 })
    expect(fromSearch('?s=a&d=custom&w=99999&h=5')?.custom).toEqual({ width: 6000, height: 320 })
  })
})

describe('date seeds', () => {
  it('steps a day at a time across month and year ends', () => {
    expect(shiftDaySeed('2026-12-31', 1)).toBe('2027-01-01')
    expect(shiftDaySeed('2026-03-01', -1)).toBe('2026-02-28')
    expect(shiftDaySeed('2026-12-17', 0)).toBe('2026-12-17')
  })

  it('only treats real dates as date seeds', () => {
    expect(isDateSeed('2026-12-17')).toBe(true)
    expect(isDateSeed('2026-02-31')).toBe(false)
    expect(isDateSeed('amber-harbor-417')).toBe(false)
    expect(shiftDaySeed('nope', 1)).toBeNull()
  })
})

describe('unlock all', () => {
  it('hands every setting back to the seed', () => {
    const s: WallpaperState = { recipe: 'soft', seed: 'one', size: 'phone', locked: { grain: 10, palette: 'moss' } }
    expect(clearLocks(s).locked).toEqual({})
    const none = { ...s, locked: {} }
    expect(clearLocks(none)).toBe(none)
  })
})

/** Runs a motif against a context that writes down every call and every property set. */
function recordMotif(id: keyof typeof MOTIFS, seed: string, W = 1, H = 2.16): unknown[] {
  const calls: unknown[] = []
  const gradient = { addColorStop: (...args: unknown[]) => calls.push(['stop', ...args]) }
  const ctx = new Proxy({} as Ctx2D, {
    get: (_t, name) => (...args: unknown[]) => {
      calls.push([name, ...args])
      return gradient
    },
    set: (_t, name, value) => {
      calls.push([name, value === gradient ? 'gradient' : value])
      return true
    },
  })
  MOTIFS[id](ctx, { seed, W, H, ink: ['#ffeedd', '#102030'], density: 0.5, scale: 0.5 })
  return calls
}

describe('worlds', () => {
  const base: WallpaperState = { recipe: 'soft', seed: 'one', size: 'phone', locked: {} }

  it('round-trips in the link, and only appears there when set', () => {
    expect(toSearch(base)).not.toContain('f=')
    for (const { id } of WORLDS) {
      const s = withWorld(base, id)
      expect(s.world).toBe(id)
      expect(fromSearch(toSearch(s))).toEqual(s)
    }
    expect(fromSearch('?s=a&f=nope')).toEqual({ ...base, seed: 'a' })
  })

  it('switches to its own style, and drops only the palette lock', () => {
    const s = withWorld({ ...base, locked: { palette: 'moss', grain: 10 } }, 'mass-effect')
    expect(s).toEqual({ ...base, recipe: 'stars', world: 'mass-effect', locked: { grain: 10 } })
    expect(withWorld(s, 'mass-effect')).toBe(s)
    expect(withWorld(s, undefined)).toEqual({ ...base, recipe: 'stars', locked: { grain: 10 } })
  })

  it('keeps every seed within its own palettes and reaches all of them', () => {
    for (const w of WORLDS) {
      const seen = new Set(Array.from({ length: 100 }, (_, i) => resolveSettings(`s${i}`, {}, w).palette))
      expect([...seen].sort()).toEqual(w.palettes.map((p) => p.id).sort())
    }
  })

  it('lets a lock win, and a locked world palette round-trips', () => {
    const s = withWorld(base, 'fallout')
    expect(resolveSettings(s.seed, { palette: 'moss' }, worldById('fallout')).palette).toBe('moss')
    const locked = toggleLock(s, 'palette')
    expect(locked.locked.palette).toMatch(/^fallout-/)
    expect(fromSearch(toSearch(locked))).toEqual(locked)
  })

  it('has unique palette ids and valid colours', () => {
    const all = [...PALETTES, ...WORLDS.flatMap((w) => w.palettes)]
    expect(new Set(all.map((p) => p.id)).size).toBe(all.length)
    for (const p of all) {
      expect(new Set(p.colors).size).toBe(p.colors.length)
      for (const c of [...p.colors, ...(p.ink ?? [])]) expect(c).toMatch(/^#[0-9a-f]{6}$/)
    }
  })

  it('always uses the first world colour as the ground', () => {
    for (const seed of ['a', 'b', 'c', 'd', 'e']) {
      expect(flowLayout(seed, { density: 0, scale: 0.5 }, 0.46, 4, true).groundIndex).toBe(0)
    }
  })

  it('tones the motif colours with the palette', () => {
    const p = WORLDS[0].palettes[0]
    expect(tonePalette(p, 'dark').ink).not.toEqual(p.ink)
  })

  it('draws every motif the same way for a seed, with finite numbers, at any shape', () => {
    for (const id of Object.keys(MOTIFS) as Array<keyof typeof MOTIFS>) {
      for (const [W, H] of [[1, 2.16], [2.39, 1], [1, 1]]) {
        const calls = recordMotif(id, 'one', W, H)
        expect(calls).toEqual(recordMotif(id, 'one', W, H))
        expect(calls.flat().every((v) => typeof v !== 'number' || Number.isFinite(v))).toBe(true)
      }
      expect(recordMotif(id, 'one')).not.toEqual(recordMotif(id, 'two'))
    }
  })
})

describe('golden output', () => {
  // These pin what each recipe produces for fixed inputs. If one fails, every
  // existing shared link now looks different: that needs a deliberate decision
  // (bump the recipe's `version` and the URL `version`, or restore the old
  // output). Update the snapshot only on purpose.
  // Numbers are rounded to 4 decimals first: CI (Linux) and a Mac differ in the
  // last float digits of trig functions (the flow recipe showed it), which is
  // far below anything visible but would flip an exact hash.
  const hash = (v: unknown) =>
    hashString(JSON.stringify(v, (_k, x) => (typeof x === 'number' ? Math.round(x * 1e4) / 1e4 : x)))
  const colors = PALETTES[0].colors

  it('soft gradients', () => {
    const data = softField('golden', { palette: PALETTES[0], density: 0.5, scale: 0.5 }, 48, 96)
    expect(hashString(Array.from(data).join(','))).toMatchInlineSnapshot(`3493819664`)
  })

  it('flow', () => {
    expect(hash(flowLayout('golden', { density: 0.5, scale: 0.5 }, 0.46, 5))).toMatchInlineSnapshot(`1784165488`)
  })

  it('waves', () => {
    expect(hash(wavesLayout('golden', { density: 0.5, scale: 0.5 }, 0.46, colors))).toMatchInlineSnapshot(`1658452136`)
  })

  it('stars', () => {
    expect(hash(starsLayout('golden', { density: 0.5, scale: 0.5 }, 0.46, colors))).toMatchInlineSnapshot(`3301691460`)
  })

  it('derived settings, palettes and tones', () => {
    expect(hash(resolveSettings('golden', {}))).toMatchInlineSnapshot(`351196821`)
    expect(hash([tonePalette(PALETTES[0], 'light'), tonePalette(PALETTES[0], 'dark')])).toMatchInlineSnapshot(`2095893144`)
  })
  it('worlds and motifs', () => {
    for (const w of WORLDS) expect(hash([w.recipe, w.motif, resolveSettings('golden', {}, w), w.palettes.map((p) => [p.id, p.colors, p.ink])])).toMatchSnapshot(w.id)
    for (const id of Object.keys(MOTIFS) as Array<keyof typeof MOTIFS>) expect(hash(recordMotif(id, 'golden'))).toMatchSnapshot(id)
  })
})
