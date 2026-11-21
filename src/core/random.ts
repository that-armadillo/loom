/** A function returning a float in [0, 1). Same seed, same sequence. */
export type Rng = () => number

/** 32-bit string hash (cyrb53-style mix). Stable across browsers. */
export function hashString(str: string): number {
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (h1 ^ h2) >>> 0
}

/** Small, fast seeded PRNG. */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Independent random stream for one aspect ("facet") of a wallpaper.
 * Palette, layout, warp and grain each get their own stream, so changing
 * how one facet consumes randomness never shifts the others. This is what
 * makes per-setting locks possible later.
 */
export function rngFor(seed: string, facet: string): Rng {
  return mulberry32(hashString(`${seed}::${facet}`))
}

export const range = (rng: Rng, min: number, max: number): number => min + rng() * (max - min)

export const int = (rng: Rng, min: number, maxInclusive: number): number =>
  Math.floor(range(rng, min, maxInclusive + 1))

export const pick = <T>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)]

export function shuffled<T>(rng: Rng, items: readonly T[]): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
