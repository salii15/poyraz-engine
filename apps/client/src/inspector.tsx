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
    (clips ?? []).map((c, i) => [i, c.name + ' · ' + c.duration.toFixed(2) + ' s']),
  )
  return (
    <section>
      <h3>
        <Workflow /> {hero ? 'Character' : 'Animation'} {clips?.length ? ' · ' + clips.length : ''}
      </h3>
      {!hero && !defaults && (
        <button
          className="primary"
          onClick={() => edit(promote(level, e), level.entities.find((o) => o.kind === 'hero')!.id)}
        >
          Set as Player
        </button>
      )}
      {hero && (
        <>
          <label className="prop">
            <span>Sprint multiplier</span>
            <Num
              label="Sprint multiplier"
              min={1}
              max={3}
              step={0.05}
              value={e.motion?.sprint ?? 1.65}
              set={(sprint) => update({ sprint })}
            />
          </label>
          <label className="prop">
            <span>Jump velocity</span>
            <Num
              label="Jump velocity"
              min={1}
              max={16}
              value={e.motion?.jump ?? 7.6}
              set={(jump) => update({ jump })}
            />
          </label>
          {e.model && (
            <label className="prop">
              <span>Forward heading (°)</span>
              <Num
                label="Forward heading"
                min={-180}
                max={180}
                step={1}
                value={e.motion?.facing ?? 0}
                set={(facing) => update({ facing })}
              />
            </label>
          )}
          <p>WASD · Shift to sprint · Space to jump</p>
        </>
      )}
      {clips?.length ? (
        <>
          {hero &&
            (Object.keys(states) as State[]).map((k) => (
              <Field
                key={k}
                label={states[k]}
                options={{ ...options, '-1': 'No clip' }}
                value={String(e.motion?.[k] ?? 0)}
                onChange={(v) => update({ [k]: Number(v) })}
              />
            ))}
          <Field
            label="Preview"
            value={String(e.motion?.preview ?? 0)}
            options={{ '-1': 'Stop', ...options }}
            onChange={(v) => update({ preview: Number(v) })}
          />
          <label className="prop">
            <span>Playback speed</span>
            <Num
              label="Playback speed"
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
            Scale
          </h3>
          <label className="prop">
            Default scale
            <Num
              label="Default scale"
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
          <Palette /> Appearance
        </h3>
        <label className="prop">
          <span>Color</span>
          <div className="color">
            <input
              type="color"
              aria-label="Color"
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
          label="Shadows"
          options={shadowOptions}
          value={e.shadow ?? 'auto'}
          onChange={(v) => set({ ...e, shadow: v as Entity['shadow'] })}
        />
        {materialTab && (
          <button className="launch-material" onClick={materialTab}>
            <Palette />
            Material Editor
          </button>
        )}
        <MaterialEditor library={library} key={e.id} level={level} edit={edit} e={e} set={set} />
        {!hero && (
          <label className="prop">
            <span>Continuous spin</span>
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
          <Zap /> Behavior
        </h3>
        <button className="flow-btn" onClick={graph}>
          <Workflow />
          {e.graph ? 'Edit Graph' : 'Event Graph'}
        </button>
        {e.graph ? (
          <p>
            {e.graph.nodes.length} {e.graph.nodes.length === 1 ? 'node' : 'nodes'} active. Replaces
            the simple action.
          </p>
        ) : hero ? (
          <>
            <div className="behavior">
              <div>
                <span /> Player controls
              </div>
              <p>WASD, arrow keys, or touch joystick. Space to jump.</p>
            </div>
            {range?.('speed', 'Move speed', 1, 12, 0.5)}
          </>
        ) : (
          <>
            <div className="behavior">
              <div>
                <span /> On player contact
              </div>
              <Field
                label="Action"
                options={rules}
                value={e.rule}
                onChange={(v) => set({ ...e, rule: v as Entity['rule'] })}
              />
            </div>
            {e.rule === 'collect' && (
              <label className="prop">
                <span>Points</span>
                <Num
                  label="Points"
                  min={1}
                  max={100}
                  step={1}
                  value={e.points}
                  set={(points) => set({ ...e, points })}
                />
              </label>
            )}
            {e.rule === 'finish' && range?.('goal', 'Target score', 0, 999, 1)}
          </>
        )}
      </section>
      <section>
        <details className="body-settings" key={e.id + 'physics'}>
          <summary>
            Physics{' '}
            <small>
              {hero
                ? 'Player'
                : { static: 'Static', dynamic: 'Dynamic', sensor: 'Trigger' }[body.mode]}
            </small>
          </summary>
          {!hero && (
            <Field
              label="Body"
              options={{ static: 'Static', dynamic: 'Dynamic', sensor: 'Trigger' }}
              value={body.mode}
              onChange={(v) => tune({ mode: v as BodyConfig['mode'] })}
            />
          )}
          <Field
            label="Collider"
            options={{ box: 'Box', sphere: 'Sphere' }}
            value={body.shape}
            onChange={(v) => tune({ shape: v as BodyConfig['shape'] })}
          />
          {param('size', body.shape === 'sphere' ? 'Diameter' : 'Width', 0.1, 8)}
          {body.shape === 'box' && (
            <>
              {param('height', 'Height', 0.1, 8)}
              {param('depth', 'Depth', 0.1, 8)}
            </>
          )}
          {(hero || body.mode === 'dynamic') && param('mass', 'Mass (kg)', 0.1, 100)}
          {body.mode !== 'sensor' && (
            <>
              {param('friction', 'Friction', 0, 1)}
              {param('bounce', 'Bounciness', 0, 1)}
            </>
          )}
          {!hero && body.mode === 'dynamic' && (
            <label className="prop">
              Lock rotation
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
              ? 'Use Space or Jump to move vertically.'
              : body.mode === 'sensor'
                ? 'Detects contact without blocking movement.'
                : 'Physics collision runs before the contact rule.'}
          </p>
          {e.body && (
            <button onClick={() => set({ ...e, body: undefined })}>Reset to Auto Body</button>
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
              <SunMedium /> Environment
            </h3>
            {(level.land || level.coast) && (
              <>
                <SkyLooks level={level} edit={edit} />
                <ClimatePanel level={level} edit={edit} />
              </>
            )}
            {!level.land && (
              <Field
                label="Theme"
                options={themes}
                value={level.theme}
                onChange={(v) => edit({ ...level, theme: v as Level['theme'] })}
              />
            )}
            <Field
              label="Lighting"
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
                <Mountain /> Convert to Open Terrain
              </button>
            )}
            {!level.coast && !level.land && level.bake && (
              <p>Converting to terrain removes the flat ground lightmap.</p>
            )}
          </section>
          {level.land && <RigPanel level={level} edit={edit} />}
          {!playing && <SoundPanel level={level} edit={edit} />}
          <GraphicsPanel level={level} edit={edit} />
          <section>
            <h3>
              <Settings2 /> Render Budget
            </h3>
            <label className="prop">
              LOD system
              <input
                type="checkbox"
                className="switch"
                checked={perf.lod}
                onChange={() => tunePerf({ lod: !perf.lod })}
              />
            </label>
            <label className="prop">
              Auto proxies
              <input
                type="checkbox"
                className="switch"
                checked={perf.proxies}
                onChange={() => tunePerf({ proxies: !perf.proxies })}
              />
            </label>
            <label className="prop">
              Detail bias
              <Num
                label="Detail bias"
                min={0.5}
                max={2}
                step={0.1}
                value={perf.bias}
                set={(bias) => tunePerf({ bias })}
              />
            </label>
            <p>
              Higher bias preserves detail at greater distances. Open the Performance panel from
              viewport tools to compare.
            </p>
          </section>
          {!level.land && <LightPanel level={level} edit={edit} instance={instance} />}
          {coast && (
            <section>
              <h3>
                <Globe2 /> Coastal Environment
              </h3>
              {(
                [
                  ['vehicle', 'Patrol vehicle'],
                  ['sky', 'Sky'],
                  ['sea', 'Sea'],
                  ['trees', 'Vegetation'],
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
                  ['exposure', 'Exposure', 0.4, 2],
                  ['swell', 'Wave swell', 0, 2],
                  ['fog', 'Fog × 1000', 0, 40],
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
                aria-label="Object name"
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
              <small>{hero ? 'Player' : labels[e.kind]}</small>
            </div>
            <button title="Focus object (F)" aria-label="Focus object" onClick={focus}>
              <Focus />
            </button>
            {!hero && (
              <>
                <button title="Duplicate (Ctrl+D)" aria-label="Duplicate" onClick={duplicate}>
                  <Copy />
                </button>
                <button title="Delete (Delete)" aria-label="Delete" onClick={remove}>
                  <Trash2 />
                </button>
              </>
            )}
          </section>
          {!hero && prefabTools}
          <section>
            <h3>
              <Move3d /> Transform
              <button
                className="reset-transform"
                title="Reset position, rotation, and scale"
                aria-label="Reset transform"
                disabled={!e.x && !e.y && !e.z && !e.yaw && e.scale === 1}
                onClick={() => set({ ...e, x: 0, y: 0, z: 0, yaw: 0, scale: 1 })}
              >
                <RotateCcw />
                Reset
              </button>
            </h3>
            <div className="xyz">
              {(['x', 'y', 'z'] as const).map((axis, i) => (
                <label key={axis}>
                  <b>{axis.toUpperCase()}</b>
                  <Num
                    label={'Position ' + axis.toUpperCase()}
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
              <span>Rotation (°)</span>
              <Num
                label="Rotation"
                step={1}
                min={-360}
                max={360}
                value={e.yaw}
                set={(yaw) => set({ ...e, yaw })}
              />
            </label>
            <label className="prop">
              <span>Scale</span>
              <Num
                label="Scale"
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
