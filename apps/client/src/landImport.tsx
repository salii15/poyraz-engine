import { useRef, useState } from 'react'
import { Upload, X } from 'lucide-react'
import { terrainChannels } from '@platform/runtime/land'
import type { Level } from '@platform/runtime/format'
import { readHeight } from '@platform/runtime/height'
import { readTexture } from '@platform/runtime/textures'
type Props = { level: Level; edit: (l: Level) => void }
function useImport(level: Level) {
  const [error, report] = useState('')
  const latest = useRef(level)
  latest.current = level
  const run = async (file: File | undefined, load: (file: File) => Promise<() => void>) => {
    if (!file) return
    report('')
    try {
      const apply = await load(file)
      if (level !== latest.current) throw Error('Scene changed. Please select the file again.')
      apply()
    } catch (e) {
      report((e as Error).message)
    }
  }
  return { run, error }
}
export function HeightImport({ level, edit }: Props) {
  const { run, error } = useImport(level)
  const land = level.land!,
    map = land.heightmap
  const set = (heightmap: typeof map) => edit({ ...level, land: { ...land, heightmap } })
  return (
    <details className="terrain-import">
      <summary>Heightmap {map ? '· ' + map.width + ' px' : ''}</summary>
      <label className="map-load">
        <Upload />
        Upload Heightmap
        <input
          hidden
          type="file"
          aria-label="Heightmap file"
          accept=".raw,.r16,.jpg,.jpeg,.png,.webp"
          onChange={(e) => {
            void run(e.target.files?.[0], async (file) => {
              const h = await readHeight(file)
              return () => set(h)
            })
            e.target.value = ''
          }}
        />
      </label>
      <p>PNG, JPG, WebP, or square RAW16 LE · Up to 2048 px. Brush sculpts are preserved.</p>
      {error && <p role="alert">{error}</p>}
      {map && (
        <>
          <p>
            {map.name} · {map.width} × {map.height}
          </p>
          {(['amplitude', 'offset'] as const).map((k) => (
            <label key={k} className="land-slider">
              {k === 'amplitude' ? 'Height range' : 'Base elevation'}
              <output>{Number(map[k].toFixed(2))} m</output>
              <input
                type="range"
                min={k === 'offset' ? -60 : 0}
                max={k === 'offset' ? 60 : 120}
                step={0.5}
                value={map[k]}
                onChange={(e) => set({ ...map, [k]: e.target.valueAsNumber })}
              />
            </label>
          ))}
          <label className="prop">
            Flip vertically
            <input
              type="checkbox"
              className="switch"
              checked={map.flip}
              onChange={() => set({ ...map, flip: !map.flip })}
            />
          </label>
          <button className="new-seed" onClick={() => set(undefined)}>
            Remove Heightmap
          </button>
        </>
      )}
    </details>
  )
}
type Channel = keyof typeof terrainChannels
export function LayerImports({ level, edit, index }: Props & { index: number }) {
  const land = level.land!,
    layer = land.layers[index]!
  const { run, error } = useImport(level)
  const set = (key: Channel, image?: Awaited<ReturnType<typeof readTexture>>) => {
    const textures = level.textures ?? []
    const maps = { ...layer.maps }
    if (image) maps[key] = image.id
    else delete maps[key]
    const next = { ...layer, maps }
    if (image && key === 'albedo') next.color = '#ffffff'
    if (image && (key === 'orm' || key === 'rough')) next.roughness = 1
    edit({
      ...level,
      textures: image && !textures.some((t) => t.id === image.id) ? [...textures, image] : textures,
      land: { ...land, layers: land.layers.map((l, i) => (i === index ? next : l)) },
    })
  }
  return (
    <div className="soil-uploads">
      {(Object.keys(terrainChannels) as Channel[]).map((k) => {
        const source = level.textures?.find((t) => t.id === layer.maps?.[k])
        const name = terrainChannels[k]
        return (
          <div key={k}>
            <label title={source?.name ?? name}>
              <input
                hidden
                type="file"
                aria-label={'Upload terrain ' + name}
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  void run(e.target.files?.[0], async (file) => {
                    const tex = await readTexture(file)
                    return () => set(k, tex)
                  })
                  e.target.value = ''
                }}
              />
              {source ? (
                <img src={'data:image/png;base64,' + source.data} alt={source.name} />
              ) : (
                <Upload />
              )}
              {name}
            </label>
            {source && (
              <button aria-label={'Remove terrain ' + name} onClick={() => set(k)}>
                <X />
              </button>
            )}
          </div>
        )
      })}
      {error && <p role="alert">{error}</p>}
      <p>ORM packs AO, roughness, and metalness. Individual maps override their matching channel.</p>
    </div>
  )
}
