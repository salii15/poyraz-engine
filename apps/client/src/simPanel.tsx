import { climateDefault, modes, type Climate } from '@platform/runtime/climate'
import type { Level } from '@platform/runtime/format'
import './sim.css'
type Panel = { level: Level; edit: (p: Level) => void }
function Range({
  title,
  value,
  min = 0,
  max,
  step = 1,
  on,
}: {
  title: string
  value: number
  min?: number
  max: number
  step?: number
  on: (v: number) => void
}) {
  return (
    <label>
      {title}
      <output>{value}</output>
      <input
        type="range"
        aria-label={title}
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => on(+e.target.value)}
      />
    </label>
  )
}
export function ClimatePanel({ level, edit }: Panel) {
  const c = level.climate
  const set = (v: Partial<Climate>) =>
    edit({ ...level, climate: { ...climateDefault, ...c, ...v } })
  return (
    <div className="sim-panel">
      <label>
        <input
          type="checkbox"
          checked={!!c}
          onChange={(e) => (e.target.checked ? set({}) : edit({ ...level, climate: undefined }))}
        />{' '}
        Dinamik hava ve zaman
      </label>
      {c && (
        <>
          <label>
            Hava durumu
            <select
              value={c.mode}
              onChange={(e) => set({ mode: e.target.value as Climate['mode'] })}
            >
              {Object.entries(modes).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <Range
            title="Başlangıç saati"
            value={c.hour}
            max={24}
            step={0.25}
            on={(hour) => set({ hour })}
          />
          <Range
            title="Gün süresi · dk (0 sabit)"
            value={c.minutes}
            max={180}
            on={(minutes) => set({ minutes })}
          />
          {c.mode === 'auto' && (
            <Range
              title="Hava aralığı · sn"
              value={c.interval}
              min={10}
              max={600}
              on={(interval) => set({ interval })}
            />
          )}
          <Range
            title="Yağış şiddeti"
            value={c.strength}
            max={1}
            step={0.05}
            on={(strength) => set({ strength })}
          />
          <Range title="Rüzgâr · m/sn" value={c.wind} max={24} on={(wind) => set({ wind })} />
          <Range
            title="Rüzgâr yönü · °"
            value={c.bearing}
            max={360}
            on={(bearing) => set({ bearing })}
          />
        </>
      )}
    </div>
  )
}
