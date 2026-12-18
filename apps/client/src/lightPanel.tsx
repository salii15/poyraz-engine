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
      else report('Sahne değişti. Yeniden hesapla.')
    } catch (err) {
      report((err as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="ground-light">
      <h3>
        <SunMedium /> Zemin lightmap
      </h3>
      <p>
        Sabit nesnelerin güneş gölgesini ve temas kararmasını zemine kaydet. Hareketli nesneler
        canlı gölge kullanır.
      </p>
      <label className="prop">
        <span>Çözünürlük</span>
        <select
          aria-label="Lightmap çözünürlüğü"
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
        {busy ? 'Hesaplanıyor…' : map ? 'Yeniden hesapla' : 'Lightmap üret'}
      </button>
      {error && <p role="alert">{error}</p>}
      {map && (
        <>
          <div className="pz-bake">
            <img alt="Zemin ışık haritası" src={'data:image/png;base64,' + map.data} />
            <span>
              {map.count} sabit nesne
              <br />
              {Math.ceil((map.data.length * 0.75) / 1024)} KiB
              <a href={'data:image/png;base64,' + map.data} download="Poyraz-Ground.png">
                <Download size={14} /> PNG indir
              </a>
            </span>
          </div>
          {stale ? (
            <p role="alert">Sahne değişti. Harita yeniden hesaplanana kadar canlı gölgeler açık.</p>
          ) : (
            <>
              <label className="prop">
                Haritayı kullan
                <input
                  type="checkbox"
                  className="switch"
                  checked={map.enabled}
                  onChange={() => edit({ ...level, bake: { ...map, enabled: !map.enabled } })}
                />
              </label>
              <label className="surface-control">
                <span>Gölge yoğunluğu</span>
                <output>{map.strength.toFixed(2)}</output>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={map.strength}
                  aria-label="Gölge yoğunluğu"
                  onChange={(ev) =>
                    edit({ ...level, bake: { ...map, strength: Number(ev.target.value) } })
                  }
                />
              </label>
            </>
          )}
          <button className="restore" onClick={() => edit({ ...level, bake: undefined })}>
            Haritayı sil
          </button>
        </>
      )}
    </section>
  )
}
