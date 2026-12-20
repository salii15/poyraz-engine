import { useState, useRef } from 'react'
import {
  Aperture,
  CloudFog,
  Contrast,
  Layers,
  RotateCcw,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react'
import type { Level } from '@platform/runtime/format'
import {
  defaultGraphics,
  profiles,
  film,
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
        <output>{n.toFixed(step === 1 ? 0 : step < 0.01 ? 3 : 2)}</output>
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
      <div className="look-actions">
        <button className="flow-btn" onClick={() => patch(film)}>
          <Sparkles size={14} aria-hidden="true" /> Sinematik görünüm
        </button>
        <button
          className="restore"
          onClick={() => patch({ ...defaultGraphics, profile: g.profile })}
        >
          <RotateCcw size={14} aria-hidden="true" /> Sıfırla
        </button>
      </div>
      <details>
        <summary>
          <Sun size={14} aria-hidden="true" /> HDRI <small>{environments[g.environment]}</small>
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
              <Trash2 size={14} aria-hidden="true" /> HDRI dosyasını kaldır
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
      <details>
        <summary>
          <Layers size={14} aria-hidden="true" /> Kademeli gölgeler{' '}
          <small>
            {effective.cascades ? effective.cascades + ' × ' + effective.shadowSize : 'Tek harita'}
          </small>
        </summary>
        {toggle('csm', 'Güneş gölgeleri (CSM)')}
        {effective.low ? (
          <p>Tasarruf modunda tek gölge haritası kullanılır.</p>
        ) : (
          <p>Etkin kademe sayısı ve çözünürlük kalite profiline göre sınırlanır.</p>
        )}
        {range('cascades', 'Kademe sayısı', 2, 4, 1)}
        {range('shadowRange', 'Gölge mesafesi', 40, 180, 1)}
        <label className="prop">
          Harita boyutu
          <select
            value={g.shadowSize}
            onChange={(e) =>
              patch({ shadowSize: Number(e.target.value) as Graphics['shadowSize'] })
            }
          >
            {[512, 1024, 2048].map((n) => (
              <option key={n} value={n}>
                {n} px
              </option>
            ))}
          </select>
        </label>
      </details>
      <details>
        <summary>
          <Contrast size={14} aria-hidden="true" /> SSAO{' '}
          <small>{g.ao ? effective.aoSamples + ' örnek' : 'Kapalı'}</small>
        </summary>
        {toggle('ao', 'Temas gölgeleri')}
        {range('aoRadius', 'Örnekleme yarıçapı', 0.1, 4)}
        {range('aoStrength', 'Gölge yoğunluğu', 0, 3)}
      </details>
      <details>
        <summary>
          <Sparkles size={14} aria-hidden="true" /> SSR{' '}
          <small>
            {effective.reflectionSteps
              ? effective.reflectionSteps + ' adım'
              : g.reflections
                ? 'Askıda'
                : 'Kapalı'}
          </small>
        </summary>
        {toggle('reflections', 'Ekran yansımaları')}
        {effective.low && (
          <p>Tasarruf modunda SSR devre dışı. Yansımalar için Dengeli kaliteyi seçin.</p>
        )}
        {range('reflectionPower', 'Yansıma gücü', 0, 1)}
        {range('reach', 'Işın mesafesi', 2, 60, 1)}
      </details>
      <details>
        <summary>
          <CloudFog size={14} aria-hidden="true" /> Volumetrik sis{' '}
          <small>{g.volume ? effective.fogSteps + ' adım' : 'Kapalı'}</small>
        </summary>
        {toggle('volume', 'Hacimsel ışık saçılımı')}
        <label className="prop">
          Sis rengi
          <input type="color" value={g.mist} onChange={(e) => patch({ mist: e.target.value })} />
        </label>
        {range('density', 'Sis yoğunluğu', 0, 0.08, 0.001)}
        {range('height', 'Sis yüksekliği', 1, 40, 1)}
        {range('turbulence', 'Türbülans', 0, 1)}
      </details>
      <details>
        <summary>
          <Sliders size={14} aria-hidden="true" /> Post-processing{' '}
          <small>{[g.grading, g.bloom, g.smoothing].filter(Boolean).length} etkin</small>
        </summary>
        <label className="prop">
          Ton eşleme
          <select
            value={g.tone}
            onChange={(e) => patch({ tone: e.target.value as Graphics['tone'] })}
          >
            <option value="auto">Otomatik</option>
            <option value="aces">ACES Filmic</option>
            <option value="agx">AgX</option>
            <option value="neutral">Neutral</option>
          </select>
        </label>
        {toggle('smoothing', 'Kenar yumuşatma')}
        {toggle('bloom', 'Bloom')}
        {g.bloom && (
          <>
            {range('threshold', 'Parlaklık eşiği', 0.2, 3)}
            {range('bloomPower', 'Işıma gücü', 0, 2)}
          </>
        )}
        {toggle('grading', 'Renk düzenleme')}
        {g.grading && (
          <>
            {range('contrast', 'Kontrast', 0.5, 1.5)}
            {range('saturation', 'Doygunluk', 0, 2)}
            {range('warmth', 'Sıcaklık', -1, 1)}
            {range('vignette', 'Köşe karartma', 0, 1)}
            {range('grain', 'Film greni', 0, 0.1, 0.001)}
          </>
        )}
      </details>
    </section>
  )
}
