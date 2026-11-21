import { flow } from './flow'
import { soft } from './soft'
import type { Recipe } from './types'

export const RECIPES = { soft, flow } as const satisfies Record<string, Recipe>

export type RecipeId = keyof typeof RECIPES
export const DEFAULT_RECIPE: RecipeId = 'soft'

export const isRecipeId = (v: string | null): v is RecipeId => v !== null && Object.hasOwn(RECIPES, v)
