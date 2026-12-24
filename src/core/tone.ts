import { hexToOklab, writeOklabAsRgb } from './color'
import type { Palette } from './palettes'

/**
 * Tone shifts a palette lighter or darker without changing its hues, so one
 * seed gives a matching light and dark wallpaper. `auto` leaves the palette
 * alone (and every existing link looks exactly as before).
 */
export type Tone = 'auto' | 'light' | 'dark'

export const TONES: readonly Tone[] = ['auto', 'light', 'dark']
export const isTone = (v: string | null): v is Tone => v === 'auto' || v === 'light' || v === 'dark'

const hex2 = (n: number) => Math.round(n).toString(16).padStart(2, '0')

function shift(color: string, tone: 'light' | 'dark'): string {
  const [L, a, b] = hexToOklab(color)
  // Light lifts lightness toward white; dark pulls it toward black.
  const L2 = tone === 'light' ? 0.5 + L * 0.5 : L * 0.55
  const chroma = tone === 'light' ? 0.85 : 0.9
  const px = new Uint8ClampedArray(4)
  writeOklabAsRgb(L2, a * chroma, b * chroma, px, 0)
  return `#${hex2(px[0])}${hex2(px[1])}${hex2(px[2])}`
}

export function tonePalette(palette: Palette, tone: Tone | undefined): Palette {
  if (!tone || tone === 'auto') return palette
  const toned: Palette = { ...palette, colors: palette.colors.map((c) => shift(c, tone)) }
  if (palette.ink) toned.ink = [shift(palette.ink[0], tone), shift(palette.ink[1], tone)]
  return toned
}
