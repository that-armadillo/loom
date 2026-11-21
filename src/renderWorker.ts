/// <reference lib="webworker" />
// Renders wallpapers off the main thread, so sliders and scrolling stay
// smooth however long a render takes. Only the latest request is drawn:
// requests that arrive while a render runs replace each other.
import { renderWallpaper } from './core/render'
import type { ToWorker, FromWorker } from './renderer'
import type { WallpaperState } from './core/state'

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
    post({ type: 'drawn', id: job.id, fade: job.fade })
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
    if (shown?.key !== keyOf(msg.state) || shown.draft) draw(msg.state, false)
    const blob = await canvas.convertToBlob({ type: 'image/png' })
    post({ type: 'exported', id: msg.id, blob })
  }
})
