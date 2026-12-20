import { waters } from '@platform/runtime/ocean'
import { LandGenerator } from './landGenerator'
import { PathPanel } from './pathPanel'
import {
  Spline,
  Trees,
  Sprout,
  Scissors,
  Paintbrush,
  Eraser,
  ArrowUp,
  ArrowDown,
  Waves,
  Minus,
  Undo2,
  Hand,
  Orbit,
  Mountain,
} from 'lucide-react'
import type { Level } from '@platform/runtime/format'
import { useEffect, useRef } from 'react'
import { soilPixels } from '@platform/runtime/landMaterial'
import { defaultGraphics } from '@platform/runtime/graphics'
import { alpineLook, soilNames, type Land } from '@platform/runtime/land'
import { tools, type Brush } from '@platform/runtime/brush'
import { HeightImport, LayerImports } from './landImport'
import './land.css'

function Swatch({
  index,
  layer,
  level,
}: {
  index: number
  layer: Land['layers'][number]
  level: Level
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    const data = soilPixels(),
      image = ctx.createImageData(104, 64)
    const rgb = parseInt(layer.color.slice(1), 16)
    const read = (x: number, y: number) => data[((x & 255) + 256 * (y & 255)) * 4 + index]! / 255
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 104; x++) {
        const u = Math.floor(x * layer.repeat),
          v = Math.floor(y * layer.repeat),
          k = 4 * (x + 104 * y)
        const light =
          1 +
          (read(u, v) - 0.5) * 0.5 +
          layer.relief * (read(u - 1, v - 1) - read(u + 1, v + 1)) * 0.95
        image.data[k] = (rgb >> 16) * light
        image.data[k + 1] = ((rgb >> 8) & 255) * light
        image.data[k + 2] = (rgb & 255) * light
        image.data[k + 3] = 255
      }
    ctx.putImageData(image, 0, 0)
  }, [layer, index])
  const albedo = level.textures?.find((t) => t.id === layer.maps?.albedo)
  if (albedo)
    return (
      <img
        alt=""
        src={'data:image/png;base64,' + albedo.data}
        style={{ width: '100%', height: 36, objectFit: 'cover' }}
      />
    )
  return <canvas ref={ref} aria-hidden="true" width={104} height={64} />
}
export type LandTools = { brush: Brush; apply: (brush: Brush) => void }
const icons = {
  path: Spline,
  clear: Scissors,
  grow: Sprout,
  paint: Paintbrush,
  erase: Eraser,
  raise: ArrowUp,
  lower: ArrowDown,
  smooth: Waves,
  flatten: Minus,
  restore: Undo2,
  pan: Hand,
  orbit: Orbit,
}
export function LandPanel({
  level,
  edit,
  brush,
  apply,
}: LandTools & { level: Level; edit: (level: Level) => void }) {
  const land = level.land!
  const patch = (changes: Partial<Land>) => edit({ ...level, land: { ...land, ...changes } })
  const nature = land.nature
  const scatter = (values: Partial<Land['nature']>) => patch({ nature: { ...nature, ...values } })
  const layer = land.layers[brush.layer]!
  const tune = (changes: Partial<typeof layer>) =>
    patch({ layers: land.layers.map((l, i) => (i === brush.layer ? { ...l, ...changes } : l)) })
  const tool = (key: keyof typeof tools) => {
    const Icon = icons[key]
    return (
      <button
        key={key}
        aria-pressed={brush.mode === key}
        onClick={() => apply({ ...brush, mode: key })}
      >
        <Icon />
        {tools[key]}
      </button>
    )
  }
  const slider = (
    label: string,
    value: number,
    min: number,
    max: number,
    step: number,
    set: (v: number) => void,
    unit = '',
  ) => (
    <label className="land-slider">
      {label}
      <output>
        {Number(value.toFixed(2))}
        {unit}
      </output>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => set(e.target.valueAsNumber)}
      />
    </label>
  )
  return (
    <section className="land-panel">
      <h3>
        <Mountain /> Terrain Studio <small>{land.size} m</small>
      </h3>
      <div className="land-tools cameras">
        {tool('pan')}
        {tool('orbit')}
      </div>
      <LandGenerator land={land} save={(land) => edit({ ...level, land })} />
      <PathPanel
        brush={brush}
        apply={apply}
        paths={land.paths}
        save={(paths) => patch({ paths })}
      />
      <details className="biome-panel">
        <summary>
          <Waves /> Sea & Coast
        </summary>
        <label className="prop">
          Water surface
          <input
            className="switch"
            type="checkbox"
            checked={!!land.sea}
            disabled={level.vehicle?.kind === 'boat' || level.vehicle?.kind === 'ship'}
            title={
              level.vehicle?.kind === 'boat' || level.vehicle?.kind === 'ship'
                ? 'Remove the marine vehicle before disabling water'
                : undefined
            }
            onChange={() => patch({ sea: land.sea ? undefined : { height: 0, swell: 0.8 } })}
          />
        </label>
        {land.sea && (
          <>
            {slider(
              'Water level',
              land.sea.height,
              -60,
              120,
              0.25,
              (height) => patch({ sea: { ...land.sea!, height } }),
              ' m',
            )}
            <label className="prop">
              Ocean model
              <select
                aria-label="Ocean model"
                value={land.sea.ocean ? 'custom' : 'classic'}
                onChange={(e) => {
                  const k = e.target.value as keyof typeof waters
                  patch({ sea: { ...land.sea!, ocean: waters[k] ? { ...waters[k] } : undefined } })
                }}
              >
                <option value="classic">Simple</option>
                <option value="custom" disabled>
                  Wave spectrum
                </option>
                <option value="bay">Bay</option>
                <option value="shelf">Coast</option>
                <option value="ocean">Ocean</option>
              </select>
            </label>
            {land.sea.ocean &&
              (['direction', 'length', 'foam', 'clarity'] as const).map((k) => (
                <div key={k}>
                  {slider(
                    {
                      direction: 'Wave direction',
                      length: 'Wavelength',
                      foam: 'Shore foam',
                      clarity: 'Clarity',
                    }[k],
                    land.sea!.ocean![k],
                    k === 'length' ? 8 : k === 'clarity' ? 1 : 0,
                    { direction: 360, length: 90, foam: 2, clarity: 22 }[k],
                    k === 'foam' ? 0.05 : 1,
                    (v) => patch({ sea: { ...land.sea!, ocean: { ...land.sea!.ocean!, [k]: v } } }),
                  )}
                </div>
              ))}
            {slider('Wave height', land.sea.swell, 0, 2, 0.05, (swell) =>
              patch({ sea: { ...land.sea!, swell } }),
            )}
          </>
        )}
        {!land.heightmap && (
          <label className="prop">
            Island profile
            <input
              className="switch"
              type="checkbox"
              checked={!!land.island}
              onChange={() => patch({ island: !land.island })}
            />
          </label>
        )}
      </details>
      <details className="biome-panel scenery">
        <summary>
          <Trees /> Natural Look
        </summary>
        <button
          className="new-seed"
          onClick={() =>
            edit({
              ...level,
              land: { ...land, look: { ...alpineLook } },
              graphics: {
                ...defaultGraphics,
                ...level.graphics,
                ao: true,
                aoStrength: 0.77,
                volume: true,
                density: 0.005,
                grading: true,
                contrast: 1.09,
                saturation: 0.94,
                warmth: 0.06,
                tone: 'agx',
                exposure: 1.16,
                smoothing: true,
              },
            })
          }
        >
          Cinematic Nature
        </button>
        <p>Applies AgX tone mapping, ambient occlusion, light fog, and color grading.</p>
        <label className="prop">
          Surface detail
          <input
            type="checkbox"
            className="switch"
            checked={!!land.look}
            onChange={() => patch({ look: land.look ? undefined : { ...alpineLook } })}
          />
        </label>
        {land.look && (
          <>
            {slider('Rock strata', land.look.strata, 0, 1, 0.01, (strata) =>
              patch({ look: { ...land.look!, strata } }),
            )}
            {slider('Wetness', land.look.wetness, 0, 1, 0.01, (wetness) =>
              patch({ look: { ...land.look!, wetness } }),
            )}
            {slider(
              'Snowline',
              land.look.snowline,
              -20,
              140,
              1,
              (snowline) => patch({ look: { ...land.look!, snowline } }),
              ' m',
            )}
            <label className="prop">
              Detailed trees & rocks
              <input
                type="checkbox"
                className="switch"
                checked={land.look.conifers}
                onChange={() => patch({ look: { ...land.look!, conifers: !land.look!.conifers } })}
              />
            </label>
          </>
        )}
      </details>
      <HeightImport level={level} edit={edit} />
      <details className="biome-panel">
        <summary>
          <Trees /> Auto Scatter
        </summary>
        {slider('Tree density', nature.trees, 0, 100, 1, (trees) => scatter({ trees }), '%')}
        {slider('Grass density', nature.grass, 0, 100, 1, (grass) => scatter({ grass }), '%')}
        {slider('Rock density', nature.rocks, 0, 100, 1, (rocks) => scatter({ rocks }), '%')}
        {slider('Slope limit', nature.slope, 0, 85, 1, (slope) => scatter({ slope }), '°')}
        {slider('Scale multiplier', nature.scale, 0.5, 2, 0.05, (scale) => scatter({ scale }))}
        <label className="prop">
          Tree & rock physics
          <input
            type="checkbox"
            className="switch"
            checked={nature.solid}
            onChange={() => scatter({ solid: !nature.solid })}
          />
        </label>
        <button className="new-seed" onClick={() => scatter({ seed: (nature.seed % 99999) + 1 })}>
          Rescatter · {nature.seed}
        </button>
        <p>
          Foliage grows on meadows while rocks cluster on stony ground. Use the clear brush to open
          paths.
        </p>
        <div className="land-tools cameras">
          {tool('clear')}
          {tool('grow')}
        </div>
      </details>
      <h4>Sculpt</h4>
      <div className="land-tools">
        {tool('raise')}
        {tool('lower')}
        {tool('smooth')}
        {tool('flatten')}
        {tool('restore')}
      </div>
      <h4>PBR Layers</h4>
      <div className="land-paint">
        {soilNames.map((name, i) => (
          <button
            key={name}
            aria-label={'Paint ' + name}
            aria-pressed={brush.mode === 'paint' && i === brush.layer}
            onClick={() => apply({ ...brush, layer: i, mode: 'paint' })}
          >
            <Swatch level={level} index={i} layer={land.layers[i]!} />
            {name}
          </button>
        ))}
      </div>
      <div className="land-tools cameras">
        {tool('paint')}
        {tool('erase')}
      </div>
      {brush.mode === 'paint' && (
        <details>
          <summary>{soilNames[brush.layer]} material</summary>
          <LayerImports key={brush.layer} index={brush.layer} level={level} edit={edit} />
          <label className="prop">
            Albedo
            <input
              type="color"
              value={layer.color}
              onChange={(e) => tune({ color: e.target.value })}
            />
          </label>
          {slider('Roughness', layer.roughness, 0.04, 1, 0.01, (roughness) => tune({ roughness }))}
          {slider('Relief', layer.relief, 0, 2, 0.05, (relief) => tune({ relief }))}
          {slider('Texture tiling', layer.repeat, 0.25, 4, 0.05, (repeat) => tune({ repeat }))}
        </details>
      )}
      <h4>Brush</h4>
      {slider('Radius', brush.radius, 1, 24, 0.5, (radius) => apply({ ...brush, radius }), ' m')}
      {slider(
        'Strength',
        brush.strength * 100,
        1,
        100,
        1,
        (v) => apply({ ...brush, strength: v / 100 }),
        '%',
      )}
      {slider(
        'Softness',
        brush.softness * 100,
        0,
        100,
        1,
        (v) => apply({ ...brush, softness: v / 100 }),
        '%',
      )}
      <p>
        {brush.mode === 'flatten'
          ? 'The first clicked elevation becomes the target height for the stroke.'
          : brush.mode === 'restore'
            ? 'Restores terrain under the brush back to its original elevation.'
            : 'Click or drag in the viewport. Right-drag to pan, scroll to zoom.'}
      </p>
      <details open>
        <summary>World Settings</summary>
        <label className="prop">
          Map size
          <select
            value={land.size}
            onChange={(e) => patch({ size: Number(e.target.value) as Land['size'] })}
          >
            {[256, 1024, 2048].map((n) => (
              <option
                key={n}
                value={n}
                disabled={
                  land.paths.some((p) =>
                    p.points.some((q) => Math.max(Math.abs(q.x), Math.abs(q.z)) > n / 2),
                  ) ||
                  level.entities.some((o) => Math.max(Math.abs(o.x), Math.abs(o.z)) > n / 2 - 1) ||
                  (Object.keys(land.tiles).some((key) =>
                    key.split(',').some((i) => Math.abs(Number(i)) >= n / 64),
                  ) &&
                    n < land.size)
                }
              >
                {n} × {n} m
              </option>
            ))}
          </select>
        </label>
        {!land.heightmap && (
          <>
            {slider('Landforms', land.relief, 0, 2, 0.05, (relief) => patch({ relief }))}
            <button className="new-seed" onClick={() => patch({ seed: (land.seed % 99999) + 1 })}>
              Generate New Terrain · {land.seed}
            </button>
            <p>Sculpted edits are preserved when changing the terrain seed.</p>
          </>
        )}
      </details>
    </section>
  )
}
