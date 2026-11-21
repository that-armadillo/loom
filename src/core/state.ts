import { DEFAULT_RECIPE, isRecipeId, type RecipeId } from '../recipes'
import { PALETTE_BY_ID } from './palettes'
import { cleanSeed } from './seed'
import { clampSlider, resolveSettings, SLIDERS, type Locked, type SettingKey, type Settings } from './settings'
import { DEFAULT_SIZE, isSizeId, type SizeId } from './sizes'

/**
 * Everything needed to recreate a wallpaper. This is the whole app state
 * that matters, and it round-trips through the URL.
 *
 * `locked` holds only the settings the user fixed. Everything else is
 * derived from the seed, so Shuffle = new seed, same `locked`.
 */
export interface WallpaperState {
  recipe: RecipeId
  seed: string
  size: SizeId
  locked: Locked
}

/** Bumped only if the URL format itself changes. */
export const URL_VERSION = 1

/** URL keys for locked settings. Short, so links stay readable. */
const LOCK_PARAMS = { palette: 'p', density: 'n', scale: 'z', grain: 'g' } as const

export function toSearch(state: WallpaperState): string {
  const params = new URLSearchParams({
    v: String(URL_VERSION),
    r: state.recipe,
    s: state.seed,
    d: state.size,
  })
  const { locked } = state
  if (locked.palette !== undefined) params.set(LOCK_PARAMS.palette, locked.palette)
  for (const { key } of SLIDERS) {
    const value = locked[key]
    if (value !== undefined) params.set(LOCK_PARAMS[key], String(value))
  }
  return `?${params.toString()}`
}

function parseSlider(raw: string | null): number | undefined {
  if (raw === null || raw.trim() === '') return undefined
  const n = Number(raw)
  return Number.isFinite(n) ? clampSlider(n) : undefined
}

/** Returns null when the URL has no usable seed. Unknown values fall back to defaults. */
export function fromSearch(search: string): WallpaperState | null {
  const params = new URLSearchParams(search)
  const seed = cleanSeed(params.get('s'))
  if (!seed) return null
  const r = params.get('r')
  const d = params.get('d')

  const locked: Locked = {}
  const palette = params.get(LOCK_PARAMS.palette)
  if (palette !== null && PALETTE_BY_ID.has(palette)) locked.palette = palette
  for (const { key } of SLIDERS) {
    const value = parseSlider(params.get(LOCK_PARAMS[key]))
    if (value !== undefined) locked[key] = value
  }

  return {
    seed,
    recipe: isRecipeId(r) ? r : DEFAULT_RECIPE,
    size: isSizeId(d) ? d : DEFAULT_SIZE,
    locked,
  }
}

// Pure transitions, so the UI rules are testable without a browser.

/** New seed; locked settings carry over, everything else follows the new seed. */
export function withSeed(state: WallpaperState, seed: string): WallpaperState {
  return { ...state, seed }
}

/** Switching recipe keeps the seed and every lock: same mood, new style. */
export function withRecipe(state: WallpaperState, recipe: RecipeId): WallpaperState {
  return state.recipe === recipe ? state : { ...state, recipe }
}

/** Switching size keeps seed and locks: same wallpaper, new shape. */
export function withSize(state: WallpaperState, size: SizeId): WallpaperState {
  return state.size === size ? state : { ...state, size }
}

/** Setting a value locks it. Returns the same object if nothing changed. */
export function withSetting<K extends SettingKey>(state: WallpaperState, key: K, value: Settings[K]): WallpaperState {
  if (state.locked[key] === value) return state
  return { ...state, locked: { ...state.locked, [key]: value } }
}

/** Lock pins the value currently shown; unlock hands the setting back to the seed. */
export function toggleLock(state: WallpaperState, key: SettingKey): WallpaperState {
  if (state.locked[key] !== undefined) {
    const locked = { ...state.locked }
    delete locked[key]
    return { ...state, locked }
  }
  return withSetting(state, key, resolveSettings(state.seed, state.locked)[key])
}
