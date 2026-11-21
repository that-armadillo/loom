import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { renderWallpaper } from './core/render'
import { randomSeed, todaySeed } from './core/seed'
import { resolveSettings, type SettingKey, type SliderKey } from './core/settings'
import { DEFAULT_SIZE, SIZES, type SizeId } from './core/sizes'
import { fromSearch, toggleLock, toSearch, withRecipe, withSeed, withSetting, withSize, type WallpaperState } from './core/state'
import { DEFAULT_RECIPE, type RecipeId } from './recipes'
import { LockScreenOverlay } from './LockScreenOverlay'
import { SettingsPanel } from './SettingsPanel'

const OVERLAY_KEY = 'loom.lockOverlay'

/** A per-viewer preference, so it lives in this browser, not in the link. */
function readOverlayPref(): boolean {
  try {
    return localStorage.getItem(OVERLAY_KEY) === '1'
  } catch {
    return false
  }
}

function initialState(): WallpaperState {
  return (
    fromSearch(window.location.search) ?? {
      recipe: DEFAULT_RECIPE,
      seed: randomSeed(),
      size: DEFAULT_SIZE,
      locked: {},
    }
  )
}

/** How long a slider must be still before the full-quality render. */
const SETTLE_MS = 150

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
  const [lockOverlay, setLockOverlay] = useState(readOverlayPref)

  useEffect(() => {
    try {
      localStorage.setItem(OVERLAY_KEY, lockOverlay ? '1' : '0')
    } catch {
      // Storage blocked: the toggle still works for this visit.
    }
  }, [lockOverlay])

  const settings = useMemo(() => resolveSettings(state.seed, state.locked), [state.seed, state.locked])

  // Draw at most once per frame, always with the latest state. While a
  // slider is moving, draw a fast draft; the full render follows once it
  // has been still for a moment.
  const drafting = useRef(false)
  const draftPending = useRef(false)

  useEffect(() => {
    const draft = drafting.current
    drafting.current = false
    const frame = requestAnimationFrame(() => {
      if (!canvasRef.current) return
      renderWallpaper(canvasRef.current, state, draft)
      draftPending.current = draft
      // A quick settle on each new wallpaper; slider drags stay instant.
      if (!draft && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        canvasRef.current.animate(
          [{ opacity: 0.4, transform: 'scale(0.992)' }, { opacity: 1, transform: 'none' }],
          { duration: 450, easing: 'ease' },
        )
      }
    })
    if (!draft) return () => cancelAnimationFrame(frame)
    const settle = setTimeout(() => {
      if (canvasRef.current) renderWallpaper(canvasRef.current, state)
      draftPending.current = false
    }, SETTLE_MS)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(settle)
    }
  }, [state])

  // History: each change pushes an entry (browser Back = undo), except
  // repeated changes to the same control within a moment, which replace it.
  // One slider drag is one Back step, not hundreds. The first load replaces,
  // so a bare visit gets a shareable URL without an extra entry.
  const historyMode = useRef<'push' | 'replace'>('replace')
  const lastGesture = useRef<{ key: string; at: number } | null>(null)

  const update = useCallback((change: (s: WallpaperState) => WallpaperState, gestureKey?: string) => {
    const now = performance.now()
    const last = lastGesture.current
    const sameGesture = gestureKey !== undefined && last?.key === gestureKey && now - last.at < 1000
    historyMode.current = sameGesture ? 'replace' : 'push'
    lastGesture.current = gestureKey ? { key: gestureKey, at: now } : null
    drafting.current = gestureKey?.startsWith('slider:') === true
    setState(change)
    setCopyStatus('idle')
  }, [])

  useEffect(() => {
    const search = toSearch(state)
    if (search === window.location.search) return
    const url = `${window.location.pathname}${search}`
    if (historyMode.current === 'replace') window.history.replaceState(null, '', url)
    else window.history.pushState(null, '', url)
  }, [state])

  useEffect(() => {
    const onPop = () => {
      const next = fromSearch(window.location.search)
      if (next) setState(next)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const shuffle = useCallback(() => update((s) => withSeed(s, randomSeed())), [update])
  const setSize = useCallback((id: SizeId) => update((s) => withSize(s, id)), [update])
  const today = useCallback(() => update((s) => withSeed(s, todaySeed())), [update])
  const setRecipe = useCallback((id: RecipeId) => update((s) => withRecipe(s, id)), [update])
  const setPalette = useCallback((id: string) => update((s) => withSetting(s, 'palette', id)), [update])
  const setSlider = useCallback(
    (key: SliderKey, value: number) => update((s) => withSetting(s, key, value), `slider:${key}`),
    [update],
  )
  const flipLock = useCallback((key: SettingKey) => update((s) => toggleLock(s, key)), [update])

  // Space shuffles, unless focus is on a control (Space already clicks those).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.target instanceof Element && e.target.closest('button, input, textarea, select, a')) return
      e.preventDefault()
      shuffle()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shuffle])

  const download = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    if (draftPending.current) {
      renderWallpaper(canvas, state)
      draftPending.current = false
    }
    canvas.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `loom-${state.seed}.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }, 'image/png')
  }, [state])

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
    <div className="app">
      <header className="brand">Loom</header>

      <main className="stage">
        <div className="frame">
          <canvas
            ref={canvasRef}
            width={SIZES[state.size].width}
            height={SIZES[state.size].height}
            className="wallpaper"
            aria-label={`Wallpaper for seed ${state.seed}`} role="img" />
          {lockOverlay && state.size === 'phone' && <LockScreenOverlay />}
        </div>
      </main>

      <footer className="controls">
        <p className="seed" title="Seed">
          {state.seed}
        </p>
        <div className="buttons">
          <button type="button" className="btn primary" onClick={shuffle}>
            Shuffle <kbd>Space</kbd>
          </button>
          <button type="button" className="btn" onClick={today} title="Seed from today's date">
            Today
          </button>
          <button type="button" className="btn" onClick={download}>
            Download
          </button>
          <button type="button" className="btn" onClick={copyLink} aria-live="polite">
            {copyStatus === 'copied' ? 'Copied' : copyStatus === 'failed' ? 'Copy failed' : 'Copy link'}
          </button>
        </div>
      </footer>

      <SettingsPanel
        recipe={state.recipe}
        size={state.size}
        onSize={setSize}
        lockOverlay={lockOverlay}
        onLockOverlay={setLockOverlay}
        onRecipe={setRecipe}
        settings={settings}
        locked={state.locked}
        onPalette={setPalette}
        onSlider={setSlider}
        onToggleLock={flipLock}
      />
    </div>
  )
}
