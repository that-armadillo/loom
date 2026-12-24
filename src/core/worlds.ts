import type { MotifId } from '../motifs'
import type { RecipeId } from '../recipes'
import type { Palette } from './palettes'
import type { SliderKey } from './settings'

/**
 * A world is a mood borrowed from a film, game or show: its own palettes, the
 * style it looks best on, and one motif. The seed picks within it.
 */
export interface World {
  /** In shared links (`f`): do not rename. */
  id: string
  name: string
  /** The seed picks by position: adding or moving one changes that world's existing links. */
  palettes: ReadonlyArray<Palette & Required<Pick<Palette, 'ink'>>>
  recipe: RecipeId
  motif: MotifId
  /** Ranges the seed picks from, where the usual ones don't suit. */
  sliders?: Partial<Record<SliderKey, [number, number]>>
}

export const WORLDS: readonly World[] = [
  {
    id: 'spider-man',
    name: 'Spider-Man',
    recipe: 'soft',
    motif: 'web',
    palettes: [
      { id: 'spider-man-classic', name: 'Red and blue', colors: ['#b3121d', '#1b3fa0', '#e0262e', '#0d1b52'], ink: ['#fff1ea', '#0a0f2e'] },
      { id: 'spider-man-night', name: 'City night', colors: ['#0b1030', '#c1121f', '#1f3c9c', '#5b1a4a'], ink: ['#f3f0ff', '#e0262e'] },
      { id: 'spider-man-black', name: 'Black suit', colors: ['#08080b', '#2a0a10', '#d0142c', '#191922'], ink: ['#f2f2f5', '#e8112d'] },
    ],
  },
  {
    id: 'fallout',
    name: 'Fallout',
    recipe: 'soft',
    motif: 'vault',
    palettes: [
      { id: 'fallout-phosphor', name: 'Phosphor', colors: ['#03110a', '#0b3b20', '#167a3c', '#06210f'], ink: ['#5dff8f', '#021008'] },
      { id: 'fallout-vault', name: 'Vault suit', colors: ['#0d2f5e', '#1a5fae', '#2f7fc4', '#0a2142'], ink: ['#ffd23f', '#0a2142'] },
      { id: 'fallout-wasteland', name: 'Wasteland', colors: ['#a8875a', '#d8b878', '#6f6a45', '#e8d3a0'], ink: ['#fbeec6', '#3a3222'] },
    ],
    sliders: { grain: [45, 75] },
  },
  {
    id: 'deus-ex',
    name: 'Deus Ex: Mankind Divided',
    recipe: 'soft',
    motif: 'facets',
    palettes: [
      { id: 'deus-ex-gold', name: 'Black and gold', colors: ['#0b0906', '#8a5a10', '#2a1d0a', '#d79a24'], ink: ['#ffc247', '#070504'] },
      { id: 'deus-ex-prague', name: 'Prague', colors: ['#10151b', '#33424f', '#c98a1e', '#1c262f'], ink: ['#ffbe4d', '#0a0e12'] },
    ],
  },
  {
    id: 'x-files',
    name: 'The X-Files',
    recipe: 'soft',
    motif: 'beam',
    palettes: [
      { id: 'x-files-forest', name: 'Night forest', colors: ['#06110f', '#12332d', '#1f5247', '#0a1f1c'], ink: ['#d9ffe9', '#020605'] },
      { id: 'x-files-cold', name: 'Cold case', colors: ['#070d18', '#16304d', '#2b5673', '#0b1a2c'], ink: ['#e4f4ff', '#02050a'] },
      { id: 'x-files-amber', name: 'Desert lights', colors: ['#120c0a', '#3d2516', '#74451f', '#1f1410'], ink: ['#ffe9bd', '#070403'] },
    ],
    sliders: { grain: [50, 85] },
  },
  {
    id: 'mass-effect',
    name: 'Mass Effect',
    recipe: 'stars',
    motif: 'relay',
    palettes: [
      { id: 'mass-effect-relay', name: 'Relay', colors: ['#040914', '#0f3b73', '#2f8fd8', '#bfe9ff'], ink: ['#c9f0ff', '#1f7fd6'] },
      { id: 'mass-effect-red', name: 'Red giant', colors: ['#080507', '#5c1014', '#d8352a', '#ffd9c7'], ink: ['#ffe3d6', '#e0341f'] },
      { id: 'mass-effect-nebula', name: 'Nebula', colors: ['#080616', '#3a1f78', '#8a4fd6', '#f0c8ff'], ink: ['#f3dcff', '#7a45e0'] },
    ],
  },
  {
    id: 'invincible',
    name: 'Invincible',
    recipe: 'waves',
    motif: 'burst',
    palettes: [
      { id: 'invincible-suit', name: 'Yellow and blue', colors: ['#ffd21f', '#1d9fe0', '#0f5fae', '#1580c8'], ink: ['#101014', '#c8102e'] },
      { id: 'invincible-sky', name: 'Open sky', colors: ['#38b6ee', '#ffd21f', '#ffb21a', '#ffe35c'], ink: ['#ffffff', '#c8102e'] },
      { id: 'invincible-dark', name: 'Dark suit', colors: ['#0d1220', '#123f7a', '#0b2447', '#1c63b0'], ink: ['#050608', '#d4122f'] },
    ],
    sliders: { grain: [5, 25], density: [15, 45] },
  },
  {
    id: 'skyrim',
    name: 'Skyrim',
    recipe: 'soft',
    motif: 'peaks',
    palettes: [
      { id: 'skyrim-throat', name: 'High pass', colors: ['#5f7688', '#8fa5b3', '#3d5163', '#b9c8d0'], ink: ['#eef5f8', '#1c2731'] },
      { id: 'skyrim-aurora', name: 'Northern lights', colors: ['#07131f', '#0e3a45', '#1d6b62', '#0b2033'], ink: ['#b5f5dc', '#050c14'] },
      { id: 'skyrim-rift', name: 'Autumn dusk', colors: ['#4a3040', '#c0703a', '#7a4a4a', '#e0a25a'], ink: ['#ffe9cf', '#1f1620'] },
    ],
  },
]

const WORLD_BY_ID: ReadonlyMap<string, World> = new Map(WORLDS.map((w) => [w.id, w]))

export const worldById = (id: string | null | undefined): World | undefined => (id ? WORLD_BY_ID.get(id) : undefined)
