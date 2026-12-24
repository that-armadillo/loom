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

export const MoreIcon = () => (
  <svg {...base} fill="currentColor" stroke="none">
    <circle cx="4" cy="10" r="1.6" />
    <circle cx="10" cy="10" r="1.6" />
    <circle cx="16" cy="10" r="1.6" />
  </svg>
)

export const SaveIcon = () => (
  <svg {...base}>
    <path d="M10 3v9M6.5 8.5 10 12l3.5-3.5" />
    <path d="M3.5 13v1.5a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V13" />
  </svg>
)

/** Two linked loops of thread between an l and an m. */
export const Wordmark = () => (
  <svg className="wordmark" viewBox="0 0 56 24" width="56" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" role="img" aria-label="Loom">
    <path d="M3 3v18" />
    <path d="M17.69 20.37A6 6 0 1 1 20.66 16.99" />
    <path d="M21.31 9.63A6 6 0 1 1 18.34 13.01" />
    <path d="M36 21v-7a4.5 4.5 0 0 1 9 0v7M45 14a4.5 4.5 0 0 1 9 0v7" />
  </svg>
)

const TOOLS = {
  world: (
    <>
      <circle cx="10" cy="10" r="5" />
      <path d="M5.4 8.2C3 9.9 1.6 11.7 2.1 12.8c.8 1.5 5 .8 9.4-1.5s7.4-5.4 6.6-6.9c-.5-1-2.6-.9-5.3 0" />
    </>
  ),
  style: (
    <path d="M2.5 5.5c2.5-2.4 5-2.4 7.5 0s5 2.4 7.5 0M2.5 10c2.5-2.4 5-2.4 7.5 0s5 2.4 7.5 0M2.5 14.5c2.5-2.4 5-2.4 7.5 0s5 2.4 7.5 0" />
  ),
  palette: (
    <path d="M4.5 3h11M4.5 17h11M6.5 3v14M13.5 3v14M6.5 8l7-2M6.5 11.5l7-2M6.5 15l7-2" />
  ),
  tone: (
    <>
      <circle cx="10" cy="10" r="7" />
      <path d="M10 3a7 7 0 0 1 0 14Z" fill="currentColor" />
    </>
  ),
  detail: (
    <>
      <path d="M2.5 5h7M13.5 5h4M2.5 10h1M7.5 10h10M2.5 15h9M15.5 15h2" />
      <circle cx="11.5" cy="5" r="2" />
      <circle cx="5.5" cy="10" r="2" />
      <circle cx="13.5" cy="15" r="2" />
    </>
  ),
  size: (
    <>
      <rect x="2.5" y="3" width="8" height="14" rx="2" />
      <path d="M13.5 8H15a2.5 2.5 0 0 1 2.5 2.5v4A2.5 2.5 0 0 1 15 17h-1.5" />
    </>
  ),
} as const

export type Tool = keyof typeof TOOLS

/** One icon per tool in the phone's tool row. Palette is a spool of thread. */
export const ToolIcon = ({ tool }: { tool: Tool }) => <svg {...base}>{TOOLS[tool]}</svg>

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
