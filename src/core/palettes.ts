import { pick, rngFor, shuffled, type Rng } from './random'

export interface Palette {
  id: string
  name: string
  /** 4-6 hex colors. Recipes choose the roles (ground, accents) themselves. */
  colors: readonly string[]
  /**
   * Only on world palettes: the two colours a motif draws with (light, then
   * dark or second). It also fixes the roles in `colors`: the ground comes
   * first, then the accents in order of importance.
   */
  ink?: readonly [string, string]
}

/**
 * Curated palettes. Shared by every recipe, so a palette reads the same
 * whether it's on gradients or a flow field. A seed picks by position in this
 * list, so adding or moving one changes existing shared links. World palettes
 * live in `worlds.ts` for that reason.
 */
export const PALETTES: readonly Palette[] = [
  { id: 'dusk', name: 'Dusk', colors: ['#1b1a3a', '#4b3f72', '#e07a5f', '#f2cc8f', '#f4a6a6'] },
  { id: 'seaglass', name: 'Sea glass', colors: ['#0f2c3a', '#2a6f7f', '#7fc8c2', '#d8efe9', '#f6e7c8'] },
  { id: 'peach', name: 'Peach', colors: ['#ffd7ba', '#ffb4a2', '#e5989b', '#b5838d', '#6d6875'] },
  { id: 'moss', name: 'Moss', colors: ['#1f2a1f', '#3d5a3a', '#8aa56b', '#d9d4a7', '#efe6cf'] },
  { id: 'ink', name: 'Ink', colors: ['#0b0d17', '#1c2541', '#3a506b', '#5bc0be', '#c9f2e8'] },
  { id: 'ember', name: 'Ember', colors: ['#1a0b0b', '#5e1916', '#c2410c', '#f59e0b', '#fde68a'] },
  { id: 'lilac', name: 'Lilac', colors: ['#f4effa', '#d6c8f0', '#a99be0', '#7b6fd0', '#f6c6d8'] },
  { id: 'citrus', name: 'Citrus', colors: ['#fff7d6', '#ffd25a', '#ff9f45', '#ff6f61', '#5bb8a8'] },
  { id: 'nordic', name: 'Nordic', colors: ['#e9eef2', '#c5d3dc', '#8aa4b5', '#3f5a6b', '#d9b8a0'] },
  { id: 'aurora', name: 'Aurora', colors: ['#050816', '#0f3d3e', '#12a37f', '#7cf0bd', '#8a5cf6'] },
  { id: 'clay', name: 'Clay', colors: ['#efe3d3', '#d4a373', '#b5651d', '#6b3e26', '#a3b18a'] },
  { id: 'bloom', name: 'Night bloom', colors: ['#0d0221', '#261447', '#6b2d5c', '#f0a6ca', '#ffd6e0'] },
]

/** The palette a seed picks when none is set explicitly. */
export function paletteForSeed(seed: string): Palette {
  return pick(rngFor(seed, 'palette'), PALETTES)
}

/** Palette indexes in the order a recipe uses them: the ground, then the accents. */
export function colorOrder(rng: Rng, count: number, fixedRoles: boolean): number[] {
  const indexes = Array.from({ length: count }, (_, i) => i)
  return fixedRoles ? indexes : shuffled(rng, indexes)
}
