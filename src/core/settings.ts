import { PALETTES, paletteForSeed, type Palette } from './palettes'
import { pick, range, rngFor } from './random'
import { WORLDS, type World } from './worlds'

/**
 * The adjustable parts of a wallpaper. Sliders are integers 0-100 so they
 * round-trip through the URL exactly.
 *
 * Every setting is derived from the seed unless it is locked. A locked
 * setting is stored explicitly and survives Shuffle. Moving a slider or
 * picking a palette locks it; unlocking hands it back to the seed.
 */
export interface Settings {
  palette: string
  density: number
  scale: number
  grain: number
}

export type SettingKey = keyof Settings
export type SliderKey = Exclude<SettingKey, 'palette'>
export type Locked = Partial<Settings>

export const SLIDERS: ReadonlyArray<{ key: SliderKey; label: string; hint: string }> = [
  { key: 'density', label: 'Density', hint: 'How many colour shapes' },
  { key: 'scale', label: 'Scale', hint: 'How large the shapes are' },
  { key: 'grain', label: 'Grain', hint: 'Film grain strength' },
]

/** Range each slider is picked from when it follows the seed. */
const DERIVED_RANGE: Record<SliderKey, [number, number]> = {
  density: [20, 70],
  scale: [30, 75],
  grain: [30, 60],
}

/** A world narrows what the seed can pick: its own palettes, and its own slider ranges where it has them. */
export function derivedSetting<K extends SettingKey>(seed: string, key: K, world?: World): Settings[K] {
  if (key === 'palette') return (world ? pick(rngFor(seed, 'palette'), world.palettes) : paletteForSeed(seed)).id as Settings[K]
  const [lo, hi] = world?.sliders?.[key as SliderKey] ?? DERIVED_RANGE[key as SliderKey]
  return Math.round(range(rngFor(seed, `setting:${key}`), lo, hi)) as Settings[K]
}

export function resolveSettings(seed: string, locked: Locked, world?: World): Settings {
  return {
    palette: locked.palette ?? derivedSetting(seed, 'palette', world),
    density: locked.density ?? derivedSetting(seed, 'density', world),
    scale: locked.scale ?? derivedSetting(seed, 'scale', world),
    grain: locked.grain ?? derivedSetting(seed, 'grain', world),
  }
}

/** Every palette a link or a lock can name, world palettes included. */
export const PALETTE_BY_ID: ReadonlyMap<string, Palette> = new Map(
  [...PALETTES, ...WORLDS.flatMap((w) => w.palettes)].map((p) => [p.id, p]),
)

export function paletteById(id: string): Palette {
  return PALETTE_BY_ID.get(id) ?? PALETTES[0]
}

export const clampSlider = (n: number): number => Math.min(100, Math.max(0, Math.round(n)))
