import { memo, useEffect, useRef } from 'react'
import { renderThumbnail } from './core/render'
import { fromSearch } from './core/state'

/** Thumbnails render on the main thread, so they go one per frame: a grid never freezes the page. */
const queue: Array<() => void> = []
let scheduled = false

function schedule() {
  if (scheduled || queue.length === 0) return
  scheduled = true
  requestAnimationFrame(() => {
    scheduled = false
    queue.shift()?.()
    schedule()
  })
}

function enqueue(job: () => void): () => void {
  queue.push(job)
  schedule()
  return () => {
    const i = queue.indexOf(job)
    if (i >= 0) queue.splice(i, 1)
  }
}

/**
 * Draws one wallpaper small. `link` is its query string (`toSearch`), so an
 * unchanged wallpaper is never drawn twice. While `paused`, changes wait.
 */
export const Thumbnail = memo(function Thumbnail({ link, longSide, paused = false }: { link: string; longSide: number; paused?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const drawn = useRef('')
  useEffect(() => {
    if (paused || drawn.current === link) return
    return enqueue(() => {
      const canvas = ref.current
      const state = fromSearch(link)
      if (!canvas || !state) return
      renderThumbnail(canvas, state, longSide)
      drawn.current = link
    })
  }, [link, longSide, paused])
  return <canvas ref={ref} aria-hidden="true" />
})
