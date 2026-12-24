import { memo, useEffect, useRef, useState } from 'react'
import { renderThumbnail } from './core/render'
import { randomSeed } from './core/seed'
import { withSeed, type WallpaperState } from './core/state'

export type LibraryView = 'explore' | 'saved'

interface Props {
  view: LibraryView
  onView: (view: LibraryView) => void
  /** The wallpaper on screen: Explore varies its seed and keeps everything else. */
  current: WallpaperState
  saved: ReadonlyArray<{ key: string; state: WallpaperState }>
  onPick: (state: WallpaperState) => void
  onRemove: (key: string) => void
  onClose: () => void
}

const THUMB_LONG_SIDE = 260
const EXPLORE_COUNT = 9

/** Draws one wallpaper small. Renders are queued one per frame so a grid never freezes the page. */
const Thumb = memo(function Thumb({ state, label, onPick, onRemove }: {
  state: WallpaperState
  label: string
  onPick: () => void
  onRemove?: () => void
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const frame = requestAnimationFrame(() => renderThumbnail(canvas, state, THUMB_LONG_SIDE))
    return () => cancelAnimationFrame(frame)
  }, [state])

  return (
    <li className="thumb">
      <button type="button" className="thumb-open" onClick={onPick} aria-label={`Open ${label}`}>
        <canvas ref={ref} />
      </button>
      <span className="thumb-label">{label}</span>
      {onRemove && (
        <button type="button" className="thumb-remove" onClick={onRemove} aria-label={`Remove ${label} from saved`}>
          ×
        </button>
      )}
    </li>
  )
})

/**
 * Full-screen sheet with two views: Explore (a 3×3 contact sheet of new
 * seeds in the current world, style, size and locks) and Saved (favourites).
 */
export function Library({ view, onView, current, saved, onPick, onRemove, onClose }: Props) {
  const [batch, setBatch] = useState(0)
  const dialogRef = useRef<HTMLDivElement>(null)

  // A new set of seeds per visit and per "More": each batch stays put while open.
  const [explored, setExplored] = useState<WallpaperState[]>([])
  useEffect(() => {
    setExplored(Array.from({ length: EXPLORE_COUNT }, () => withSeed(current, randomSeed())))
    // `current` is read once per batch on purpose: the grid must not reshuffle as the page behind changes.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [batch])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    dialogRef.current?.focus()
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="library-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="library" role="dialog" aria-modal="true" aria-label="Explore and saved wallpapers" ref={dialogRef} tabIndex={-1}>
        <header className="library-head">
          <div className="segments library-tabs" role="group" aria-label="View">
            <button type="button" className="segment" aria-pressed={view === 'explore'} onClick={() => onView('explore')}>
              Explore
            </button>
            <button type="button" className="segment" aria-pressed={view === 'saved'} onClick={() => onView('saved')}>
              Saved{saved.length > 0 ? ` (${saved.length})` : ''}
            </button>
          </div>
          {view === 'explore' && (
            <button type="button" className="btn" onClick={() => setBatch((b) => b + 1)}>
              More
            </button>
          )}
          <button type="button" className="btn library-close" onClick={onClose} aria-label="Close">
            Close
          </button>
        </header>

        {view === 'explore' ? (
          <>
            <p className="library-note">New seeds, same world, style, size and locked settings. Tap one to open it.</p>
            <ul className="thumbs">
              {explored.map((s) => (
                <Thumb key={`${batch}:${s.seed}`} state={s} label={s.seed} onPick={() => onPick(s)} />
              ))}
            </ul>
          </>
        ) : saved.length === 0 ? (
          <p className="library-empty">Nothing saved yet. Tap the heart under a wallpaper you like to keep it here.</p>
        ) : (
          <ul className="thumbs">
            {saved.map(({ key, state }) => (
              <Thumb key={key} state={state} label={state.seed} onPick={() => onPick(state)} onRemove={() => onRemove(key)} />
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
