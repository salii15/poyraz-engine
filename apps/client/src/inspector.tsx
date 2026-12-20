import { SectionJump } from './sectionJump'
import { promote, states, type State } from '@platform/runtime/motion'
import { useState, useEffect } from 'react'
import {
  RotateCcw,
  Box,
  ChevronDown,
  Copy,
  Trash2,
  Move3d,
  Globe2,
  SlidersHorizontal,
  Workflow,
  Zap,
  Palette,
  Focus,
  Settings2,
  SunMedium,
} from 'lucide-react'
import {
  bodySettings,
  type BodyConfig,
  type Entity,
  labels,
  lodOptions,
  shadowOptions,
  lights,
  type Level,
  rules,
  themes,
} from '@platform/runtime/format'
import { GraphicsPanel } from './graphicsPanel'
import { LightPanel } from './lightPanel'
import { MaterialEditor } from './material'
import { XRPanel } from './xrPanel'
import type { XRPreviewMode } from '@platform/engine/xr'
import { round } from './viewport'

function Num({
  value,
  min,
  max,
  step = 0.1,
  label,
  set,
}: {
  value: number
  min: number
  max: number
  step?: number
  label: string
  set: (n: number) => void
}) {
  const [text, edit] = useState(String(value))
  useEffect(() => edit(String(value)), [value])
  return (
    <input
      type="number"
      aria-label={label}
      min={min}
      max={max}
      step={step}
      value={text}
      onChange={(ev) => edit(ev.target.value)}
      onKeyDown={(ev) => {
        if (ev.key === 'Enter') ev.currentTarget.blur()
      }}
      onBlur={() => {
        const n = text.trim() === '' ? value : Math.max(min, Math.min(max, round(Number(text))))
        const v = step === 1 ? Math.round(n) : n
        edit(String(v))
        if (v !== value) set(v)
      }}
    />
  )
}
function Field({
  value,
  label,
  options,
  onChange,
}: {
  value: string
  label: string
  options: Record<string, string>
  onChange: (s: string) => void
}) {
  return (
    <label className="prop">
      <span>{label}</span>
      <div className="select">
        <select value={value} aria-label={label} onChange={(e) => onChange(e.target.value)}>
          {Object.entries(options).map(([key, name]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
        <ChevronDown />
      </div>
    </label>
  )
}
import { RigPanel, ClimatePanel } from './simPanel'
import { SoundPanel } from './soundPanel'
import { SkyLooks } from './workbench'
import { LandPanel, type LandTools } from './landPanel'
import { landSchema } from '@platform/runtime/land'
import { Mountain } from 'lucide-react'
type Props = {
  prefabTools: React.ReactNode
  playing: boolean
  terrain?: LandTools
  xrPreview?: XRPreviewMode
  setXrPreview?: (mode: XRPreviewMode) => void
  openLand: () => void
  instance: { current: import('@platform/runtime/world').World | null }
  level: Level
  e: Entity
  thumb?: string
  world: boolean
  toggle: (world: boolean) => void
  set: (e: Entity) => void
  edit: (l: Level, id?: string) => void
  duplicate: () => void
  remove: () => void
  graph: () => void
  materialTab: () => void
  focus: () => void
}
function Motion({
  e,
  level,
  set,
  edit,
  defaults,
}: Pick<Props, 'e' | 'level' | 'set' | 'edit'> & { defaults: boolean }) {
  const clips = level.models?.find((m) => m.id === e.model)?.clips
  const hero = e.kind === 'hero'
  if (!hero && !e.model) return null
  const update = (v: Entity['motion']) => set({ ...e, motion: { ...e.motion, ...v } })
  const options = Object.fromEntries(
    (clips ?? []).map((c, i) => [i, c.name + ' · ' + c.duration.toFixed(2) + ' sn']),
  )
  return (
    <section>
      <h3>
        <Workflow /> {hero ? 'Karakter' : 'Animasyon'} {clips?.length ? ' · ' + clips.length : ''}
      </h3>
      {!hero && !defaults && (
        <button
          className="primary"
          onClick={() => edit(promote(level, e), level.entities.find((o) => o.kind === 'hero')!.id)}
        >
          Oyuncu yap
        </button>
      )}
      {hero && (
        <>
          <label className="prop">
            <span>Koşu çarpanı</span>
            <Num
              label="Koşu çarpanı"
              min={1}
              max={3}
              step={0.05}
              value={e.motion?.sprint ?? 1.65}
              set={(sprint) => update({ sprint })}
            />
          </label>
          <label className="prop">
            <span>Zıplama hızı</span>
            <Num
              label="Zıplama hızı"
              min={1}
              max={16}
              value={e.motion?.jump ?? 7.6}
              set={(jump) => update({ jump })}
            />
          </label>
          {e.model && (
            <label className="prop">
              <span>Ön yön (°)</span>
              <Num
                label="Ön yön"
                min={-180}
                max={180}
                step={1}
                value={e.motion?.facing ?? 0}
                set={(facing) => update({ facing })}
              />
            </label>
          )}
          <p>WASD · Shift ile koş · Boşluk ile zıpla</p>
        </>
      )}
      {clips?.length ? (
        <>
          {hero &&
            (Object.keys(states) as State[]).map((k) => (
              <Field
                key={k}
                label={states[k]}
                options={{ ...options, '-1': 'Klip yok' }}
                value={String(e.motion?.[k] ?? 0)}
                onChange={(v) => update({ [k]: Number(v) })}
              />
            ))}
          <Field
            label="Önizleme"
            value={String(e.motion?.preview ?? 0)}
            options={{ '-1': 'Durdur', ...options }}
            onChange={(v) => update({ preview: Number(v) })}
          />
          <label className="prop">
            <span>Oynatma hızı</span>
            <Num
              label="Oynatma hızı"
              min={0.1}
              max={3}
              value={e.motion?.rate ?? 1}
              set={(rate) => update({ rate })}
            />
          </label>
        </>
      ) : null}
    </section>
  )
}
export function EntityComponents({
  e,
  level,
  set,
  edit,
  graph,
  materialTab,
  range,
  library,
}: Pick<Props, 'e' | 'level' | 'set' | 'edit' | 'graph'> & {
  materialTab?: () => void
  range?: (
    key: 'goal' | 'speed',
    label: string,
    min: number,
    max: number,
    step: number,
  ) => React.ReactNode
  library?: React.ComponentProps<typeof MaterialEditor>['library']
}) {
  const hero = e.kind === 'hero'
  const body = bodySettings(e)
  const tune = (v: Partial<BodyConfig>) => set({ ...e, body: { ...body, ...v } })
  const param = (
    key: 'size' | 'depth' | 'height' | 'mass' | 'bounce' | 'friction',
    label: string,
    min: number,
    max: number,
  ) => (
    <label className="prop">
      <span>{label}</span>
      <Num
        label={label}
        min={min}
        max={max}
        step={max === 1 ? 0.05 : 0.1}
        value={body[key]}
        set={(v) => tune({ [key]: v })}
      />
    </label>
  )

  return (
    <>
      {!materialTab && (
        <section>
          <h3>
            <Move3d />
            Ölçek
          </h3>
          <label className="prop">
            Varsayılan ölçek
            <Num
              label="Varsayılan ölçek"
              min={0.3}
              max={3}
              value={e.scale}
              set={(scale) => set({ ...e, scale })}
            />
          </label>
        </section>
      )}
      <Motion defaults={!materialTab} edit={edit} e={e} level={level} set={set} />
      <section>
        <h3>
          <Palette /> Görünüm
        </h3>
        <label className="prop">
          <span>Renk</span>
          <div className="color">
            <input
              type="color"
              aria-label="Renk"
              value={e.color}
              onChange={(ev) => set({ ...e, color: ev.target.value })}
            />
            {e.color.toUpperCase()}
          </div>
        </label>
        <Field
          label="LOD"
          options={lodOptions}
          value={e.lod ?? 'auto'}
          onChange={(v) => set({ ...e, lod: v as Entity['lod'] })}
        />
        <Field
          label="Gölge"
          options={shadowOptions}
          value={e.shadow ?? 'auto'}
          onChange={(v) => set({ ...e, shadow: v as Entity['shadow'] })}
        />
        {materialTab && (
          <button className="launch-material" onClick={materialTab}>
            <Palette />
            Materyal editörü
          </button>
        )}
        <MaterialEditor library={library} key={e.id} level={level} edit={edit} e={e} set={set} />
        {!hero && (
          <label className="prop">
            <span>Sürekli döndür</span>
            <input
              type="checkbox"
              className="switch"
              checked={e.spin}
              onChange={() => set({ ...e, spin: !e.spin })}
            />
          </label>
        )}
      </section>
      <section>
        <h3>
          <Zap /> Davranış
        </h3>
        <button className="flow-btn" onClick={graph}>
          <Workflow />
          {e.graph ? 'Akışı düzenle' : 'Olay akışı'}
        </button>
        {e.graph ? (
          <p>{e.graph.nodes.length} düğüm etkin. Basit eylemin yerini bu akış alır.</p>
        ) : hero ? (
          <>
            <div className="behavior">
              <div>
                <span /> Oyuncu kontrolü
              </div>
              <p>WASD, yön tuşları veya dokunmatik kol. Zıplamak için Boşluk.</p>
            </div>
            {range?.('speed', 'Hareket hızı', 1, 12, 0.5)}
          </>
        ) : (
          <>
            <div className="behavior">
              <div>
                <span /> Oyuncu temas edince
              </div>
              <Field
                label="Eylem"
                options={rules}
                value={e.rule}
                onChange={(v) => set({ ...e, rule: v as Entity['rule'] })}
              />
            </div>
            {e.rule === 'collect' && (
              <label className="prop">
                <span>Puan</span>
                <Num
                  label="Puan"
                  min={1}
                  max={100}
                  step={1}
                  value={e.points}
                  set={(points) => set({ ...e, points })}
                />
              </label>
            )}
            {e.rule === 'finish' && range?.('goal', 'Hedef puan', 0, 999, 1)}
          </>
        )}
      </section>
      <section>
        <details className="body-settings" key={e.id + 'physics'}>
          <summary>
            Fizik{' '}
            <small>
              {hero
                ? 'Oyuncu'
                : { static: 'Sabit', dynamic: 'Dinamik', sensor: 'Tetikleyici' }[body.mode]}
            </small>
          </summary>
          {!hero && (
            <Field
              label="Gövde"
              options={{ static: 'Sabit', dynamic: 'Dinamik', sensor: 'Tetikleyici' }}
              value={body.mode}
              onChange={(v) => tune({ mode: v as BodyConfig['mode'] })}
            />
          )}
          <Field
            label="Çarpıştırıcı"
            options={{ box: 'Kutu', sphere: 'Küre' }}
            value={body.shape}
            onChange={(v) => tune({ shape: v as BodyConfig['shape'] })}
          />
          {param('size', body.shape === 'sphere' ? 'Çap' : 'Genişlik', 0.1, 8)}
          {body.shape === 'box' && (
            <>
              {param('height', 'Yükseklik', 0.1, 8)}
              {param('depth', 'Derinlik', 0.1, 8)}
            </>
          )}
          {(hero || body.mode === 'dynamic') && param('mass', 'Kütle (kg)', 0.1, 100)}
          {body.mode !== 'sensor' && (
            <>
              {param('friction', 'Sürtünme', 0, 1)}
              {param('bounce', 'Esneklik', 0, 1)}
            </>
          )}
          {!hero && body.mode === 'dynamic' && (
            <label className="prop">
              Dönüşü kilitle
              <input
                type="checkbox"
                className="switch"
                checked={body.fixed}
                onChange={() => tune({ fixed: !body.fixed })}
              />
            </label>
          )}
          <p>
            {hero
              ? 'Boşluk tuşu veya Zıpla ile hareket et.'
              : body.mode === 'sensor'
                ? 'Temas algılar, hareketi engellemez.'
                : 'Fizik gövdesi temas kuralından önce uygulanır.'}
          </p>
          {e.body && (
            <button onClick={() => set({ ...e, body: undefined })}>Otomatik gövdeye dön</button>
          )}
        </details>
      </section>
    </>
  )
}

export function Inspector({
  prefabTools,
  playing,
  instance,
  terrain,
  xrPreview,
  setXrPreview,
  openLand,
  level,
  e,
  thumb,
  world,
  toggle,
  set,
  edit,
  duplicate,
  remove,
  graph,
  materialTab,
  focus,
}: Props) {
  const perf = level.performance ?? { lod: true, proxies: true, bias: 1 }
  const tunePerf = (v: Partial<typeof perf>) => edit({ ...level, performance: { ...perf, ...v } })
  const coast = level.coast
  const tuneCoast = (v: Partial<Level['coast']>) => {
    if (coast) edit({ ...level, coast: { ...coast, ...v } })
  }
  const hero = e.kind === 'hero'
  const range = (key: 'goal' | 'speed', label: string, min: number, max: number, step: number) => (
    <label className="prop">
      <span>{label}</span>
      <Num
        value={level[key]}
        label={label}
        min={min}
        max={max}
        step={step}
        set={(n) => edit({ ...level, [key]: n })}
      />
    </label>
  )
  return (
    <aside className="inspector panel">
      <div className={'tabs' + (level.land ? ' land-tabs' : '')}>
        <button aria-pressed={!world} onClick={() => toggle(false)}>
          <SlidersHorizontal /> Properties
        </button>
        <button aria-pressed={world && !terrain} onClick={() => toggle(true)}>
          <Globe2 /> World &amp; XR
        </button>
        {level.land && (
          <button aria-pressed={!!terrain} onClick={openLand}>
            <Mountain />
            Terrain
          </button>
        )}
      </div>
      <SectionJump context={terrain ? 'terrain' : world ? 'world' : 'entity-' + e.id} />
      {terrain ? (
        <LandPanel {...terrain} level={level} edit={edit} />
      ) : world ? (
        <>
          <section>
            <h3>
              <SunMedium /> Ortam
            </h3>
            {(level.land || level.coast) && (
              <>
                <SkyLooks level={level} edit={edit} />
                <ClimatePanel level={level} edit={edit} />
              </>
            )}
            {!level.land && (
              <Field
                label="Arazi"
                options={themes}
                value={level.theme}
                onChange={(v) => edit({ ...level, theme: v as Level['theme'] })}
              />
            )}
            <Field
              label="Işık"
              options={lights}
              value={level.light}
              onChange={(v) => edit({ ...level, climate: undefined, light: v as Level['light'] })}
            />
            {!level.coast && !level.land && (
              <button
                className="new-seed"
                onClick={() => {
                  edit({ ...level, land: landSchema.parse({ relief: 0 }), bake: undefined })
                  openLand()
                }}
              >
                <Mountain /> Açık araziye dönüştür
              </button>
            )}
            {!level.coast && !level.land && level.bake && (
              <p>Araziye dönüştürmek düz zemin lightmap'ini kaldırır.</p>
            )}
          </section>
          {level.land && <RigPanel level={level} edit={edit} />}
          {!playing && <SoundPanel level={level} edit={edit} />}
          <GraphicsPanel level={level} edit={edit} />
          <section>
            <h3>
              <Settings2 /> Render bütçesi
            </h3>
            <label className="prop">
              LOD sistemi
              <input
                type="checkbox"
                className="switch"
                checked={perf.lod}
                onChange={() => tunePerf({ lod: !perf.lod })}
              />
            </label>
            <label className="prop">
              Otomatik vekiller
              <input
                type="checkbox"
                className="switch"
                checked={perf.proxies}
                onChange={() => tunePerf({ proxies: !perf.proxies })}
              />
            </label>
            <label className="prop">
              Detay çarpanı
              <Num
                label="Detay çarpanı"
                min={0.5}
                max={2}
                step={0.1}
                value={perf.bias}
                set={(bias) => tunePerf({ bias })}
              />
            </label>
            <p>
              Yüksek çarpan ayrıntıyı daha uzakta korur. Sahne araçlarından Performans panelini
              açarak karşılaştır.
            </p>
          </section>
          {!level.land && <LightPanel level={level} edit={edit} instance={instance} />}
          {coast && (
            <section>
              <h3>
                <Globe2 /> Kıyı ortamı
              </h3>
              {(
                [
                  ['vehicle', 'Devriye aracı'],
                  ['sky', 'Gökyüzü'],
                  ['sea', 'Deniz'],
                  ['trees', 'Bitki örtüsü'],
                ] as const
              ).map(([k, label]) => (
                <label key={k} className="prop">
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    className="switch"
                    checked={coast[k]}
                    onChange={() => tuneCoast({ [k]: !coast[k] })}
                  />
                </label>
              ))}
              {(
                [
                  ['exposure', 'Pozlama', 0.4, 2],
                  ['swell', 'Dalga', 0, 2],
                  ['fog', 'Sis × 1000', 0, 40],
                ] as const
              ).map(([k, label, min, max]) => (
                <label key={k} className="prop">
                  <span>{label}</span>
                  <Num
                    label={label}
                    min={min}
                    max={max}
                    step={k === 'fog' ? 1 : 0.05}
                    value={coast[k] * (k === 'fog' ? 1000 : 1)}
                    set={(n) => tuneCoast({ [k]: n / (k === 'fog' ? 1000 : 1) })}
                  />
                </label>
              ))}
            </section>
          )}
          <XRPanel
            level={level}
            edit={edit}
            previewMode={xrPreview}
            setPreviewMode={setXrPreview}
          />
          <section>
            <h3>
              <Settings2 /> Game Settings
            </h3>
            {range('goal', 'Target score', 0, 999, 1)}
            {range('speed', 'Player speed', 1, 12, 0.5)}
            <label className="prop">
              <span>Gravity</span>
              <Num
                label="Gravity"
                min={1}
                max={40}
                value={level.gravity ?? (level.vehicle ? 9.81 : 18)}
                set={(gravity) => edit({ ...level, gravity })}
              />
            </label>
            <p>Collect the target score, then reach an object with the finish rule.</p>
            <p>
              Total points in visible scene:{' '}
              <strong>
                {level.entities.reduce(
                  (n, o) => n + (o.visible && o.rule === 'collect' ? o.points : 0),
                  0,
                )}
              </strong>
            </p>
          </section>
        </>
      ) : (
        <>
          <section className="entity-name">
            <div>{thumb ? <img src={thumb} /> : <Box />}</div>
            <div>
              <input
                key={e.id + e.name}
                aria-label="Nesne adı"
                defaultValue={e.name}
                maxLength={56}
                onBlur={(ev) => {
                  const name = ev.target.value.trim() || e.name
                  ev.target.value = name
                  if (name !== e.name) set({ ...e, name })
                }}
                onKeyDown={(ev) => {
                  if (ev.key === 'Enter') ev.currentTarget.blur()
                }}
              />
              <small>{hero ? 'Oyuncu' : labels[e.kind]}</small>
            </div>
            <button title="Nesneye odaklan (F)" aria-label="Nesneye odaklan" onClick={focus}>
              <Focus />
            </button>
            {!hero && (
              <>
                <button title="Çoğalt (Ctrl+D)" aria-label="Çoğalt" onClick={duplicate}>
                  <Copy />
                </button>
                <button title="Sil (Delete)" aria-label="Sil" onClick={remove}>
                  <Trash2 />
                </button>
              </>
            )}
          </section>
          {!hero && prefabTools}
          <section>
            <h3>
              <Move3d /> Dönüşüm
              <button
                className="reset-transform"
                title="Konumu ve dönüşü sıfırla, ölçeği 1 yap"
                aria-label="Dönüşümü sıfırla"
                disabled={!e.x && !e.y && !e.z && !e.yaw && e.scale === 1}
                onClick={() => set({ ...e, x: 0, y: 0, z: 0, yaw: 0, scale: 1 })}
              >
                <RotateCcw />
                Sıfırla
              </button>
            </h3>
            <div className="xyz">
              {(['x', 'y', 'z'] as const).map((axis, i) => (
                <label key={axis}>
                  <b>{axis.toUpperCase()}</b>
                  <Num
                    label={'Konum ' + axis.toUpperCase()}
                    min={
                      i === 1
                        ? 0
                        : level.land
                          ? 1 - level.land.size / 2
                          : coast && i === 2
                            ? -80
                            : -8
                    }
                    max={
                      i === 1
                        ? level.land
                          ? 400
                          : 5
                        : level.land
                          ? level.land.size / 2 - 1
                          : coast && i === 2
                            ? 80
                            : 8
                    }
                    value={e[axis]}
                    set={(n) => set({ ...e, [axis]: n })}
                  />
                </label>
              ))}
            </div>
            <label className="prop">
              <span>Dönüş (°)</span>
              <Num
                label="Dönüş"
                step={1}
                min={-360}
                max={360}
                value={e.yaw}
                set={(yaw) => set({ ...e, yaw })}
              />
            </label>
            <label className="prop">
              <span>Ölçek</span>
              <Num
                label="Ölçek"
                min={0.3}
                max={3}
                value={e.scale}
                set={(scale) => set({ ...e, scale })}
              />
            </label>
          </section>
          <EntityComponents
            e={e}
            level={level}
            set={set}
            edit={edit}
            graph={graph}
            materialTab={materialTab}
            range={range}
          />
        </>
      )}
    </aside>
  )
}
