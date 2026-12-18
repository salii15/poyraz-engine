import type { Entity, Surface } from '@platform/runtime/format'
import { RotateCcw } from 'lucide-react'
import './material.css'

const matte: Surface = {
  metalness: 0,
  roughness: 0.86,
  emission: '#b18eff',
  intensity: 0,
  opacity: 1,
  solid: false,
  wire: false,
}
const presets: Record<string, Surface> = {
  Mat: matte,
  Metal: { ...matte, metalness: 0.95, roughness: 0.19 },
  Parlak: { ...matte, metalness: 0.17, roughness: 0.12 },
  Kristal: { ...matte, metalness: 0.4, roughness: 0.08, opacity: 0.53 },
  Neon: { ...matte, intensity: 1.55, roughness: 0.28 },
}
export function MaterialEditor({ e, set }: { e: Entity; set: (e: Entity) => void }) {
  const s = e.material ?? matte
  const patch = (v: Partial<Surface>) => set({ ...e, material: { ...s, ...v } })
  const slider = (
    key: 'metalness' | 'roughness' | 'intensity' | 'opacity',
    label: string,
    max = 1,
  ) => (
    <label className="surface-control">
      <span>{label}</span>
      <output>{s[key].toFixed(2)}</output>
      <input
        aria-label={label}
        type="range"
        min={key === 'opacity' ? 0.05 : 0}
        max={max}
        step=".01"
        value={s[key]}
        onChange={(ev) => patch({ [key]: Number(ev.target.value) })}
      />
    </label>
  )
  return (
    <details className="material-editor" key={e.id}>
      <summary>
        Materyal <small>{e.material ? 'Özel' : 'Orijinal'}</small>
      </summary>
      <div className="surfaces">
        {Object.entries(presets).map(([name, value]) => (
          <button
            key={name}
            onClick={() => set({ ...e, material: value })}
            aria-pressed={JSON.stringify(value) === JSON.stringify(e.material)}
          >
            <i />
            {name}
          </button>
        ))}
      </div>
      {slider('metalness', 'Metaliklik')}
      {slider('roughness', 'Pürüzlülük')}
      {slider('opacity', 'Opaklık')}
      <label className="prop">
        <span>Işıma rengi</span>
        <div className="color">
          <input
            type="color"
            aria-label="Işıma rengi"
            value={s.emission}
            onChange={(ev) => patch({ emission: ev.target.value })}
          />
          {s.emission.toUpperCase()}
        </div>
      </label>
      {slider('intensity', 'Işıma gücü', 4)}
      <label className="prop">
        Tek renk
        <input
          type="checkbox"
          checked={s.solid}
          className="switch"
          onChange={() => patch({ solid: !s.solid })}
        />
      </label>
      <label className="prop">
        Tel kafes
        <input
          type="checkbox"
          checked={s.wire}
          className="switch"
          onChange={() => patch({ wire: !s.wire })}
        />
      </label>
      <button
        className="restore"
        disabled={!e.material}
        onClick={() => set({ ...e, material: undefined })}
      >
        <RotateCcw />
        Materyali sıfırla
      </button>
    </details>
  )
}
