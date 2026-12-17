import type { ReactNode } from 'react'

const base = { viewBox: '0 0 20 20', width: 20, height: 20, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

export const UndoIcon = () => (
  <svg {...base}>
    <path d="M7.5 4.5 3.5 8.5l4 4" />
    <path d="M4 8.5h7a5 5 0 0 1 0 10H8" />
  </svg>
)

export const RedoIcon = () => (
  <svg {...base}>
    <path d="m12.5 4.5 4 4-4 4" />
    <path d="M16 8.5H9a5 5 0 0 0 0 10h3" />
  </svg>
)

export const HeartIcon = ({ filled }: { filled: boolean }) => (
  <svg {...base} fill={filled ? 'currentColor' : 'none'}>
    <path d="M10 16.5C10 16.5 3 12.3 3 7.6a3.6 3.6 0 0 1 7-1.4 3.6 3.6 0 0 1 7 1.4c0 4.7-7 8.9-7 8.9Z" />
  </svg>
)

export const GridIcon = () => (
  <svg {...base}>
    <rect x="3.5" y="3.5" width="5" height="5" rx="1.2" />
    <rect x="11.5" y="3.5" width="5" height="5" rx="1.2" />
    <rect x="3.5" y="11.5" width="5" height="5" rx="1.2" />
    <rect x="11.5" y="11.5" width="5" height="5" rx="1.2" />
  </svg>
)

export function IconButton({
  label,
  onClick,
  disabled,
  pressed,
  children,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
  pressed?: boolean
  children: ReactNode
}) {
  return (
    <button type="button" className="icon-btn" aria-label={label} title={label} disabled={disabled} aria-pressed={pressed} onClick={onClick}>
      {children}
    </button>
  )
}
