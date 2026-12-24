import { useRef, type ReactNode } from 'react'
import { MoreIcon } from './icons'

interface Props {
  /** The editable seed field. */
  seedField: ReactNode
  onToday: () => void
  copyLabel: string
  onCopy: () => void
  lockedNames: string[]
  onUnlockAll: () => void
}

/** Everything a phone needs less often than Shuffle and Save. */
export function MoreMenu({ seedField, onToday, copyLabel, onCopy, lockedNames, onUnlockAll }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  return (
    <>
      <button type="button" className="icon-btn" aria-label="More" title="More" popoverTarget="more-menu">
        <MoreIcon />
      </button>
      <div id="more-menu" className="more-menu" popover="auto" ref={ref}>
        <div className="more-seed">
          <span className="more-title">Seed</span>
          {seedField}
          <p>Type any phrase. The same seed always weaves the same wallpaper.</p>
        </div>
        <button
          type="button"
          className="more-item"
          onClick={() => {
            onToday()
            ref.current?.hidePopover()
          }}
        >
          Today’s wallpaper
        </button>
        <button type="button" className="more-item" onClick={onCopy} aria-live="polite">
          {copyLabel}
        </button>
        {lockedNames.length > 0 && (
          <button type="button" className="more-item" onClick={onUnlockAll}>
            Unlock all
            <small>Shuffle now keeps {lockedNames.join(', ').toLowerCase()}</small>
          </button>
        )}
      </div>
    </>
  )
}
