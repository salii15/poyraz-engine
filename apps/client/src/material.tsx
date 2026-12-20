import { useState, useRef } from 'react'
import { readTexture } from '@platform/runtime/textures'
import {
  shaders,
  channels,
  type Channel,
  type Level,
  type Bitmap,
  type Entity,
  type Surface,
} from '@platform/runtime/format'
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
  Matte: matte,
  Metal: { ...matte, metalness: 0.95, roughness: 0.19 },
  Glossy: { ...matte, metalness: 0.17, roughness: 0.12 },
  Crystal: { ...matte, metalness: 0.4, roughness: 0.08, opacity: 0.53 },
  Neon: { ...matte, intensity: 1.55, roughness: 0.28 },
}
const titles: Record<Channel, string> = {
  albedo: 'Albedo',
  normal: 'Normal',
  rough: 'Rough',
  metal: 'Metal',
  ao: 'AO',
  orm: 'ORM',
  emissive: 'Emissive',
  light: 'Lightmap',
}
export function MaterialEditor({
  standalone,
  library,
  e,
  set,
  level,
  edit,
}: {
  standalone?: boolean
  library?: { id: string; name: string; ref: string }[]
  e: Entity
  set: (e: Entity) => void
  level: Level
  edit: (l: Level) => void
}) {
  const [notice, report] = useState('')
  const [channel, pick] = useState<Channel>('albedo')
  const live = useRef({ level, e, edit })
  live.current = { level, e, edit }
  const model = level.models?.find((m) => m.id === e.model)
  function assign(ch: Channel, t?: Bitmap) {
    const { level, e, edit } = live.current
    const s = e.material ?? matte
    const maps = { ...s.maps }
    if (t) maps[ch] = t.id
    else delete maps[ch]
    const material = { ...s, maps }
    if (t) {
      if (ch === 'metal' || ch === 'orm') material.metalness = 1
      if (ch === 'rough' || ch === 'orm') material.roughness = 1
      if (ch === 'emissive') {
        material.emission = '#ffffff'
        material.intensity = 1
      }
    }
    const images = level.textures ?? []
    const textures = t && !images.some((i) => i.id === t.id) ? [...images, t] : images
    edit({
      ...level,
      textures,
      entities: level.entities.map((o) => (o.id === e.id ? { ...o, material } : o)),
    })
  }
  const s = e.material ?? matte
  const patch = (v: Partial<Surface>) => set({ ...e, material: { ...s, ...v } })
  const values = { repeat: 1, detail: 0.8, wet: 0, normalPower: 1, lightPower: 1, aoPower: 1, ...s }
  const slider = (
    key:
      | 'metalness'
      | 'roughness'
      | 'intensity'
      | 'opacity'
      | 'repeat'
      | 'detail'
      | 'wet'
      | 'normalPower'
      | 'lightPower'
      | 'aoPower',
    label: string,
    max = 1,
  ) => (
    <label className="surface-control">
      <span>{label}</span>
      <output>{values[key].toFixed(2)}</output>
      <input
        aria-label={label}
        type="range"
        min={key === 'opacity' ? 0.05 : key === 'repeat' ? 0.25 : 0}
        max={max}
        step=".01"
        value={values[key]}
        onChange={(ev) => patch({ [key]: Number(ev.target.value) })}
      />
    </label>
  )
  return (
    <details className="material-editor" open={standalone || undefined} key={e.id}>
      <summary>
        Material <small>{e.material ? 'Custom' : 'Default'}</small>
      </summary>
      <div className="surfaces">
        {Object.entries(presets).map(([name, value]) => (
          <button
            key={name}
            onClick={() => patch({ ...value, shader: 'standard', wet: 0 })}
            aria-pressed={JSON.stringify(value) === JSON.stringify(e.material)}
          >
            <i />
            {name}
          </button>
        ))}
      </div>
      <label className="prop">
        <span>Shader</span>
        <select
          aria-label="Shader"
          value={s.shader ?? 'standard'}
          onChange={(ev) => {
            const shader = ev.target.value as keyof typeof shaders
            const [metalness, roughness, wet] = {
              standard: [0, 0.86, 0],
              concrete: [0, 0.9, 0],
              brushed: [1, 0.38, 0],
              basalt: [0, 0.81, 0],
              asphalt: [0, 0.81, 0.2],
            }[shader] as [number, number, number]
            patch({ shader, metalness, roughness, wet })
          }}
        >
          {Object.entries(shaders).map(([k, name]) => (
            <option key={k} value={k}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {s.shader && s.shader !== 'standard' && slider('detail', 'Surface detail')}
      {slider('repeat', 'Texture tiling', 16)}
      {slider('wet', 'Wetness')}
      {slider('metalness', 'Metalness')}
      {slider('roughness', 'Roughness')}
      {slider('opacity', 'Opacity')}
      <label className="prop">
        <span>Emissive color</span>
        <div className="color">
          <input
            type="color"
            aria-label="Emissive color"
            value={s.emission}
            onChange={(ev) => patch({ emission: ev.target.value })}
          />
          {s.emission.toUpperCase()}
        </div>
      </label>
      {slider('intensity', 'Emissive intensity', 4)}
      <label className="prop">
        Flat color
        <input
          type="checkbox"
          checked={s.solid}
          className="switch"
          onChange={() => patch({ solid: !s.solid })}
        />
      </label>
      <label className="prop">
        Wireframe
        <input
          type="checkbox"
          checked={s.wire}
          className="switch"
          onChange={() => patch({ wire: !s.wire })}
        />
      </label>
      <h4>PBR Maps</h4>
      {!!library?.length && (
        <div className="library-textures">
          <select
            aria-label="Texture channel"
            value={channel}
            onChange={(ev) => pick(ev.target.value as Channel)}
          >
            {channels.map((ch) => (
              <option key={ch} value={ch}>
                {titles[ch]}
              </option>
            ))}
          </select>
          <select
            aria-label="Choose texture from content"
            value=""
            onChange={(ev) => {
              const source = level.textures?.find((t) => t.id === ev.target.value)
              if (source) assign(channel, source)
            }}
          >
            <option value="" disabled>
              Pick texture from content
            </option>
            {library.map((item) => (
              <option key={item.id} value={item.ref}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="pz-channels">
        {channels.map((ch) => {
          const t = level.textures?.find((t) => t.id === s.maps?.[ch])
          return (
            <div key={ch}>
              <label title={t?.name ?? 'Upload ' + titles[ch]}>
                {t ? <img alt="" src={'data:image/png;base64,' + t.data} /> : <b>+</b>}
                {titles[ch]}
                <input
                  type="file"
                  accept="image/png,image/webp,image/jpeg"
                  aria-label={'Upload ' + titles[ch]}
                  onChange={async (ev) => {
                    const input = ev.currentTarget
                    const file = input.files?.[0]
                    input.value = ''
                    if (!file) return
                    report('')
                    try {
                      const image = await readTexture(file)
                      if (input.isConnected) assign(ch, image)
                    } catch (error) {
                      report((error as Error).message)
                    }
                  }}
                />
              </label>
              {t && (
                <button aria-label={'Remove ' + titles[ch]} onClick={() => assign(ch)}>
                  ×
                </button>
              )}
            </div>
          )
        })}
      </div>
      {notice && <p role="alert">{notice}</p>}
      <p>
        PNG, JPG, WebP · 2048 px. ORM channels map to AO, roughness, and metalness. Individual maps
        take priority.
      </p>
      {s.maps?.normal && slider('normalPower', 'Normal strength', 3)}
      {(s.maps?.orm || s.maps?.ao) && slider('aoPower', 'AO strength')}
      {s.maps?.light && (
        <>
          <label className="prop">
            Lightmap UV
            <select
              aria-label="Lightmap UV"
              value={s.lightUV ?? 0}
              onChange={(ev) => patch({ lightUV: ev.target.value === '1' ? 1 : 0 })}
            >
              <option value="0">UV0</option>
              <option disabled={!model?.uv1} value="1">
                UV1
              </option>
            </select>
          </label>
          {slider('lightPower', 'Lightmap intensity', 6)}
          <p>Use linear lighting data and non-overlapping UV islands.</p>
        </>
      )}
      <button
        className="restore"
        disabled={!e.material}
        onClick={() => set({ ...e, material: undefined })}
      >
        <RotateCcw />
        Reset Material
      </button>
    </details>
  )
}
