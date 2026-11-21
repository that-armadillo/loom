import type { Ctx2D } from '../core/canvas'
import type { Palette } from '../core/palettes'

export interface RecipeInput {
  seed: string
  width: number
  height: number
  palette: Palette
  /** 0-1. How many shapes / how busy. Each recipe decides what that means. */
  density: number
  /** 0-1. How large the shapes are. */
  scale: number
  /**
   * Live preview while a slider moves: trade detail for speed. Optional to
   * honour; the full render that follows must not depend on it.
   */
  draft?: boolean
}

/**
 * A recipe draws one style of wallpaper. It must be deterministic: the same
 * input always paints the same pixels. Randomness comes only from
 * `rngFor(seed, facet)`. Grain and export are shared and live outside.
 *
 * If a recipe change would alter existing images, bump `version` so old
 * links can be detected (and, if it matters, keep the old code path).
 */
export interface Recipe {
  id: string
  name: string
  version: number
  draw(ctx: Ctx2D, input: RecipeInput): void
}
