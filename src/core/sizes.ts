export interface OutputSize {
  id: string
  name: string
  width: number
  height: number
}

export const SIZES = {
  phone: { id: 'phone', name: 'Phone', width: 1179, height: 2556 },
  desktop: { id: 'desktop', name: 'Desktop', width: 2560, height: 1440 },
  ultrawide: { id: 'ultrawide', name: 'Ultrawide', width: 3440, height: 1440 },
  square: { id: 'square', name: 'Square', width: 2048, height: 2048 },
} as const satisfies Record<string, OutputSize>

export type SizeId = keyof typeof SIZES
export const DEFAULT_SIZE: SizeId = 'phone'

export const isSizeId = (v: string | null): v is SizeId => v !== null && Object.hasOwn(SIZES, v)
