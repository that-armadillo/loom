import { useEffect, useState } from 'react'
import { SIZES } from './core/sizes'

/** The current time, refreshed on each new minute. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const tick = () => {
      const d = new Date()
      setNow(d)
      timer = setTimeout(tick, 60_000 - (d.getSeconds() * 1000 + d.getMilliseconds()) + 50)
    }
    tick()
    return () => clearTimeout(timer)
  }, [])
  return now
}

const timeText = (d: Date) => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M$/i, '')
const dateText = (d: Date) => d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })

/**
 * A phone lock screen drawn over the preview: clock, date and the usual
 * furniture, so you can judge the wallpaper where those actually sit.
 * Drawn in the export's own pixel space, so it scales with the preview.
 * Never part of the download.
 */
/** `light`: the wallpaper is bright up top, so the furniture is drawn dark to stay readable. */
export function LockScreenOverlay({ light = false }: { light?: boolean }) {
  const now = useNow()
  const { width: w, height: h } = SIZES.phone

  return (
    <svg className="lock-overlay" aria-hidden="true" viewBox={`0 0 ${w} ${h}`}>
      <PhoneLock w={w} now={now} light={light} />
    </svg>
  )
}

/** Phone portrait, laid out in points (×3 for the 1179-wide export). */
function PhoneLock({ w, now, light }: { w: number; now: Date; light: boolean }) {
  const pt = w / 393
  const cx = w / 2
  return (
    <g fill={light ? '#14141a' : '#fff'}>
      {/* Camera cutout */}
      <rect x={cx - 62.5 * pt} y={11 * pt} width={125 * pt} height={37 * pt} rx={18.5 * pt} fill="#000" />
      <text x={cx} y={118 * pt} textAnchor="middle" fontSize={21 * pt} fontWeight={600} opacity={0.85}>
        {dateText(now)}
      </text>
      <text x={cx} y={214 * pt} textAnchor="middle" fontSize={100 * pt} fontWeight={700} letterSpacing={-2 * pt} opacity={0.92}>
        {timeText(now)}
      </text>
      {/* Quick-action buttons and home indicator */}
      <circle cx={70 * pt} cy={786 * pt} r={25 * pt} fill={light ? 'rgb(255 255 255 / 0.4)' : 'rgb(0 0 0 / 0.28)'} />
      <circle cx={w - 70 * pt} cy={786 * pt} r={25 * pt} fill={light ? 'rgb(255 255 255 / 0.4)' : 'rgb(0 0 0 / 0.28)'} />
      <rect x={cx - 67 * pt} y={838 * pt} width={134 * pt} height={5 * pt} rx={2.5 * pt} opacity={0.9} />
    </g>
  )
}
