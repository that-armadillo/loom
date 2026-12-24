import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActionBar } from './ActionBar'
import { cleanSeed, isDateSeed, randomSeed, shiftDaySeed, todaySeed } from './core/seed'
import { paletteById, resolveSettings, SLIDERS, type SettingKey, type SliderKey } from './core/settings'
import { DEFAULT_SIZE, type SizeId } from './core/sizes'
import {
  clearLocks,
  fromSearch,
  stateDims,
  toggleLock,
  toSearch,
  withCustomSize,
  withRecipe,
  withSeed,
  withSetting,
  withSize,
  withTone,
  withWorld,
  type WallpaperState,
} from './core/state'
import type { Tone } from './core/tone'
import { worldById } from './core/worlds'
import { useFavourites } from './favourites'
import { GridIcon, HeartIcon, IconButton, RedoIcon, UndoIcon, Wordmark } from './icons'
import { Library, type LibraryView } from './Library'
import { MoreMenu } from './MoreMenu'
import { DEFAULT_RECIPE, type RecipeId } from './recipes'
import { LockScreenOverlay } from './LockScreenOverlay'
import { rendererFor } from './renderer'
import { SettingsPanel } from './SettingsPanel'
import { usePhone } from './usePhone'

const OVERLAY_KEY = 'loom.lockOverlay'
const LOCK_HINT_KEY = 'loom.lockHintSeen'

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

/**
 * A slider drag shows fast drafts; the full-quality render follows on
 * release, or after the slider has been still this long while held.
 */
const SETTLE_MS = 600

/** Replacing the URL on every slider step is slow (Safari also rate-limits it). */
const URL_DEBOUNCE_MS = 250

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

type SaveStatus = 'idle' | 'working' | 'done' | 'failed'

/** Share sheets only make sense on touch devices, where "Save Image" puts it in Photos. */
function canShareFiles(): boolean {
  try {
    if (!window.matchMedia('(pointer: coarse)').matches || typeof navigator.canShare !== 'function') return false
    return navigator.canShare({ files: [new File([''], 'loom.png', { type: 'image/png' })] })
  } catch {
    return false
  }
}

const fileName = (s: WallpaperState) => `loom-${s.seed}${s.tone && s.tone !== 'auto' ? `-${s.tone}` : ''}.png`
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

function downloadFile(file: File) {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** The seed is a text field: type or paste any phrase, or step a date seed a day at a time. */
function SeedField({ seed, onCommit, onStepDay }: { seed: string; onCommit: (seed: string) => void; onStepDay: (days: number) => void }) {
  const [draft, setDraft] = useState(seed)
  const commit = () => {
    const clean = cleanSeed(draft)
    if (clean && clean !== seed) onCommit(clean)
    else setDraft(seed)
  }
  return (
    <div className="seed-row">
      {isDateSeed(seed) && (
        <button type="button" className="step" aria-label="Previous day" title="Previous day" onClick={() => onStepDay(-1)}>
          ‹
        </button>
      )}
      <input
        className="seed"
        aria-label="Seed"
        title="Seed: type any phrase"
        value={draft}
        maxLength={64}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        style={{ width: `calc(${Math.min(30, Math.max(8, draft.length + 1))}ch + 14px)` }}
        onChange={(e) => setDraft(e.currentTarget.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') {
            setDraft(seed)
            e.currentTarget.blur()
          }
        }}
      />
      {isDateSeed(seed) && (
        <button type="button" className="step" aria-label="Next day" title="Next day" onClick={() => onStepDay(1)}>
          ›
        </button>
      )}
    </div>
  )
}

export default function App() {
  const [state, setState] = useState<WallpaperState>(initialState)
  const [copyStatus, setCopyStatus] = useState<CopyStatus>('idle')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [lockOverlay, setLockOverlay] = useState(readOverlayPref)
  // Only the first size goes on the element: once the canvas belongs to the
  // render worker, the worker sizes it.
  const [initialSize] = useState(() => stateDims(state))
  const [lightTop, setLightTop] = useState(false)
  const [library, setLibrary] = useState<LibraryView | null>(null)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null)
  const favourites = useFavourites()
  const phone = usePhone()
  const shareFiles = useMemo(() => canShareFiles(), [])
  const saving = useRef(false)

  const showToast = useCallback((text: string) => setToast({ id: Date.now(), text }), [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    try {
      localStorage.setItem(OVERLAY_KEY, lockOverlay ? '1' : '0')
    } catch {
      // Storage blocked: the toggle still works for this visit.
    }
  }, [lockOverlay])

  const settings = useMemo(
    () => resolveSettings(state.seed, state.locked, worldById(state.world)),
    [state.seed, state.locked, state.world],
  )

  // While a slider is moving, draw fast drafts; the full render follows
  // once it is released or has been still for a moment. Rendering runs in a
  // worker where supported, so the main thread stays free for the slider.
  const drafting = useRef(false)
  const settleNow = useRef<(() => void) | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const renderer = rendererFor(canvas)
    // A quick settle on each new wallpaper; slider drags stay instant.
    renderer.onFade = () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      canvas.animate([{ opacity: 0.4, transform: 'scale(0.992)' }, { opacity: 1, transform: 'none' }], {
        duration: 450,
        easing: 'ease',
      })
    }
    renderer.onLuma = (luma) => setLightTop(luma > 0.6)
    const draft = drafting.current
    drafting.current = false
    renderer.draw(state, draft, !draft)
    if (!draft) return
    let settled = false
    const settle = () => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      renderer.draw(state, false, false)
    }
    const timer = setTimeout(settle, SETTLE_MS)
    settleNow.current = settle
    return () => {
      clearTimeout(timer)
      if (settleNow.current === settle) settleNow.current = null
    }
  }, [state])

  const sliderEnd = useCallback(() => settleNow.current?.(), [])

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

  // Undo and redo are the browser's own Back and Forward, so they always agree
  // with the history. Each entry carries its position (`i`), which is how the
  // buttons know whether there is anything to go back or forward to.
  const nav = useRef({ idx: 0, max: 0 })
  const [navView, setNavView] = useState({ canUndo: false, canRedo: false })
  const syncNav = useCallback(() => {
    const { idx, max } = nav.current
    setNavView({ canUndo: idx > 0, canRedo: idx < max })
  }, [])
  useEffect(() => {
    const i = (window.history.state as { i?: number } | null)?.i
    if (typeof i === 'number') nav.current = { idx: i, max: i }
    syncNav()
  }, [syncNav])

  const pendingUrl = useRef<{ url: string; timer: ReturnType<typeof setTimeout> } | null>(null)
  const flushUrl = useCallback(() => {
    const p = pendingUrl.current
    if (!p) return
    clearTimeout(p.timer)
    pendingUrl.current = null
    window.history.replaceState({ i: nav.current.idx }, '', p.url)
  }, [])

  useEffect(() => {
    const url = `${window.location.pathname}${toSearch(state)}`
    if (historyMode.current === 'replace') {
      if (pendingUrl.current) clearTimeout(pendingUrl.current.timer)
      pendingUrl.current = { url, timer: setTimeout(flushUrl, URL_DEBOUNCE_MS) }
      return
    }
    // Land any pending replace first, so Back returns to the last slider value.
    flushUrl()
    if (url !== `${window.location.pathname}${window.location.search}`) {
      nav.current = { idx: nav.current.idx + 1, max: nav.current.idx + 1 }
      window.history.pushState({ i: nav.current.idx }, '', url)
      syncNav()
    }
  }, [state, flushUrl, syncNav])

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      if (pendingUrl.current) clearTimeout(pendingUrl.current.timer)
      pendingUrl.current = null
      historyMode.current = 'replace'
      const i = (e.state as { i?: number } | null)?.i
      if (typeof i === 'number') nav.current = { ...nav.current, idx: i, max: Math.max(nav.current.max, i) }
      syncNav()
      const next = fromSearch(window.location.search)
      if (next) setState(next)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [syncNav])

  const undo = useCallback(() => {
    if (nav.current.idx === 0) return
    flushUrl()
    window.history.back()
  }, [flushUrl])
  const redo = useCallback(() => {
    if (nav.current.idx >= nav.current.max) return
    flushUrl()
    window.history.forward()
  }, [flushUrl])

  const shuffle = useCallback(() => update((s) => withSeed(s, randomSeed())), [update])
  const setSize = useCallback((id: SizeId) => update((s) => withSize(s, id)), [update])
  const today = useCallback(() => update((s) => withSeed(s, todaySeed())), [update])
  const setWorld = useCallback((id: string | undefined) => update((s) => withWorld(s, id)), [update])
  const setRecipe = useCallback((id: RecipeId) => update((s) => withRecipe(s, id)), [update])
  const setTone = useCallback((tone: Tone) => update((s) => withTone(s, tone)), [update])
  const setCustomSize = useCallback((w: number, h: number) => update((s) => withCustomSize(s, w, h)), [update])
  const stepDay = useCallback(
    (days: number) => update((s) => {
      const next = shiftDaySeed(s.seed, days)
      return next ? withSeed(s, next) : s
    }),
    [update],
  )
  const commitSeed = useCallback((seed: string) => update((s) => withSeed(s, seed)), [update])
  const unlockAll = useCallback(() => update(clearLocks), [update])

  // Moving a slider or picking a palette quietly locks it. Say so the first time.
  const explainLock = useCallback(
    (label: string) => {
      try {
        if (localStorage.getItem(LOCK_HINT_KEY)) return
        localStorage.setItem(LOCK_HINT_KEY, '1')
      } catch {
        // Storage blocked: the hint may repeat, which is harmless.
      }
      showToast(`${label} is now locked: Shuffle keeps it. Tap the lock to hand it back to the seed.`)
    },
    [showToast],
  )
  // Read through a ref, so these callbacks stay stable and the panel doesn't re-render for nothing.
  const lockedRef = useRef(state.locked)
  useEffect(() => {
    lockedRef.current = state.locked
  }, [state.locked])
  const setPalette = useCallback(
    (id: string) => {
      if (lockedRef.current.palette === undefined) explainLock('Palette')
      update((s) => withSetting(s, 'palette', id))
    },
    [update, explainLock],
  )
  const setSlider = useCallback(
    (key: SliderKey, value: number) => {
      if (lockedRef.current[key] === undefined) explainLock(SLIDERS.find((x) => x.key === key)?.label ?? key)
      update((s) => withSetting(s, key, value), `slider:${key}`)
    },
    [update, explainLock],
  )
  const flipLock = useCallback((key: SettingKey) => update((s) => toggleLock(s, key)), [update])

  // Space shuffles, unless focus is on a control (Space already clicks those).
  // Cmd/Ctrl+Z undoes and Shift+Cmd/Ctrl+Z (or Ctrl+Y) redoes, except while typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (library) return
      const onControl = e.target instanceof Element && e.target.closest('button, input, textarea, select, a')
      if (e.code === 'Space' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (onControl) return
        e.preventDefault()
        shuffle()
        return
      }
      const typing = e.target instanceof Element && e.target.closest('input[type="text"], input:not([type]), textarea')
      if (typing || e.altKey || !(e.metaKey || e.ctrlKey)) return
      const key = e.key.toLowerCase()
      if (key === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
      } else if (key === 'y') {
        e.preventDefault()
        redo()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shuffle, undo, redo, library])

  /**
   * Exports each state at full quality, then hands the files to the share
   * sheet (touch devices, so "Save Image" reaches Photos) or downloads them.
   */
  const save = useCallback(
    async (states: WallpaperState[]) => {
      const canvas = canvasRef.current
      if (!canvas || saving.current) return
      saving.current = true
      setSaveStatus('working')
      try {
        const renderer = rendererFor(canvas)
        const files: File[] = []
        for (const s of states) {
          const blob = await renderer.export(s)
          if (!blob) {
            setSaveStatus('failed')
            showToast('Could not export. This size may be too large for this device: try a smaller one.')
            return
          }
          files.push(new File([blob], fileName(s), { type: 'image/png' }))
        }
        if (shareFiles && navigator.canShare?.({ files })) {
          try {
            await navigator.share({ files })
            setSaveStatus('done')
            return
          } catch (e) {
            if (e instanceof DOMException && e.name === 'AbortError') {
              setSaveStatus('idle')
              return
            }
            // The browser refused the share (it wants a fresh tap): download instead.
          }
        }
        for (const [i, file] of files.entries()) {
          if (i > 0) await wait(400)
          downloadFile(file)
        }
        setSaveStatus('done')
      } finally {
        saving.current = false
      }
    },
    [shareFiles, showToast],
  )
  const download = useCallback(() => save([state]), [save, state])
  const savePair = useCallback(() => save([withTone(state, 'light'), withTone(state, 'dark')]), [save, state])

  useEffect(() => {
    if (saveStatus === 'idle' || saveStatus === 'working') return
    const t = setTimeout(() => setSaveStatus('idle'), 2200)
    return () => clearTimeout(t)
  }, [saveStatus])

  const isFavourite = favourites.has(state)
  const toggleFavourite = useCallback(() => {
    const now = favourites.toggle(state)
    showToast(now ? 'Added to favourites.' : 'Removed from favourites.')
  }, [favourites, state, showToast])

  const pickFromLibrary = useCallback(
    (picked: WallpaperState) => {
      update(() => picked)
      setLibrary(null)
    },
    [update],
  )

  const copyLink = useCallback(async () => {
    flushUrl()
    const url = window.location.href
    try {
      await navigator.clipboard.writeText(url)
      setCopyStatus('copied')
    } catch {
      setCopyStatus(legacyCopy(url) ? 'copied' : 'failed')
    }
  }, [flushUrl])

  useEffect(() => {
    if (copyStatus === 'idle') return
    const t = setTimeout(() => setCopyStatus('idle'), 1800)
    return () => clearTimeout(t)
  }, [copyStatus])

  const lockedNames = (['palette', ...SLIDERS.map((x) => x.key)] as SettingKey[])
    .filter((k) => state.locked[k] !== undefined)
    .map((k) => (k === 'palette' ? 'Palette' : (SLIDERS.find((x) => x.key === k)?.label ?? k)))

  const saveLabel =
    saveStatus === 'working' ? 'Saving…' : saveStatus === 'done' ? 'Saved' : saveStatus === 'failed' ? 'Failed' : shareFiles ? 'Save' : 'Download'
  const copyLabel = copyStatus === 'copied' ? 'Copied' : copyStatus === 'failed' ? 'Copy failed' : 'Copy link'
  const seedField = <SeedField key={state.seed} seed={state.seed} onCommit={commitSeed} onStepDay={stepDay} />

  return (
    <div className="app">
      <header className="brand">
        <Wordmark />
        <div className="topbar">
          <IconButton label="Undo (Cmd/Ctrl+Z)" onClick={undo} disabled={!navView.canUndo}>
            <UndoIcon />
          </IconButton>
          <IconButton label="Redo (Shift+Cmd/Ctrl+Z)" onClick={redo} disabled={!navView.canRedo}>
            <RedoIcon />
          </IconButton>
          {!phone && (
            <IconButton label={isFavourite ? 'Remove from favourites' : 'Add to favourites'} pressed={isFavourite} onClick={toggleFavourite}>
              <HeartIcon filled={isFavourite} />
            </IconButton>
          )}
          <IconButton label="Explore and favourites" onClick={() => setLibrary('explore')}>
            <GridIcon />
          </IconButton>
          {phone && (
            <MoreMenu
              seedField={seedField}
              onToday={today}
              copyLabel={copyLabel}
              onCopy={copyLink}
              lockedNames={lockedNames}
              onUnlockAll={unlockAll}
            />
          )}
        </div>
      </header>

      <main className="stage">
        <div className="frame">
          <canvas
            ref={canvasRef}
            width={initialSize.width}
            height={initialSize.height}
            className="wallpaper"
            aria-label={`Wallpaper for seed ${state.seed}`} role="img" />
          {lockOverlay && state.size === 'phone' && <LockScreenOverlay light={lightTop} />}
        </div>
      </main>

      {!phone && (
        <footer className="controls">
          {seedField}
          <div className="buttons">
            <button type="button" className="btn primary" onClick={shuffle}>
              Shuffle <kbd>Space</kbd>
            </button>
            <button type="button" className="btn" onClick={today} title="Seed from today's date">
              Today
            </button>
            <button type="button" className="btn save" onClick={download} disabled={saveStatus === 'working'} aria-live="polite">
              {saveLabel}
            </button>
            <button type="button" className="btn" onClick={copyLink} aria-live="polite">
              {copyLabel}
            </button>
          </div>
        </footer>
      )}

      <SettingsPanel
        phone={phone}
        state={state}
        onWorld={setWorld}
        onSize={setSize}
        onCustomSize={setCustomSize}
        onTone={setTone}
        onSavePair={savePair}
        saving={saveStatus === 'working'}
        lockOverlay={lockOverlay}
        onLockOverlay={setLockOverlay}
        onRecipe={setRecipe}
        settings={settings}
        lockedNames={lockedNames}
        onUnlockAll={unlockAll}
        onPalette={setPalette}
        onSlider={setSlider}
        onSliderEnd={sliderEnd}
        onToggleLock={flipLock}
      />

      {phone && (
        <ActionBar
          seed={state.seed}
          colors={paletteById(settings.palette).colors}
          onShuffle={shuffle}
          favourite={isFavourite}
          onFavourite={toggleFavourite}
          saveLabel={saveLabel}
          saving={saveStatus === 'working'}
          onSave={download}
        />
      )}

      {library && (
        <Library
          view={library}
          onView={setLibrary}
          current={state}
          saved={favourites.items}
          onPick={pickFromLibrary}
          onRemove={favourites.remove}
          onClose={() => setLibrary(null)}
        />
      )}

      <div className="toast-region" role="status" aria-live="polite">
        {toast && (
          <p className="toast" key={toast.id}>
            {toast.text}
          </p>
        )}
      </div>
    </div>
  )
}
