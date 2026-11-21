import { memo, useState } from 'react'
import { RECIPES, type RecipeId } from './recipes'
import { PALETTES } from './core/palettes'
import { paletteById, SLIDERS, type SettingKey, type Settings, type SliderKey } from './core/settings'
import type { Locked } from './core/settings'
import { SIZES, type SizeId } from './core/sizes'

type Tool = 'style' | 'size' | 'palette' | SliderKey

/** On phones the panel shows one tool at a time, picked from this row. */
const TOOLS: ReadonlyArray<{ id: Tool; label: string }> = [
  { id: 'style', label: 'Style' },
  { id: 'size', label: 'Size' },
  { id: 'palette', label: 'Palette' },
  ...SLIDERS.map(({ key, label }) => ({ id: key, label })),
]

interface Props {
  recipe: RecipeId
  size: SizeId
  onSize: (id: SizeId) => void
  lockOverlay: boolean
  onLockOverlay: (on: boolean) => void
  onRecipe: (id: RecipeId) => void
  settings: Settings
  locked: Locked
  onPalette: (id: string) => void
  onSlider: (key: SliderKey, value: number) => void
  /** The slider was let go: time for the full-quality render. */
  onSliderEnd: () => void
  onToggleLock: (key: SettingKey) => void
}

export const SettingsPanel = memo(function SettingsPanel({
  recipe,
  size,
  onSize,
  lockOverlay,
  onLockOverlay,
  onRecipe,
  settings,
  locked,
  onPalette,
  onSlider,
  onSliderEnd,
  onToggleLock,
}: Props) {
  const [tool, setTool] = useState<Tool>('style')
  const cls = (id: Tool) => (id === tool ? 'setting active' : 'setting')

  return (
    <aside className="panel" aria-label="Settings">
      <div className="tools">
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
              {SIZES[size].width}×{SIZES[size].height}
            </span>
          </div>
          <div className="segments" role="group" aria-labelledby="size-label">
            {(Object.keys(SIZES) as SizeId[]).map((id) => (
              <button key={id} type="button" className="segment" aria-pressed={id === size} onClick={() => onSize(id)}>
                {SIZES[id].name}
              </button>
            ))}
          </div>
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

        <section className={cls('palette')}>
          <div className="setting-head">
            <span className="setting-label" id="palette-label">
              Palette
            </span>
            <span className="setting-value">{paletteById(settings.palette).name}</span>
            <LockButton name="palette" locked={locked.palette !== undefined} onToggle={() => onToggleLock('palette')} />
          </div>
          <div className="swatches" role="group" aria-labelledby="palette-label">
            {PALETTES.map((p) => (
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

        {SLIDERS.map(({ key, label, hint }) => (
          <section className={cls(key)} key={key}>
            <div className="setting-head">
              <label className="setting-label" htmlFor={`slider-${key}`} title={hint}>
                {label}
              </label>
              <output className="setting-value" htmlFor={`slider-${key}`}>
                {settings[key]}
              </output>
              <LockButton name={label.toLowerCase()} locked={locked[key] !== undefined} onToggle={() => onToggleLock(key)} />
            </div>
            <input
              id={`slider-${key}`}
              type="range"
              min={0}
              max={100}
              step={1}
              value={settings[key]}
              onChange={(e) => onSlider(key, e.currentTarget.valueAsNumber)}
              onPointerUp={onSliderEnd}
              onTouchEnd={onSliderEnd}
              onKeyUp={onSliderEnd}
              onBlur={onSliderEnd}
            />
          </section>
        ))}

      </div>

      <div className="segments tool-tabs" role="group" aria-label="Setting to edit">
        {TOOLS.map(({ id, label }) => (
          <button key={id} type="button" className="segment" aria-pressed={id === tool} onClick={() => setTool(id)}>
            {label}
          </button>
        ))}
      </div>

      <p className="panel-note">Locked settings stay put when you shuffle. Changing a setting locks it.</p>
    </aside>
  )
})

function LockButton({ name, locked, onToggle }: { name: string; locked: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className="lock"
      aria-pressed={locked}
      aria-label={`Lock ${name}`}
      title={locked ? `Locked: Shuffle keeps this ${name}` : `Lock so Shuffle keeps this ${name}`}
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
