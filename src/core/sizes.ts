export interface OutputSize {
  id: string
  name: string
  width: number
  height: number
}

/** Phone only for now; desktop, ultrawide and square arrive with device presets. */
export const SIZES = {
  phone: { id: 'phone', name: 'Phone', width: 1179, height: 2556 },
} as const satisfies Record<string, OutputSize>

export type SizeId = keyof typeof SIZES
export const DEFAULT_SIZE: SizeId = 'phone'

export const isSizeId = (v: string | null): v is SizeId => v !== null && Object.hasOwn(SIZES, v)
