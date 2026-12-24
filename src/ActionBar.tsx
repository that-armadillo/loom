import { HeartIcon, SaveIcon } from './icons'

interface Props {
  /** The wallpaper's palette: one strand each. */
  colors: readonly string[]
  onShuffle: () => void
  favourite: boolean
  onFavourite: () => void
  saveLabel: string
  saving: boolean
  onSave: () => void
}

const WEFT_WIDTH = 900
const WEFT_MID = 10

/** One strand of the twisted thread: a sine wave, shifted along by `phase` (0-1). */
function strand(phase: number): string {
  let d = ''
  for (let x = 0; x <= WEFT_WIDTH; x += 4) {
    d += `${x === 0 ? 'M' : 'L'}${x} ${(WEFT_MID + 4 * Math.sin((x / 46 + phase) * Math.PI * 2)).toFixed(1)}`
  }
  return d
}

/**
 * The phone's main actions. Shuffle is a loom's shuttle, and the thread it
 * pulls through the bar is spun from the current wallpaper's colours.
 */
export function ActionBar({ colors, onShuffle, favourite, onFavourite, saveLabel, saving, onSave }: Props) {
  return (
    <footer className="action-bar">
      <svg className="weft" width={WEFT_WIDTH} height={WEFT_MID * 2} aria-hidden="true">
        {colors.map((c, i) => (
          <path key={c} d={strand(i / colors.length)} style={{ stroke: `color-mix(in oklab, ${c} 82%, white)` }} />
        ))}
      </svg>
      <button type="button" className="bead" aria-pressed={favourite} onClick={onFavourite}>
        <HeartIcon filled={favourite} />
        Favourite
      </button>
      <button type="button" className="shuttle" onClick={onShuffle}>
        <span className="shuttle-body">
          <svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 30C16 12 38 1 70 1h60c32 0 54 11 70 29-16 18-38 29-70 29H70C38 59 16 48 0 30Z" />
          </svg>
          Shuffle
        </span>
      </button>
      <button type="button" className="bead" onClick={onSave} disabled={saving} aria-live="polite">
        <SaveIcon />
        {saveLabel}
      </button>
    </footer>
  )
}
