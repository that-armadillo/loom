import { describe, expect, it } from 'vitest'
import { softField } from '../recipes/soft'
import { PALETTES, paletteForSeed } from './palettes'
import { hashString, mulberry32, rngFor } from './random'
import { cleanSeed, randomSeed } from './seed'
import { fromSearch, toSearch } from './state'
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
    const state = { recipe: 'soft', seed: 'quiet harbor & co', size: 'phone' } as const
    expect(fromSearch(toSearch(state))).toEqual(state)
  })

  it('needs a seed and falls back on unknown values', () => {
    expect(fromSearch('?r=soft')).toBeNull()
    expect(fromSearch('?s=abc&r=nope&d=fridge')).toEqual({ seed: 'abc', recipe: 'soft', size: 'phone' })
  })
})

describe('soft gradients', () => {
  const palette = PALETTES[0]

  it('renders the same field for the same seed', () => {
    expect(softField('a', palette, 40, 80)).toEqual(softField('a', palette, 40, 80))
  })

  it('renders a different field for a different seed', () => {
    expect(softField('a', palette, 40, 80)).not.toEqual(softField('b', palette, 40, 80))
  })

  it('produces opaque, valid pixels for every palette', () => {
    for (const p of PALETTES) {
      const data = softField('check', p, 24, 48)
      for (let i = 3; i < data.length; i += 4) expect(data[i]).toBe(255)
    }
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
