import { useState, useRef } from 'react'
import { Aperture, Upload } from 'lucide-react'
import type { Level } from '@platform/runtime/format'
import {
  defaultGraphics,
  profiles,
  environments,
  budget,
  type Graphics,
} from '@platform/runtime/graphics'
import { importHDR } from '@platform/runtime/panorama'
import './graphics.css'

export function GraphicsPanel({ level, edit }: { level: Level; edit: (p: Level) => void }) {
  const [error, report] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const latest = useRef(level)
  latest.current = level
  const g = level.graphics ?? defaultGraphics
  const mobile = matchMedia('(pointer: coarse)').matches
  const effective = budget(g, mobile)
  const patch = (changes: Partial<Graphics>) => edit({ ...level, graphics: { ...g, ...changes } })
  const range = (key: keyof Graphics, label: string, min: number, max: number, step = 0.01) => {
    const n = Number(g[key])
    return (
      <label className="surface-control">
        <span>{label}</span>
        <output>{n.toFixed(step === 1 ? 0 : 2)}</output>
        <input
          type="range"
          aria-label={label}
          min={min}
          max={max}
          step={step}
          value={n}
          onChange={(e) => patch({ [key]: Number(e.target.value) })}
        />
      </label>
    )
  }
  const toggle = (key: keyof Graphics, label: string) => (
    <label className="prop">
      {label}
      <input
        type="checkbox"
        className="switch"
        checked={!!g[key]}
        onChange={() => patch({ [key]: !g[key] })}
      />
    </label>
  )
  return (
    <section className="render-tools">
      <h3>
        <Aperture /> Grafikler
      </h3>
      <label className="prop">
        Kalite
        <select
          aria-label="Grafik kalitesi"
          value={g.profile}
          onChange={(e) => patch({ profile: e.target.value as Graphics['profile'] })}
        >
          {Object.entries(profiles).map(([key, title]) => (
            <option key={key} value={key}>
              {title}
            </option>
          ))}
        </select>
      </label>
      <p>
        {profiles[effective.profile]} · En fazla {(effective.pixels / 1e6).toFixed(2)} MP
      </p>
      <details>
        <summary>
          HDRI <small>{environments[g.environment]}</small>
        </summary>
        <label className="prop">
          Ortam
          <select
            aria-label="HDRI kaynağı"
            value={g.environment}
            onChange={(e) => patch({ environment: e.target.value as Graphics['environment'] })}
          >
            {Object.entries(environments).map(([key, title]) => (
              <option key={key} value={key} disabled={key === 'custom' && !level.panorama}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <input
          type="file"
          hidden
          ref={input}
          accept=".hdr"
          aria-label="HDRI dosyası"
          onChange={async (ev) => {
            const file = ev.target.files?.[0]
            ev.target.value = ''
            if (!file) return
            report('')
            try {
              const panorama = await importHDR(file)
              if (input.current && latest.current === level)
                edit({ ...level, panorama, graphics: { ...g, environment: 'custom' } })
              else report('Sahne değişti. Dosyayı yeniden seçin.')
            } catch (e) {
              report((e as Error).message)
            }
          }}
        />
        <button className="flow-btn" onClick={() => input.current?.click()}>
          <Upload /> HDRI yükle
        </button>
        {error && <p role="alert">{error}</p>}
        {level.panorama ? (
          <>
            <p>
              {level.panorama.name} · {level.panorama.width} px
            </p>
            <button
              className="restore"
              onClick={() =>
                edit({ ...level, panorama: undefined, graphics: { ...g, environment: 'scene' } })
              }
            >
              HDRI dosyasını kaldır
            </button>
          </>
        ) : (
          <p>2:1 panoramik .hdr · En fazla 12 MiB</p>
        )}
        {g.environment !== 'scene' && (
          <>
            {toggle('backdrop', 'Arka planda göster')}
            {range('environmentPower', 'Çevre ışığı', 0, 3)}
            {range('rotation', 'HDRI açısı', -180, 180, 1)}
          </>
        )}
        {range('exposure', 'Kamera pozlaması', 0.3, 2.5)}
      </details>
    </section>
  )
}
