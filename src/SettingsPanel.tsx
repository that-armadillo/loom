import { memo, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { RECIPES, type RecipeId } from './recipes'
import { PALETTES } from './core/palettes'
import { paletteById, SLIDERS, type SettingKey, type Settings, type SliderKey } from './core/settings'
import { CUSTOM_LIMITS, SIZES, type Dims, type PresetId, type SizeId } from './core/sizes'
import { stateDims, toSearch, withRecipe, withTone, withWorld, type WallpaperState } from './core/state'
import { TONES, type Tone } from './core/tone'
import { worldById, WORLDS } from './core/worlds'
import { ToolIcon, type Tool } from './icons'
import { Thumbnail } from './Thumbnail'

/** On phones the panel shows one tool at a time, picked from this row. */
const TOOLS: ReadonlyArray<{ id: Tool; label: string; locks: readonly SettingKey[] }> = [
  { id: 'world', label: 'World', locks: [] },
  { id: 'style', label: 'Style', locks: [] },
  { id: 'palette', label: 'Palette', locks: ['palette'] },
  { id: 'tone', label: 'Tone', locks: [] },
  { id: 'detail', label: 'Detail', locks: SLIDERS.map(({ key }) => key) },
  { id: 'size', label: 'Size', locks: [] },
]

/** Enough for a 104px tall card on a 2x screen. */
const CARD_LONG_SIDE = 208

const PRESETS = Object.keys(SIZES) as PresetId[]
const TONE_LABEL: Record<Tone, string> = { auto: 'Auto', light: 'Light', dark: 'Dark' }

interface Props {
  /** Phone layout: one tool at a time, with picture cards in place of text segments. */
  phone: boolean
  state: WallpaperState
  onWorld: (id: string | undefined) => void
  onSize: (id: SizeId) => void
  onCustomSize: (width: number, height: number) => void
  onTone: (tone: Tone) => void
  /** Save a light and a dark version of this wallpaper together. */
  onSavePair: () => void
  saving: boolean
  lockOverlay: boolean
  onLockOverlay: (on: boolean) => void
  onRecipe: (id: RecipeId) => void
  settings: Settings
  lockedNames: string[]
  onUnlockAll: () => void
  onPalette: (id: string) => void
  onSlider: (key: SliderKey, value: number) => void
  /** The slider was let go: time for the full-quality render. */
  onSliderEnd: () => void
  onToggleLock: (key: SettingKey) => void
}

export const SettingsPanel = memo(function SettingsPanel({
  phone,
  state,
  onWorld,
  onSize,
  onCustomSize,
  onTone,
  onSavePair,
  saving,
  lockOverlay,
  onLockOverlay,
  onRecipe,
  settings,
  lockedNames,
  onUnlockAll,
  onPalette,
  onSlider,
  onSliderEnd,
  onToggleLock,
}: Props) {
  const { world, recipe, size, locked } = state
  const tone = state.tone ?? 'auto'
  const dims = stateDims(state)
  const [tool, setTool] = useState<Tool>('style')
  const [open, setOpen] = useState(false)
  const [dragging, setDragging] = useState<SliderKey | null>(null)
  const toolsRef = useRef<HTMLDivElement>(null)
  const cls = (id: Tool, key?: SettingKey) => {
    const isLocked = key !== undefined && locked[key] !== undefined
    return `setting${id === tool ? ' active' : ''}${isLocked ? ' is-locked' : ''}`
  }

  // Opening a tool shows its current choice, even when that sits off to the side.
  useEffect(() => {
    if (!phone || !open) return
    const row = toolsRef.current?.querySelector<HTMLElement>('.setting.active .scroll-row')
    const chosen = row?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (row && chosen) row.scrollLeft = chosen.offsetLeft - (row.clientWidth - chosen.offsetWidth) / 2
  }, [phone, open, tool])

  /** One option: a picture of this wallpaper with that option on phones, a text segment on desktop. */
  const option = (key: string, label: string, pressed: boolean, onClick: () => void, preview: () => WallpaperState, from: Tool, short = label) => (
    <button
      key={key}
      type="button"
      className={phone ? 'card' : 'segment'}
      aria-pressed={pressed}
      aria-label={short === label ? undefined : label}
      onClick={onClick}
    >
      {phone && (
        <span className="card-picture">
          <Thumbnail link={toSearch(preview())} longSide={CARD_LONG_SIDE} paused={!open || tool !== from} />
        </span>
      )}
      <span>{phone ? short : label}</span>
    </button>
  )

  return (
    <aside className={`panel${open ? ' open' : ''}`} aria-label="Settings">
      <div className="tools" id="tools" ref={toolsRef} inert={phone && !open}>
        <section className={cls('world')}>
          <div className="setting-head">
            <span className="setting-label" id="world-label">
              World
            </span>
          </div>
          <div className={phone ? 'cards scroll-row' : 'segments world-segments'} role="group" aria-labelledby="world-label">
            {[undefined, ...WORLDS].map((w) =>
              option(
                w?.id ?? 'none',
                w?.name ?? 'None',
                w?.id === world,
                () => onWorld(w?.id),
                () => withWorld(state, w?.id),
                'world',
                // A card is narrow: the part before a subtitle is enough there.
                w?.name.split(':')[0],
              ),
            )}
          </div>
        </section>

        <section className={cls('style')}>
          <div className="setting-head">
            <span className="setting-label" id="style-label">
              Style
            </span>
          </div>
          <div className={phone ? 'cards' : 'segments'} role="group" aria-labelledby="style-label">
            {(Object.keys(RECIPES) as RecipeId[]).map((id) =>
              option(id, RECIPES[id].name, id === recipe, () => onRecipe(id), () => withRecipe(state, id), 'style'),
            )}
          </div>
        </section>

        <section className={cls('size')}>
          <div className="setting-head">
            <span className="setting-label" id="size-label">
              Size
            </span>
            <span className="setting-value">
              {dims.width}×{dims.height}
            </span>
          </div>
          <div className={phone ? 'cards scroll-row' : 'segments size-segments'} role="group" aria-labelledby="size-label">
            {[...PRESETS, 'custom' as const].map((id) => (
              <button key={id} type="button" className={phone ? 'card shape-card' : 'segment'} aria-pressed={id === size} onClick={() => onSize(id)}>
                {phone && <Shape dims={id === 'custom' ? undefined : SIZES[id]} />}
                <span>{id === 'custom' ? 'Custom' : SIZES[id].name}</span>
              </button>
            ))}
          </div>
          {size === 'custom' && <CustomSize key={`${dims.width}x${dims.height}`} dims={dims} onChange={onCustomSize} />}
        </section>

        {phone && size !== 'custom' && (
          <div className={`${cls('size')} size-foot`}>
            <span>
              {dims.width} × {dims.height}
            </span>
            {size === 'phone' && (
              <button type="button" className="switch" role="switch" aria-checked={lockOverlay} onClick={() => onLockOverlay(!lockOverlay)}>
                Lock screen preview
              </button>
            )}
          </div>
        )}

        {!phone && size === 'phone' && (
          <section className={cls('size')}>
            <div className="setting-head">
              <span className="setting-label" id="preview-label">
                Preview
              </span>
              <span className="setting-value">{lockOverlay ? 'Not in download' : ''}</span>
            </div>
            <div className="segments" role="group" aria-labelledby="preview-label">
              <button type="button" className="segment" aria-pressed={!lockOverlay} onClick={() => onLockOverlay(false)}>
                Plain
              </button>
              <button type="button" className="segment" aria-pressed={lockOverlay} onClick={() => onLockOverlay(true)}>
                Lock screen
              </button>
            </div>
          </section>
        )}

        <section className={cls('palette', 'palette')}>
          <div className="setting-head">
            <span className="setting-label" id="palette-label">
              Palette
            </span>
            <span className="setting-value">{paletteById(settings.palette).name}</span>
            <LockButton name="palette" locked={locked.palette !== undefined} onToggle={() => onToggleLock('palette')}>
              {phone && 'Keep on shuffle'}
            </LockButton>
          </div>
          <div className={phone ? 'swatches scroll-row' : 'swatches'} role="group" aria-labelledby="palette-label">
            {[...(worldById(world)?.palettes ?? []), ...PALETTES].map((p) => (
              <button
                key={p.id}
                type="button"
                className="swatch"
                aria-pressed={p.id === settings.palette}
                aria-label={p.name}
                title={p.name}
                onClick={() => onPalette(p.id)}
              >
                {p.colors.map((c) => (
                  <span key={c} style={{ background: c }} />
                ))}
              </button>
            ))}
          </div>
        </section>

        <section className={cls('tone')}>
          <div className="setting-head">
            <span className="setting-label" id="tone-label">
              Tone
            </span>
            <span className="setting-value">{tone === 'auto' ? '' : TONE_LABEL[tone]}</span>
          </div>
          <div className="tone-row">
            <div className={phone ? 'cards' : 'segments'} role="group" aria-labelledby="tone-label">
              {TONES.map((t) => option(t, TONE_LABEL[t], t === tone, () => onTone(t), () => withTone(state, t), 'tone'))}
            </div>
            <button type="button" className="btn pair" onClick={onSavePair} disabled={saving} title="Save a light and a dark version of this wallpaper">
              {saving ? 'Saving…' : 'Save light + dark'}
            </button>
          </div>
        </section>

        {SLIDERS.map(({ key, label, hint }) => {
          const value = settings[key]
          const isLocked = locked[key] !== undefined
          return (
            <section className={cls('detail', key)} key={key}>
              <div className="setting-head">
                <label className="setting-label" htmlFor={`slider-${key}`} title={hint}>
                  {label}
                </label>
                <output className="setting-value" htmlFor={`slider-${key}`}>
                  {value}
                </output>
                <LockButton name={label.toLowerCase()} locked={isLocked} onToggle={() => onToggleLock(key)} />
              </div>
              <div className="range-wrap">
                <input
                  id={`slider-${key}`}
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={value}
                  style={{ '--value': `${value}%` } as CSSProperties}
                  title="Double-click to hand this back to the seed"
                  onChange={(e) => onSlider(key, e.currentTarget.valueAsNumber)}
                  onPointerDown={() => setDragging(key)}
                  onKeyDown={(e) => e.key.startsWith('Arrow') && setDragging(key)}
                  onDoubleClick={() => isLocked && onToggleLock(key)}
                  onPointerUp={() => {
                    setDragging(null)
                    onSliderEnd()
                  }}
                  onPointerCancel={() => setDragging(null)}
                  onTouchEnd={onSliderEnd}
                  onKeyUp={() => {
                    setDragging(null)
                    onSliderEnd()
                  }}
                  onBlur={() => {
                    setDragging(null)
                    onSliderEnd()
                  }}
                />
                {dragging === key && (
                  <span className="bubble" aria-hidden="true" style={{ left: `calc(${value}% + ${(0.5 - value / 100) * (phone ? 24 : 16)}px)` }}>
                    {value}
                  </span>
                )}
              </div>
            </section>
          )
        })}
      </div>

      {phone && (
        <div className="tool-tabs" role="group" aria-label="Settings to edit">
          {TOOLS.map(({ id, label, locks }) => {
            const active = open && id === tool
            const isLocked = locks.some((key) => locked[key] !== undefined)
            return (
              <button
                key={id}
                type="button"
                className={`tool-tab${isLocked ? ' has-lock' : ''}`}
                aria-expanded={active}
                aria-controls="tools"
                aria-label={isLocked ? `${label} (locked)` : label}
                onClick={() => {
                  setTool(id)
                  setOpen(!active)
                }}
              >
                <ToolIcon tool={id} />
                {label}
              </button>
            )
          })}
        </div>
      )}

      <div className="panel-note">
        {lockedNames.length === 0 ? (
          <p>Nothing is locked, so Shuffle changes everything. Changing a setting locks it.</p>
        ) : (
          <p>
            Shuffle keeps: <strong>{lockedNames.join(', ')}</strong>.{' '}
            <button type="button" className="link" onClick={onUnlockAll}>
              Unlock all
            </button>
          </p>
        )}
      </div>
    </aside>
  )
})

/** Width and height fields. They apply on Enter or blur, so half-typed numbers never reach the renderer. */
function CustomSize({ dims, onChange }: { dims: Dims; onChange: (w: number, h: number) => void }) {
  const [w, setW] = useState(String(dims.width))
  const [h, setH] = useState(String(dims.height))
  const apply = () => {
    const nw = Number(w)
    const nh = Number(h)
    if (Number.isFinite(nw) && Number.isFinite(nh) && w.trim() !== '' && h.trim() !== '') onChange(nw, nh)
    else {
      setW(String(dims.width))
      setH(String(dims.height))
    }
  }
  const field = (label: string, value: string, set: (v: string) => void) => (
    <input
      type="number"
      inputMode="numeric"
      aria-label={label}
      className="dim"
      min={CUSTOM_LIMITS.min}
      max={CUSTOM_LIMITS.max}
      value={value}
      onChange={(e) => set(e.currentTarget.value)}
      onBlur={apply}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
    />
  )
  return (
    <div className="custom-size">
      {field('Width in pixels', w, setW)}
      <span aria-hidden="true">×</span>
      {field('Height in pixels', h, setH)}
      <span className="custom-hint">px, {CUSTOM_LIMITS.min}–{CUSTOM_LIMITS.max}</span>
    </div>
  )
}

/** The outline of an export size, or a dashed square for a custom one. */
function Shape({ dims }: { dims?: Dims }) {
  const k = 34 / Math.max(dims?.width ?? 1, dims?.height ?? 1)
  const w = dims ? dims.width * k : 28
  const h = dims ? dims.height * k : 28
  return (
    <svg className="shape" viewBox="0 0 36 36" width="36" height="36" aria-hidden="true">
      <rect x={18 - w / 2} y={18 - h / 2} width={w} height={h} rx="3.5" strokeDasharray={dims ? undefined : '4 4'} />
    </svg>
  )
}

/** With text inside, the text is its name. */
function LockButton({ name, locked, onToggle, children }: { name: string; locked: boolean; onToggle: () => void; children?: ReactNode }) {
  return (
    <button
      type="button"
      className="lock"
      aria-pressed={locked}
      aria-label={children ? undefined : `Lock ${name}`}
      title={locked ? `Locked: Shuffle keeps this ${name}. Tap to hand it back to the seed.` : `Lock so Shuffle keeps this ${name}`}
      onClick={onToggle}
    >
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <rect x="3" y="7" width="10" height="7.5" rx="1.6" fill="currentColor" />
        <path
          d={locked ? 'M5.2 7V5a2.8 2.8 0 0 1 5.6 0v2' : 'M5.2 7V5a2.8 2.8 0 0 1 5.5-.8'}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
      {children}
    </button>
  )
}
