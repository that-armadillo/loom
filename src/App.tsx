import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { ambientColor, renderWallpaper } from './core/render'
import { randomSeed } from './core/seed'
import { DEFAULT_SIZE } from './core/sizes'
import { fromSearch, toSearch, type WallpaperState } from './core/state'
import { DEFAULT_RECIPE } from './recipes'

function initialState(): WallpaperState {
  return (
    fromSearch(window.location.search) ?? {
      recipe: DEFAULT_RECIPE,
      seed: randomSeed(),
      size: DEFAULT_SIZE,
    }
  )
}

type CopyStatus = 'idle' | 'copied' | 'failed'

/** Fallback for browsers or contexts where the async Clipboard API is blocked. */
function legacyCopy(text: string): boolean {
  const ta = document.createElement('textarea')
  ta.value = text
  ta.setAttribute('readonly', '')
  ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none'
  document.body.append(ta)
  ta.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  ta.remove()
  return ok
}

export default function App() {
  const [state, setState] = useState<WallpaperState>(initialState)
  const [copyStatus, setCopyStatus] = useState<CopyStatus>('idle')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Draw whenever the state changes.
  useEffect(() => {
    if (canvasRef.current) renderWallpaper(canvasRef.current, state)
  }, [state])

  // Keep the URL in sync. The first load replaces (so a bare visit gets a
  // shareable URL); later changes push, so browser Back = previous wallpaper.
  const isFirstSync = useRef(true)
  useEffect(() => {
    const search = toSearch(state)
    if (search === window.location.search) return
    const url = `${window.location.pathname}${search}`
    if (isFirstSync.current) window.history.replaceState(null, '', url)
    else window.history.pushState(null, '', url)
  }, [state])
  useEffect(() => {
    isFirstSync.current = false
  }, [])

  useEffect(() => {
    const onPop = () => {
      const next = fromSearch(window.location.search)
      if (next) setState(next)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const shuffle = useCallback(() => {
    setState((s) => ({ ...s, seed: randomSeed() }))
    setCopyStatus('idle')
  }, [])

  // Space shuffles, unless focus is on a control (Space already clicks those).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (target?.closest('button, input, textarea, select, a')) return
      e.preventDefault()
      shuffle()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shuffle])

  const download = useCallback(() => {
    canvasRef.current?.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `loom-${state.seed}.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }, 'image/png')
  }, [state.seed])

  const copyLink = useCallback(async () => {
    const url = window.location.href
    try {
      await navigator.clipboard.writeText(url)
      setCopyStatus('copied')
    } catch {
      setCopyStatus(legacyCopy(url) ? 'copied' : 'failed')
    }
  }, [])

  useEffect(() => {
    if (copyStatus === 'idle') return
    const t = setTimeout(() => setCopyStatus('idle'), 1800)
    return () => clearTimeout(t)
  }, [copyStatus])

  return (
    <div className="app" style={{ '--ambient': ambientColor(state) } as CSSProperties}>
      <header className="brand">Loom</header>

      <main className="stage">
        <canvas ref={canvasRef} className="wallpaper" aria-label={`Wallpaper for seed ${state.seed}`} role="img" />
      </main>

      <footer className="controls">
        <p className="seed" title="Seed">
          {state.seed}
        </p>
        <div className="buttons">
          <button type="button" className="btn primary" onClick={shuffle}>
            Shuffle <kbd>Space</kbd>
          </button>
          <button type="button" className="btn" onClick={download}>
            Download
          </button>
          <button type="button" className="btn" onClick={copyLink} aria-live="polite">
            {copyStatus === 'copied' ? 'Copied' : copyStatus === 'failed' ? 'Copy failed' : 'Copy link'}
          </button>
        </div>
      </footer>
    </div>
  )
}
