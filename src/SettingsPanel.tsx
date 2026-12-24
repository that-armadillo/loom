import { memo, useState } from 'react'
import { RECIPES, type RecipeId } from './recipes'
import { PALETTES } from './core/palettes'
import { paletteById, SLIDERS, type SettingKey, type Settings, type SliderKey } from './core/settings'
import type { Locked } from './core/settings'
import { CUSTOM_LIMITS, SIZES, type Dims, type PresetId, type SizeId } from './core/sizes'
import { TONES, type Tone } from './core/tone'
import { worldById, WORLDS } from './core/worlds'

type Tool = 'world' | 'style' | 'size' | 'palette' | 'tone' | SliderKey

/** On phones the panel shows one tool at a time, picked from this row. */
const TOOLS: ReadonlyArray<{ id: Tool; label: string; lock?: SettingKey }> = [
  { id: 'world', label: 'World' },
  { id: 'style', label: 'Style' },
  { id: 'size', label: 'Size' },
  { id: 'palette', label: 'Palette', lock: 'palette' },
  { id: 'tone', label: 'Tone' },
  ...SLIDERS.map(({ key, label }) => ({ id: key as Tool, label, lock: key as SettingKey })),
]

const PRESETS = Object.keys(SIZES) as PresetId[]
const TONE_LABEL: Record<Tone, string> = { auto: 'Auto', light: 'Light', dark: 'Dark' }

interface Props {
  /** World id, or undefined for none. */
  world: string | undefined
  onWorld: (id: string | undefined) => void
  recipe: RecipeId
  size: SizeId
  dims: Dims
  onSize: (id: SizeId) => void
  onCustomSize: (width: number, height: number) => void
  tone: Tone
  onTone: (tone: Tone) => void
  /** Save a light and a dark version of this wallpaper together. */
  onSavePair: () => void
  saving: boolean
  lockOverlay: boolean
  onLockOverlay: (on: boolean) => void
  onRecipe: (id: RecipeId) => void
  settings: Settings
  locked: Locked
  lockedNames: string[]
  onUnlockAll: () => void
  onPalette: (id: string) => void
  onSlider: (key: SliderKey, value: number) => void
  /** The slider was let go: time for the full-quality render. */
  onSliderEnd: () => void
  onToggleLock: (key: SettingKey) => void
}

export const SettingsPanel = memo(function SettingsPanel({
  world,
  onWorld,
  recipe,
  size,
  dims,
  onSize,
  onCustomSize,
  tone,
  onTone,
  onSavePair,
  saving,
  lockOverlay,
  onLockOverlay,
  onRecipe,
  settings,
  locked,
  lockedNames,
  onUnlockAll,
  onPalette,
  onSlider,
  onSliderEnd,
  onToggleLock,
}: Props) {
  const [tool, setTool] = useState<Tool>('style')
  const [dragging, setDragging] = useState<SliderKey | null>(null)
  const cls = (id: Tool, key?: SettingKey) => {
    const isLocked = key !== undefined && locked[key] !== undefined
    return `setting${id === tool ? ' active' : ''}${isLocked ? ' is-locked' : ''}`
  }

  return (
    <aside className="panel" aria-label="Settings">
      <div className="tools">
        <section className={cls('world')}>
          <div className="setting-head">
            <span className="setting-label" id="world-label">
              World
            </span>
          </div>
          <div className="segments world-segments" role="group" aria-labelledby="world-label">
            {[undefined, ...WORLDS].map((w) => (
              <button key={w?.id ?? 'none'} type="button" className="segment" aria-pressed={w?.id === world} onClick={() => onWorld(w?.id)}>
                {w?.name ?? 'None'}
              </button>
            ))}
          </div>
        </section>

        <section className={cls('style')}>
          <div className="setting-head">
            <span className="setting-label" id="style-label">
              Style
            </span>
          </div>
          <div className="segments" role="group" aria-labelledby="style-label">
            {(Object.keys(RECIPES) as RecipeId[]).map((id) => (
              <button key={id} type="button" className="segment" aria-pressed={id === recipe} onClick={() => onRecipe(id)}>
                {RECIPES[id].name}
              </button>
            ))}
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
          <div className="segments size-segments" role="group" aria-labelledby="size-label">
            {PRESETS.map((id) => (
              <button key={id} type="button" className="segment" aria-pressed={id === size} onClick={() => onSize(id)}>
                {SIZES[id].name}
              </button>
            ))}
            <button type="button" className="segment" aria-pressed={size === 'custom'} onClick={() => onSize('custom')}>
              Custom
            </button>
          </div>
          {size === 'custom' && <CustomSize key={`${dims.width}x${dims.height}`} dims={dims} onChange={onCustomSize} />}
        </section>

        {size === 'phone' && (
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
            <LockButton name="palette" locked={locked.palette !== undefined} onToggle={() => onToggleLock('palette')} />
          </div>
          <div className="swatches" role="group" aria-labelledby="palette-label">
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
            <div className="segments" role="group" aria-labelledby="tone-label">
              {TONES.map((t) => (
                <button key={t} type="button" className="segment" aria-pressed={t === tone} onClick={() => onTone(t)}>
                  {TONE_LABEL[t]}
                </button>
              ))}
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
            <section className={cls(key, key)} key={key}>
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
                  <span className="bubble" aria-hidden="true" style={{ left: `calc(${value}% + ${(0.5 - value / 100) * 16}px)` }}>
                    {value}
                  </span>
                )}
              </div>
            </section>
          )
        })}
      </div>

      <div className="segments tool-tabs" role="group" aria-label="Setting to edit">
        {TOOLS.map(({ id, label, lock }) => (
          <button
            key={id}
            type="button"
            className={`segment${lock && locked[lock] !== undefined ? ' has-lock' : ''}`}
            aria-pressed={id === tool}
            aria-label={lock && locked[lock] !== undefined ? `${label} (locked)` : label}
            onClick={() => setTool(id)}
          >
            {label}
          </button>
        ))}
      </div>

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

function LockButton({ name, locked, onToggle }: { name: string; locked: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className="lock"
      aria-pressed={locked}
      aria-label={`Lock ${name}`}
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
    </button>
  )
}
