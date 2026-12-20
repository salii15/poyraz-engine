import { Car, CloudSun, CloudRain, RotateCcw } from 'lucide-react'
import { skies, climateDefault, modes, type Climate } from '@platform/runtime/climate'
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
        <CloudSun size={14} aria-hidden="true" /> Dynamic weather & time
      </label>
      {c && (
        <>
          <div className="sky-presets">
            {Object.values(skies).map(({ name, ...v }) => (
              <button
                key={name}
                onClick={() =>
                  set({ ...v, cover: undefined, strength: 'strength' in v ? v.strength : 0.85 })
                }
              >
                {name}
              </button>
            ))}
          </div>
          <label>
            Weather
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
            title="Start hour"
            value={c.hour}
            max={24}
            step={0.25}
            on={(hour) => set({ hour })}
          />
          <Range
            title="Day length · min (0 static)"
            value={c.minutes}
            max={180}
            on={(minutes) => set({ minutes })}
          />
          {c.mode === 'auto' && (
            <Range
              title="Weather interval · s"
              value={c.interval}
              min={10}
              max={600}
              on={(interval) => set({ interval })}
            />
          )}
          <Range
            title="Precipitation intensity"
            value={c.strength}
            max={1}
            step={0.05}
            on={(strength) => set({ strength })}
          />
          <details>
            <summary>
              <CloudRain size={14} aria-hidden="true" /> Sky & Atmosphere
            </summary>
            <Range
              title="Moon phase"
              value={c.moon ?? 1}
              max={1}
              step={0.05}
              on={(moon) => set({ moon })}
            />
            <Range
              title="Haze density"
              value={c.haze ?? 0}
              max={1}
              step={0.05}
              on={(haze) => set({ haze })}
            />
            <label>
              <input
                type="checkbox"
                checked={c.cover === undefined}
                onChange={(e) => set({ cover: e.target.checked ? undefined : 0.5 })}
              />{' '}
              Drive clouds from weather
            </label>
            {c.cover !== undefined && (
              <Range
                title="Cloud cover"
                value={c.cover}
                max={1}
                step={0.05}
                on={(cover) => set({ cover })}
              />
            )}
            <label>
              <input
                type="checkbox"
                checked={c.lightning !== false}
                onChange={(e) => set({ lightning: e.target.checked })}
              />{' '}
              Lightning flashes
            </label>
          </details>
          <Range title="Wind · m/s" value={c.wind} max={24} on={(wind) => set({ wind })} />
          <Range
            title="Wind direction · °"
            value={c.bearing}
            max={360}
            on={(bearing) => set({ bearing })}
          />
        </>
      )}
    </div>
  )
}

import { waters } from '@platform/runtime/ocean'
import { rigs, rigDefaults, type RigConfig, type RigKind } from '@platform/runtime/rigConfig'
import { elevation } from '@platform/runtime/land'
export function RigPanel({ level, edit }: Panel) {
  const c = level.vehicle,
    l = level.land!
  const ship = c?.kind === 'ship',
    marine = ship || c?.kind === 'boat'
  const hero = level.entities.find((e) => e.kind === 'hero')!
  const set = (v: Partial<RigConfig>) => edit({ ...level, vehicle: { ...c!, ...v } })
  const floor = elevation(l, hero.x, hero.z)
  function choose(k: RigKind | '') {
    if (!k) {
      edit({ ...level, vehicle: undefined })
      return
    }
    const sea =
      (k === 'boat' || k === 'ship') && !l.sea
        ? {
            height: Math.min(120, Math.max(-60, Math.ceil(floor) + (k === 'ship' ? 7 : 4))),
            swell: 1,
            ocean: k === 'ship' ? waters.ocean : undefined,
          }
        : l.sea
    edit({ ...level, vehicle: rigDefaults(k), land: { ...l, sea } })
  }
  return (
    <section>
      <h3>
        <Car size={16} aria-hidden="true" /> Vehicle Simulation
      </h3>
      <div className="sim-panel">
        <label>
          Vehicle type
          <select value={c?.kind ?? ''} onChange={(e) => choose(e.target.value as RigKind | '')}>
            <option value="">On Foot</option>
            {Object.entries(rigs).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        {c && (
          <>
            <p>
              Spawn position follows the player start.{' '}
              {ship
                ? 'The ship holds throttle when you release engine controls.'
                : marine
                  ? 'The boat spawns on the water surface.'
                  : 'Choose a flat, clear area for spawning.'}
            </p>
            {marine && floor + (ship ? 2.5 : 1) > (l.sea?.height ?? 0) && (
              <b>At least {ship ? '2.5' : '1'} m of water depth is required at spawn.</b>
            )}
            {!marine && (
              <label>
                <input
                  type="checkbox"
                  checked={c.seated}
                  onChange={(e) => set({ seated: e.target.checked })}
                />{' '}
                Start inside vehicle
              </label>
            )}
            <Range title="Heading · °" min={-180} max={180} value={c.yaw} on={(yaw) => set({ yaw })} />
            <Range
              title="Mass · kg"
              min={ship ? 35000 : 650}
              max={ship ? 90000 : 3600}
              step={5}
              value={c.mass}
              on={(mass) => set({ mass })}
            />
            <Range
              title="Engine power · kW"
              min={ship ? 450 : 35}
              max={ship ? 2200 : 300}
              value={c.kw}
              on={(kw) => set({ kw })}
            />
            {c.kind === 'truck' ? (
              <Range
                title="Tire grip"
                min={0.4}
                max={1.6}
                step={0.05}
                value={c.grip}
                on={(grip) => set({ grip })}
              />
            ) : c.kind === 'plane' ? (
              <Range
                title="Wing area · m²"
                min={10}
                max={28}
                step={0.1}
                value={c.area}
                on={(area) => set({ area })}
              />
            ) : (
              <Range
                title="Hull beam · m"
                min={ship ? 4.6 : 1.8}
                max={ship ? 6.4 : 3.2}
                step={0.1}
                value={c.beam}
                on={(beam) => set({ beam })}
              />
            )}
            <button onClick={() => choose(c.kind)}>
              <RotateCcw size={14} aria-hidden="true" /> Reset to Factory Defaults
            </button>
          </>
        )}
      </div>
    </section>
  )
}
