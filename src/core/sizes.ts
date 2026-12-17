export interface OutputSize {
  id: string
  name: string
  width: number
  height: number
}

export const SIZES = {
  phone: { id: 'phone', name: 'iPhone', width: 1179, height: 2556 },
  android: { id: 'android', name: 'Android', width: 1080, height: 2400 },
  tablet: { id: 'tablet', name: 'iPad', width: 2048, height: 2732 },
  desktop: { id: 'desktop', name: 'Desktop', width: 2560, height: 1440 },
  ultrawide: { id: 'ultrawide', name: 'Ultrawide', width: 3440, height: 1440 },
  square: { id: 'square', name: 'Square', width: 2048, height: 2048 },
} as const satisfies Record<string, OutputSize>

export type PresetId = keyof typeof SIZES
/** A preset, or `custom`: any width and height within `CUSTOM_LIMITS`. */
export type SizeId = PresetId | 'custom'
export const DEFAULT_SIZE: SizeId = 'phone'

export interface Dims {
  width: number
  height: number
}

/** Keeps a custom export inside what a canvas (and a phone) can hold. */
export const CUSTOM_LIMITS = { min: 320, max: 6000, maxPixels: 24_000_000 } as const
export const DEFAULT_CUSTOM: Dims = { width: 1920, height: 1080 }

export const isSizeId = (v: string | null): v is SizeId => v === 'custom' || (v !== null && Object.hasOwn(SIZES, v))

/** Whole pixels within the limits; the longer side shrinks if the area is too big. */
export function clampDims(width: number, height: number): Dims {
  const { min, max, maxPixels } = CUSTOM_LIMITS
  let w = Math.min(max, Math.max(min, Math.round(Number.isFinite(width) ? width : DEFAULT_CUSTOM.width)))
  let h = Math.min(max, Math.max(min, Math.round(Number.isFinite(height) ? height : DEFAULT_CUSTOM.height)))
  if (w * h > maxPixels) {
    const k = Math.sqrt(maxPixels / (w * h))
    w = Math.max(min, Math.floor(w * k))
    h = Math.max(min, Math.floor(h * k))
  }
  return { width: w, height: h }
}

export function dimsOf(size: SizeId, custom: Dims = DEFAULT_CUSTOM): Dims {
  return size === 'custom' ? custom : SIZES[size]
}

export const sizeName = (size: SizeId): string => (size === 'custom' ? 'Custom' : SIZES[size].name)
