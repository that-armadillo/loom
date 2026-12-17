/// <reference lib="webworker" />
// Renders wallpapers off the main thread, so sliders and scrolling stay
// smooth however long a render takes. Only the latest request is drawn:
// requests that arrive while a render runs replace each other.
import { renderWallpaper, topLuma } from './core/render'
import type { ToWorker, FromWorker } from './renderer'
import { stateDims, type WallpaperState } from './core/state'

const scope = self as unknown as DedicatedWorkerGlobalScope
let canvas: OffscreenCanvas | null = null
let pending: Extract<ToWorker, { type: 'draw' }> | null = null
let scheduled = false
/** What the canvas shows now, so an export can skip a re-render. */
let shown: { key: string; draft: boolean } | null = null

const keyOf = (s: WallpaperState) => JSON.stringify(s)
const post = (msg: FromWorker) => scope.postMessage(msg)

function draw(state: WallpaperState, draft: boolean) {
  if (!canvas) return
  renderWallpaper(canvas, state, draft)
  shown = { key: keyOf(state), draft }
}

function schedule() {
  if (scheduled) return
  scheduled = true
  // A macrotask, so messages queued during the last render land first.
  setTimeout(() => {
    scheduled = false
    const job = pending
    pending = null
    if (!job) return
    draw(job.state, job.draft)
    post({ type: 'drawn', id: job.id, fade: job.fade, luma: canvas ? topLuma(canvas) : 0 })
  }, 0)
}

scope.addEventListener('message', async (e: MessageEvent<ToWorker>) => {
  const msg = e.data
  if (msg.type === 'init') {
    canvas = msg.canvas
  } else if (msg.type === 'draw') {
    pending = msg
    schedule()
  } else if (msg.type === 'export') {
    // A newer draw would be overwritten by the export anyway.
    pending = null
    if (!canvas) return post({ type: 'exported', id: msg.id, blob: null })
    try {
      if (shown && shown.key === keyOf(msg.state) && !shown.draft) {
        post({ type: 'exported', id: msg.id, blob: await canvas.convertToBlob({ type: 'image/png' }) })
      } else {
        // Anything the screen isn't showing (a pair, a bigger size) is drawn
        // on a scratch canvas, so the preview never flashes another image.
        const { width, height } = stateDims(msg.state)
        const scratch = new OffscreenCanvas(width, height)
        renderWallpaper(scratch, msg.state)
        post({ type: 'exported', id: msg.id, blob: await scratch.convertToBlob({ type: 'image/png' }) })
      }
    } catch {
      // Out of memory on a huge export, say: report it instead of hanging the caller.
      post({ type: 'exported', id: msg.id, blob: null })
    }
  }
})
