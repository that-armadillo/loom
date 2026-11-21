/** Either kind of 2D context: recipes run on the main thread or in the render worker. */
export type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

/** A scratch canvas that works with or without a DOM (the worker has none). */
export function makeCanvas(width: number, height: number): HTMLCanvasElement | OffscreenCanvas {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height)
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  return c
}
