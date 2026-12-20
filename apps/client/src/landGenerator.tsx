import { useEffect, useRef, useState } from 'react'
import { MountainSnow, Dices } from 'lucide-react'
import { recipe, forms, type Recipe, applyRelief, type generate } from '@platform/runtime/erosion'
import type { Land } from '@platform/runtime/land'

type Result = ReturnType<typeof generate>
function ReliefPreview({ result, size }: { result: Result; size: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const { field: f, map, min, max } = result
    const ctx = canvas.current!.getContext('2d')!,
      image = ctx.createImageData(256, 256)
    const n = map.width,
      step = size / (n - 1)
    for (let v = 0; v < 256; v++)
      for (let u = 0; u < 256; u++) {
        const at = (i: number) =>
          Math.min(n - 2, Math.max(1, Math.round(((i + 0.5) / 256) * (n - 1))))
        const i = at(v) * n + at(u),
          h = f[i]!,
          t = (h - min) / (max - min || 1)
        const x = (f[i - 1]! - f[i + 1]!) / (2 * step),
          z = (f[i - n]! - f[i + n]!) / (2 * step)
        const light = Math.max(
          0.25,
          Math.min(1.6, 0.62 + (0.55 - 0.72 * x - 0.58 * z) / Math.hypot(x, 1, z)),
        )
        const ice = Math.pow(t, 3),
          k = (v * 256 + u) * 4
        image.data[k] = (49 + 112 * t + 71 * ice) * light
        image.data[k + 1] = (91 + 44 * t + 96 * ice) * light
        image.data[k + 2] = (78 + 29 * t + 129 * ice) * light
        image.data[k + 3] = 255
      }
    ctx.putImageData(image, 0, 0)
  }, [result, size])
  return (
    <>
      <canvas ref={canvas} width={256} height={256} aria-label="Relief preview" />
      <p>
        {result.min.toFixed(1)} – {result.max.toFixed(1)} m ·{' '}
        {(size / (result.map.width - 1)).toFixed(2)} m / sample
      </p>
    </>
  )
}
export function LandGenerator({ land, save }: { land: Land; save: (l: Land) => void }) {
  const [settings, set] = useState<Recipe>({ ...recipe, resolution: land.size === 256 ? 257 : 513 })
  const [result, show] = useState<Result>()
  const [busy, work] = useState(false)
  const [error, report] = useState('')
  const [refit, align] = useState(true)
  const current = useRef<Worker | null>(null)
  function cancel() {
    current.current?.terminate()
    current.current = null
    work(false)
  }
  useEffect(() => {
    cancel()
    show(undefined)
    report('')
    return () => current.current?.terminate()
  }, [land, settings])
  function run() {
    cancel()
    work(true)
    report('')
    show(undefined)
    const worker = new Worker(new URL('./landWorker.ts', import.meta.url), { type: 'module' })
    current.current = worker
    worker.onmessage = ({ data }) => {
      if (worker !== current.current) return
      cancel()
      if (data.error) report(data.error)
      else show(data)
    }
    worker.onerror = () => {
      if (worker === current.current) {
        cancel()
        report('Failed to compute preview.')
      }
    }
    worker.postMessage({ settings, land: settings.form === 'current' ? land : { size: land.size } })
  }
  const slider = (
    k: Exclude<keyof Recipe, 'resolution' | 'form' | 'seed'>,
    label: string,
    min: number,
    max: number,
    step = 1,
    unit = '',
  ) => (
    <label className="land-slider">
      {label}
      <output>
        {settings[k]}
        {unit}
      </output>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={settings[k]}
        onChange={(e) => set({ ...settings, [k]: e.target.valueAsNumber })}
      />
    </label>
  )
  return (
    <details className="biome-panel terrain-lab">
      <summary>
        <MountainSnow /> Terrain Generation & Erosion
      </summary>
      <label className="prop">
        Landform
        <select
          aria-label="Landform"
          value={settings.form}
          onChange={(e) => set({ ...settings, form: e.target.value as Recipe['form'] })}
        >
          {Object.entries(forms).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label className="prop">
        Resolution
        <select
          value={settings.resolution}
          onChange={(e) =>
            set({ ...settings, resolution: Number(e.target.value) as Recipe['resolution'] })
          }
        >
          {[257, 513, 1025].map((n) => (
            <option key={n} value={n}>
              {n} × {n}
            </option>
          ))}
        </select>
      </label>
      <div className="terrain-seed">
        Seed
        <input
          type="number"
          aria-label="Generation seed"
          min={1}
          max={99999}
          value={settings.seed}
          onChange={(e) =>
            set({
              ...settings,
              seed: Math.max(1, Math.min(99999, Math.trunc(Number(e.target.value)))),
            })
          }
        />
        <button
          title="Random seed"
          onClick={() => set({ ...settings, seed: 1 + Math.floor(Math.random() * 99999) })}
        >
          <Dices />
        </button>
      </div>
      {settings.form !== 'current' && (
        <>
          {slider('span', 'Ridge spacing', 32, 280, 1, ' m')}
          {slider('peak', 'Relief height', 4, 100, 1, ' m')}
          {slider('detail', 'Roughness', 0.22, 0.72, 0.01)}
        </>
      )}
      <h4>Erosion</h4>
      {slider('rain', 'Hydraulic erosion', 0, 100, 1, '%')}
      {slider('thermal', 'Thermal passes', 0, 35)}
      {slider('angle', 'Talus angle', 12, 55, 1, '°')}
      {land.paths.length > 0 && (
        <label className="prop">
          Snap splines to ground
          <input
            className="switch"
            type="checkbox"
            checked={refit}
            onChange={() => align(!refit)}
          />
        </label>
      )}
      <p>
        {settings.form === 'current'
          ? 'Sculpted heights are resampled to the selected resolution.'
          : 'A new base replaces previous elevation and brush sculpts.'}{' '}
        Paint layers and scatter masks are preserved.
      </p>
      {error && <p role="alert">{error}</p>}
      {result ? (
        <>
          <ReliefPreview result={result} size={land.size} />
          <button className="primary" onClick={() => save(applyRelief(land, result.map, refit))}>
            Apply to Terrain
          </button>
        </>
      ) : (
        <button className="new-seed" onClick={busy ? cancel : run}>
          {busy ? 'Computing · Cancel' : 'Preview Relief'}
        </button>
      )}
    </details>
  )
}
