import { DEFAULT_RECIPE, isRecipeId, type RecipeId } from '../recipes'
import { cleanSeed } from './seed'
import { clampSlider, PALETTE_BY_ID, resolveSettings, SLIDERS, type Locked, type SettingKey, type Settings } from './settings'
import { clampDims, DEFAULT_CUSTOM, DEFAULT_SIZE, dimsOf, isSizeId, type Dims, type SizeId } from './sizes'
import { isTone, type Tone } from './tone'
import { worldById } from './worlds'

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
  /** Only set for `size: 'custom'`. */
  custom?: Dims
  /** Absent means `auto`: the palette as it is. */
  tone?: Tone
  /** World id from `worlds.ts`. Absent means none. */
  world?: string
}

/** Pixel size of the export for this state. */
export const stateDims = (state: Pick<WallpaperState, 'size' | 'custom'>): Dims => dimsOf(state.size, state.custom)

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
  if (state.size === 'custom') {
    const { width, height } = stateDims(state)
    params.set('w', String(width))
    params.set('h', String(height))
  }
  if (state.tone && state.tone !== 'auto') params.set('t', state.tone)
  if (state.world) params.set('f', state.world)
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

  const size = isSizeId(d) ? d : DEFAULT_SIZE
  const tone = params.get('t')
  const state: WallpaperState = {
    seed,
    recipe: isRecipeId(r) ? r : DEFAULT_RECIPE,
    size,
    locked,
  }
  if (size === 'custom') {
    const num = (key: string) => (params.get(key)?.trim() ? Number(params.get(key)) : NaN)
    state.custom = clampDims(num('w'), num('h'))
  }
  if (isTone(tone) && tone !== 'auto') state.tone = tone
  const world = worldById(params.get('f'))
  if (world) state.world = world.id
  return state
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
  if (state.size === size) return state
  return size === 'custom' ? { ...state, size, custom: state.custom ?? DEFAULT_CUSTOM } : { ...state, size }
}

/** Custom size: the dimensions are clamped to what an export can hold. */
export function withCustomSize(state: WallpaperState, width: number, height: number): WallpaperState {
  const custom = clampDims(width, height)
  const prev = state.custom ?? DEFAULT_CUSTOM
  if (state.size === 'custom' && prev.width === custom.width && prev.height === custom.height) return state
  return { ...state, size: 'custom', custom }
}

/** Lighter or darker version of the same wallpaper. `auto` drops the key. */
export function withTone(state: WallpaperState, tone: Tone): WallpaperState {
  if ((state.tone ?? 'auto') === tone) return state
  const next: WallpaperState = { ...state, tone }
  if (tone === 'auto') delete next.tone
  return next
}

/**
 * Entering a world also switches to the style it was designed on, and drops a
 * locked palette, or the world would show up in someone else's colours.
 * Leaving one keeps the style. Style and palette can still be changed after.
 */
export function withWorld(state: WallpaperState, id: string | undefined): WallpaperState {
  if (state.world === id) return state
  const { world: _world, ...next } = clearLock(state, 'palette')
  const world = worldById(id)
  return world ? { ...next, world: world.id, recipe: world.recipe } : next
}

/** Hands every locked setting back to the seed. */
export function clearLocks(state: WallpaperState): WallpaperState {
  return Object.keys(state.locked).length === 0 ? state : { ...state, locked: {} }
}

/** Setting a value locks it. Returns the same object if nothing changed. */
export function withSetting<K extends SettingKey>(state: WallpaperState, key: K, value: Settings[K]): WallpaperState {
  if (state.locked[key] === value) return state
  return { ...state, locked: { ...state.locked, [key]: value } }
}

/** Lock pins the value currently shown; unlock hands the setting back to the seed. */
export function toggleLock(state: WallpaperState, key: SettingKey): WallpaperState {
  if (state.locked[key] !== undefined) return clearLock(state, key)
  return withSetting(state, key, resolveSettings(state.seed, state.locked, worldById(state.world))[key])
}

function clearLock(state: WallpaperState, key: SettingKey): WallpaperState {
  const locked = { ...state.locked }
  delete locked[key]
  return { ...state, locked }
}
