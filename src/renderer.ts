import { renderWallpaper, topLuma } from './core/render'
import type { WallpaperState } from './core/state'

export type ToWorker =
  | { type: 'init'; canvas: OffscreenCanvas }
  | { type: 'draw'; id: number; state: WallpaperState; draft: boolean; fade: boolean }
  | { type: 'export'; id: number; state: WallpaperState }

export type FromWorker =
  | { type: 'drawn'; id: number; fade: boolean; luma: number }
  | { type: 'exported'; id: number; blob: Blob | null }

export interface Renderer {
  /** Draws `state`; only the latest call is guaranteed to be drawn. */
  draw(state: WallpaperState, draft: boolean, fade: boolean): void
  /** Full-quality PNG of `state`. */
  export(state: WallpaperState): Promise<Blob | null>
  /** Called once new pixels are on screen and `fade` was asked for. */
  onFade: (() => void) | null
  /** Called after each draw with the brightness (0-1) of the top third. */
  onLuma: ((luma: number) => void) | null
}

/**
 * One renderer per canvas element. The canvas can be handed to a worker only
 * once, so it is kept for the element's lifetime (this also survives
 * StrictMode's mount, unmount, mount).
 */
const renderers = new WeakMap<HTMLCanvasElement, Renderer>()

export function rendererFor(canvas: HTMLCanvasElement): Renderer {
  let r = renderers.get(canvas)
  if (!r) {
    r = 'transferControlToOffscreen' in canvas && typeof Worker !== 'undefined' ? workerRenderer(canvas) : mainRenderer(canvas)
    renderers.set(canvas, r)
  }
  return r
}

function workerRenderer(el: HTMLCanvasElement): Renderer {
  const worker = new Worker(new URL('./renderWorker.ts', import.meta.url), { type: 'module' })
  const offscreen = el.transferControlToOffscreen()
  const send = (msg: ToWorker, transfer: Transferable[] = []) => worker.postMessage(msg, transfer)
  send({ type: 'init', canvas: offscreen }, [offscreen])

  let nextId = 1
  const exports = new Map<number, (b: Blob | null) => void>()
  const r: Renderer = {
    onFade: null,
    onLuma: null,
    draw(state, draft, fade) {
      send({ type: 'draw', id: nextId++, state, draft, fade })
    },
    export(state) {
      const id = nextId++
      return new Promise((resolve) => {
        exports.set(id, resolve)
        send({ type: 'export', id, state })
      })
    },
  }
  worker.addEventListener('message', (e: MessageEvent<FromWorker>) => {
    const msg = e.data
    if (msg.type === 'drawn') {
      r.onLuma?.(msg.luma)
      if (msg.fade) r.onFade?.()
    } else {
      exports.get(msg.id)?.(msg.blob)
      exports.delete(msg.id)
    }
  })
  return r
}

/** Fallback for browsers without OffscreenCanvas: at most one render per frame. */
function mainRenderer(canvas: HTMLCanvasElement): Renderer {
  let frame = 0
  let shown: { state: WallpaperState; draft: boolean } | null = null
  const r: Renderer = {
    onFade: null,
    onLuma: null,
    draw(state, draft, fade) {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        renderWallpaper(canvas, state, draft)
        shown = { state, draft }
        r.onLuma?.(topLuma(canvas))
        if (fade) r.onFade?.()
      })
    },
    export(state) {
      cancelAnimationFrame(frame)
      try {
        let source: HTMLCanvasElement = canvas
        if (shown && shown.state === state && !shown.draft) {
          // The screen already shows this image.
        } else {
          source = document.createElement('canvas')
          renderWallpaper(source, state)
        }
        return new Promise((resolve) => source.toBlob(resolve, 'image/png'))
      } catch {
        return Promise.resolve(null)
      }
    },
  }
  return r
}
