import { symbols } from './symbols'
import { Backpack, Gem, HeartPulse, KeyRound, FlaskConical, Menu, ChevronRight } from 'lucide-react'
import type { CSSProperties } from 'react'
import { itemNames, type Widget, type Item } from '@platform/runtime/widgets'
import type { Hud } from '@platform/runtime/world'
import './widgets.css'

const icons = { gem: Gem, potion: FlaskConical, key: KeyRound }
export function placement(w: Widget): CSSProperties {
  return {
    left: w.x + '%',
    top: w.y + '%',
    width: w.w,
    height: w.h,
    transform: 'translate(-' + w.x + '%,-' + w.y + '%)',
    maxWidth: '100%',
    maxHeight: '100%',
  }
}
export function Face({
  w,
  hud,
  preview,
  fire,
}: {
  w: Widget
  hud?: Hud
  preview?: boolean
  fire?: (item?: Item) => void
}) {
  const health = preview ? 82 : (hud?.health ?? 100)
  const items = preview ? { gem: 3, key: 1, potion: 2 } : hud?.inventory
  const Icon = w.symbol
    ? symbols[w.symbol]
    : w.kind === 'health'
      ? HeartPulse
      : w.kind === 'inventory'
        ? Backpack
        : w.kind === 'score'
          ? Gem
          : w.kind === 'menu'
            ? Menu
            : ChevronRight
  const example = {
    speed: '75 km/sa',
    knots: '12.5 kn',
    altitude: '220 m',
    heading: '036°',
    wind: '5 m/sn',
    clock: '17:25',
    throttle: '%70',
    depth: '14 m',
  }
  const key = w.meter ?? 'speed'
  const style = { '--ink': w.accent, opacity: w.opacity / 100, fontSize: w.font } as CSSProperties
  return (
    <div className={'ui-face ui-' + w.kind + ' skin-' + w.style} style={style}>
      {w.kind === 'icon' ? (
        <Icon aria-label={w.label} />
      ) : w.kind === 'gauge' ? (
        <>
          <Icon />
          <span>
            <small>{w.label}</small>
            <b>{preview ? example[key] : (hud?.instruments?.[key] ?? '—')}</b>
          </span>
        </>
      ) : w.kind === 'button' || w.kind === 'menu' ? (
        <button type="button" tabIndex={preview ? -1 : 0} onClick={() => fire?.()}>
          <Icon />
          {w.label}
        </button>
      ) : w.kind === 'health' ? (
        <>
          <div>
            <Icon />
            <span>{w.label}</span>
            <b>{health}</b>
          </div>
          <meter aria-label={w.label} min={0} max={100} value={health} />
          <i>
            <em style={{ width: health + '%' }} />
          </i>
        </>
      ) : w.kind === 'inventory' ? (
        <>
          <div>
            <Icon />
            {w.label}
          </div>
          <section>
            {(Object.keys(icons) as Item[]).map((k) => {
              const ItemIcon = icons[k]
              return (
                <button
                  type="button"
                  key={k}
                  aria-label={itemNames[k]}
                  tabIndex={preview ? -1 : 0}
                  disabled={!items?.[k] || (!preview && !w.graph && k !== 'potion')}
                  onClick={() => fire?.(k)}
                >
                  <ItemIcon />
                  {items?.[k] ?? 0}
                </button>
              )
            })}
          </section>
        </>
      ) : w.kind === 'score' ? (
        <>
          <Icon />
          {w.label} {preview ? 3 : (hud?.score ?? 0)}
        </>
      ) : (
        <>
          {w.symbol && <Icon />}
          {w.label}
        </>
      )}
    </div>
  )
}

export function GameWidgets({
  widgets,
  hud,
  press,
}: {
  widgets: Widget[]
  hud?: Hud
  press: (w: Widget, item?: Item) => void
}) {
  return (
    <div className="game-widgets">
      {widgets.map((w) => (
        <div key={w.id} className="ui-place" style={placement(w)}>
          <Face w={w} hud={hud} fire={(item) => press(w, item)} />
        </div>
      ))}
    </div>
  )
}
