import type { Ctx2D } from '../core/canvas'

export interface MotifInput {
  seed: string
  /** Picture size in units of the short side. The context is already scaled to them. */
  W: number
  H: number
  /** `#rrggbb`: the light colour, then the dark or second one. */
  ink: readonly [string, string]
  /** 0-1. How much detail. */
  density: number
  /** 0-1. How large the shapes are. */
  scale: number
}

/**
 * The one shape that makes a world recognisable, drawn over the recipe and
 * under the grain. The rules for recipes hold here too: deterministic, random
 * numbers only from `rngFor(seed, facet)`, laid out in short-side units.
 * Shapes are abstract on purpose: no logos, characters or traced artwork.
 */
export type Motif = (ctx: Ctx2D, input: MotifInput) => void

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** `#rrggbb` with an opacity of 0-1. */
export const alpha = (hex: string, a: number) =>
  `${hex}${Math.round(Math.min(1, Math.max(0, a)) * 255).toString(16).padStart(2, '0')}`
