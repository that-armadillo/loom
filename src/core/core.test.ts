import { describe, expect, it } from 'vitest'
import { flowLayout } from '../recipes/flow'
import { wavesLayout } from '../recipes/waves'
import { softField } from '../recipes/soft'
import { PALETTES, paletteForSeed } from './palettes'
import { hashString, mulberry32, rngFor } from './random'
import { cleanSeed, randomSeed, todaySeed } from './seed'
import { fromSearch, toggleLock, toSearch, withRecipe, withSeed, withSetting, withSize, type WallpaperState } from './state'
import { derivedSetting, resolveSettings } from './settings'
import { addGrain } from './render'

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
    for (const size of ['phone', 'desktop', 'ultrawide', 'square'] as const) {
      const next = withSize(base, size)
      expect(next.seed).toBe('one')
      expect(next.locked).toEqual({ grain: 10 })
      expect(fromSearch(toSearch(next))).toEqual(next)
    }
    expect(withSize(base, 'phone')).toBe(base)
  })
})
