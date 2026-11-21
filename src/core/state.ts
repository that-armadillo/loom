import { DEFAULT_RECIPE, isRecipeId, type RecipeId } from '../recipes'
import { cleanSeed } from './seed'
import { DEFAULT_SIZE, isSizeId, type SizeId } from './sizes'

/**
 * Everything needed to recreate a wallpaper. This is the whole app state
 * that matters, and it round-trips through the URL.
 *
 * Settings that aren't set explicitly are derived from the seed. Later,
 * explicit settings (palette, density...) become optional fields here, and
 * a lock simply means "keep this field when shuffling the seed".
 */
export interface WallpaperState {
  recipe: RecipeId
  seed: string
  size: SizeId
}

/** Bumped only if the URL format itself changes. */
export const URL_VERSION = 1

export function toSearch(state: WallpaperState): string {
  const params = new URLSearchParams({
    v: String(URL_VERSION),
    r: state.recipe,
    s: state.seed,
    d: state.size,
  })
  return `?${params.toString()}`
}

/** Returns null when the URL has no usable seed. Unknown values fall back to defaults. */
export function fromSearch(search: string): WallpaperState | null {
  const params = new URLSearchParams(search)
  const seed = cleanSeed(params.get('s'))
  if (!seed) return null
  const r = params.get('r')
  const d = params.get('d')
  return {
    seed,
    recipe: isRecipeId(r) ? r : DEFAULT_RECIPE,
    size: isSizeId(d) ? d : DEFAULT_SIZE,
  }
}
