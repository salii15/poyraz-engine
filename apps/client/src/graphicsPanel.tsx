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
        <Aperture /> Graphics
      </h3>
      <label className="prop">
        Quality
        <select
          aria-label="Graphics quality"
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
        {profiles[effective.profile]} · Max {(effective.pixels / 1e6).toFixed(2)} MP
      </p>
      <div className="look-actions">
        <button className="flow-btn" onClick={() => patch(film)}>
          <Sparkles size={14} aria-hidden="true" /> Cinematic Look
        </button>
        <button
          className="restore"
          onClick={() => patch({ ...defaultGraphics, profile: g.profile })}
        >
          <RotateCcw size={14} aria-hidden="true" /> Reset
        </button>
      </div>
      <details>
        <summary>
          <Sun size={14} aria-hidden="true" /> HDRI <small>{environments[g.environment]}</small>
        </summary>
        <label className="prop">
          Environment
          <select
            aria-label="HDRI source"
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
          aria-label="HDRI file"
          onChange={async (ev) => {
            const file = ev.target.files?.[0]
            ev.target.value = ''
            if (!file) return
            report('')
            try {
              const panorama = await importHDR(file)
              if (input.current && latest.current === level)
                edit({ ...level, panorama, graphics: { ...g, environment: 'custom' } })
              else report('Scene changed. Please select the file again.')
            } catch (e) {
              report((e as Error).message)
            }
          }}
        />
        <button className="flow-btn" onClick={() => input.current?.click()}>
          <Upload /> Upload HDRI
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
              <Trash2 size={14} aria-hidden="true" /> Remove HDRI File
            </button>
          </>
        ) : (
          <p>2:1 equirectangular .hdr · Up to 12 MiB</p>
        )}
        {g.environment !== 'scene' && (
          <>
            {toggle('backdrop', 'Show as backdrop')}
            {range('environmentPower', 'Ambient intensity', 0, 3)}
            {range('rotation', 'HDRI rotation', -180, 180, 1)}
          </>
        )}
        {range('exposure', 'Camera exposure', 0.3, 2.5)}
      </details>
      <details>
        <summary>
          <Layers size={14} aria-hidden="true" /> Cascaded Shadows{' '}
          <small>
            {effective.cascades ? effective.cascades + ' × ' + effective.shadowSize : 'Single map'}
          </small>
        </summary>
        {toggle('csm', 'Sun shadows (CSM)')}
        {effective.low ? (
          <p>Eco mode uses a single shadow map.</p>
        ) : (
          <p>Active cascade count and resolution are bounded by the quality profile.</p>
        )}
        {range('cascades', 'Cascade count', 2, 4, 1)}
        {range('shadowRange', 'Shadow distance', 40, 180, 1)}
        <label className="prop">
          Map size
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
          <small>{g.ao ? effective.aoSamples + ' samples' : 'Off'}</small>
        </summary>
        {toggle('ao', 'Contact shadows')}
        {range('aoRadius', 'Sample radius', 0.1, 4)}
        {range('aoStrength', 'Shadow strength', 0, 3)}
      </details>
      <details>
        <summary>
          <Sparkles size={14} aria-hidden="true" /> SSR{' '}
          <small>
            {effective.reflectionSteps
              ? effective.reflectionSteps + ' steps'
              : g.reflections
                ? 'Paused'
                : 'Off'}
          </small>
        </summary>
        {toggle('reflections', 'Screen-space reflections')}
        {effective.low && (
          <p>SSR is disabled in Eco mode. Select Balanced quality to enable reflections.</p>
        )}
        {range('reflectionPower', 'Reflection strength', 0, 1)}
        {range('reach', 'Ray distance', 2, 60, 1)}
      </details>
      <details>
        <summary>
          <CloudFog size={14} aria-hidden="true" /> Volumetric Fog{' '}
          <small>{g.volume ? effective.fogSteps + ' steps' : 'Off'}</small>
        </summary>
        {toggle('volume', 'Volumetric light scattering')}
        <label className="prop">
          Fog color
          <input type="color" value={g.mist} onChange={(e) => patch({ mist: e.target.value })} />
        </label>
        {range('density', 'Fog density', 0, 0.08, 0.001)}
        {range('height', 'Fog height', 1, 40, 1)}
        {range('turbulence', 'Turbulence', 0, 1)}
      </details>
      <details>
        <summary>
          <Sliders size={14} aria-hidden="true" /> Post-Processing{' '}
          <small>{[g.grading, g.bloom, g.smoothing].filter(Boolean).length} active</small>
        </summary>
        <label className="prop">
          Tone mapping
          <select
            value={g.tone}
            onChange={(e) => patch({ tone: e.target.value as Graphics['tone'] })}
          >
            <option value="auto">Auto</option>
            <option value="aces">ACES Filmic</option>
            <option value="agx">AgX</option>
            <option value="neutral">Neutral</option>
          </select>
        </label>
        {toggle('smoothing', 'Anti-aliasing')}
        {toggle('bloom', 'Bloom')}
        {g.bloom && (
          <>
            {range('threshold', 'Brightness threshold', 0.2, 3)}
            {range('bloomPower', 'Bloom intensity', 0, 2)}
          </>
        )}
        {toggle('grading', 'Color grading')}
        {g.grading && (
          <>
            {range('contrast', 'Contrast', 0.5, 1.5)}
            {range('saturation', 'Saturation', 0, 2)}
            {range('warmth', 'Warmth', -1, 1)}
            {range('vignette', 'Vignette', 0, 1)}
            {range('grain', 'Film grain', 0, 0.1, 0.001)}
          </>
        )}
      </details>
    </section>
  )
}
