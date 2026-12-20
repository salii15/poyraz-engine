import { useState } from 'react'
import { SunMedium, Download } from 'lucide-react'
import { lightingKey } from '@platform/runtime/lighting'
import type { Level } from '@platform/runtime/format'
import type { World } from '@platform/runtime/world'
type Bake = NonNullable<Level['bake']>
export function LightPanel({
  level,
  edit,
  instance,
}: {
  level: Level
  edit: (level: Level) => void
  instance: { current: World | null }
}) {
  const map = level.bake
  const [size, resolution] = useState<Bake['resolution']>(map?.resolution ?? 512)
  const [busy, setBusy] = useState(false)
  const [error, report] = useState('')
  const stale = map && map.key !== lightingKey(level)
  async function bake() {
    const w = instance.current
    if (!w) return
    report('')
    setBusy(true)
    try {
      const result = await w.bake(size)
      if (instance.current === w && w.level === level) edit({ ...level, bake: result })
      else report('Scene changed. Please bake again.')
    } catch (err) {
      report((err as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="ground-light">
      <h3>
        <SunMedium /> Ground Lightmap
      </h3>
      <p>
        Bake sun shadows and contact darkening from static objects onto the ground. Dynamic objects
        continue using real-time shadows.
      </p>
      <label className="prop">
        <span>Resolution</span>
        <select
          aria-label="Lightmap resolution"
          value={size}
          onChange={(ev) => resolution(Number(ev.target.value) as Bake['resolution'])}
        >
          {[256, 512, 1024].map((n) => (
            <option key={n} value={n}>
              {level.coast ? Math.max(128, n / 4) : n} × {n}
            </option>
          ))}
        </select>
      </label>
      <button className="flow-btn" disabled={busy} onClick={bake}>
        <SunMedium />
        {busy ? 'Baking…' : map ? 'Rebake' : 'Bake Lightmap'}
      </button>
      {error && <p role="alert">{error}</p>}
      {map && (
        <>
          <div className="pz-bake">
            <img alt="Ground lightmap" src={'data:image/png;base64,' + map.data} />
            <span>
              {map.count} static {map.count === 1 ? 'object' : 'objects'}
              <br />
              {Math.ceil((map.data.length * 0.75) / 1024)} KiB
              <a href={'data:image/png;base64,' + map.data} download="Poyraz-Ground.png">
                <Download size={14} /> Download PNG
              </a>
            </span>
          </div>
          {stale ? (
            <p role="alert">Scene changed. Live shadows are active until the lightmap is rebaked.</p>
          ) : (
            <>
              <label className="prop">
                Use lightmap
                <input
                  type="checkbox"
                  className="switch"
                  checked={map.enabled}
                  onChange={() => edit({ ...level, bake: { ...map, enabled: !map.enabled } })}
                />
              </label>
              <label className="surface-control">
                <span>Shadow intensity</span>
                <output>{map.strength.toFixed(2)}</output>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={map.strength}
                  aria-label="Shadow intensity"
                  onChange={(ev) =>
                    edit({ ...level, bake: { ...map, strength: Number(ev.target.value) } })
                  }
                />
              </label>
            </>
          )}
          <button className="restore" onClick={() => edit({ ...level, bake: undefined })}>
            Clear Lightmap
          </button>
        </>
      )}
    </section>
  )
}
