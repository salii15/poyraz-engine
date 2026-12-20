import { Mountain, Spline, Route, Waves, Droplet, Trash2, Check } from 'lucide-react'
import type { Path } from '@platform/runtime/paths'
import type { LandTools } from './landPanel'
const types = {
  cave: ['Cave', Mountain],
  road: ['Road', Route],
  river: ['River', Waves],
  lake: ['Lake', Droplet],
} as const
export function PathPanel({
  paths,
  save,
  brush,
  apply,
}: LandTools & { paths: Path[]; save: (paths: Path[]) => void }) {
  const selected = paths.find((p) => p.id === brush.pathId) ?? paths.at(-1)
  const draw = (id: string) => apply({ ...brush, mode: 'path', pathId: id })
  function add(kind: Path['kind']) {
    const id = crypto.randomUUID()
    save([...paths, { id, kind, width: 6, depth: 1.5, offset: 0, points: [] }])
    draw(id)
  }
  const end = () => apply({ ...brush, mode: 'orbit' })
  const patch = (values: Partial<Path>) =>
    save(paths.map((p) => (p === selected ? { ...p, ...values } : p)))
  return (
    <details className="biome-panel spline-panel">
      <summary>
        <Spline /> Spline Tools <small>{paths.length} / 24</small>
      </summary>
      <div className="land-tools cameras">
        {(Object.keys(types) as Path['kind'][]).map((k) => {
          const [label, Icon] = types[k]
          return (
            <button key={k} disabled={paths.length >= 24} onClick={() => add(k)}>
              <Icon />+ {label}
            </button>
          )
        })}
      </div>
      {selected && (
        <>
          <div className="curve-select">
            <select
              aria-label="Active spline"
              value={selected.id}
              onChange={(e) => draw(e.target.value)}
            >
              {paths.map((p, i) => (
                <option key={p.id} value={p.id}>
                  {i + 1} · {types[p.kind][0]} / {p.points.length}{' '}
                  {p.points.length === 1 ? 'point' : 'points'}
                </option>
              ))}
            </select>
            <button
              title="Delete spline"
              onClick={() => {
                save(paths.filter((p) => p !== selected))
                end()
              }}
            >
              <Trash2 size={14} />
            </button>
          </div>
          <p>
            {selected.kind === 'lake'
              ? 'Place at least three points. The shore closes automatically and the first point sets water level.'
              : 'Click in the scene to add at least two points.'}{' '}
            Drag yellow handles to reposition.
          </p>
          {(['width', 'depth', 'offset'] as const).map((k) => {
            if (
              (k === 'width' && selected.kind === 'lake') ||
              (k === 'depth' && selected.kind === 'road')
            )
              return null
            const [min, max, label] = (
              {
                width: [4, 24, 'Width'],
                depth: [0.5, 10, 'Depth'],
                offset: [-30, 30, 'Elevation Offset'],
              } as const
            )[k]
            return (
              <label key={k} className="land-slider">
                {label}
                <output>{selected[k]} m</output>
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={0.25}
                  value={selected[k]}
                  onChange={(e) => patch({ [k]: e.target.valueAsNumber })}
                />
              </label>
            )
          })}
          <div className="land-tools cameras">
            <button
              disabled={!selected.points.length}
              onClick={() => patch({ points: selected.points.slice(0, -1) })}
            >
              Undo Last Point
            </button>
            {brush.mode === 'path' && brush.pathId === selected.id ? (
              <button aria-pressed onClick={end}>
                <Check /> Done
              </button>
            ) : (
              <button onClick={() => draw(selected.id)}>Edit</button>
            )}
          </div>
        </>
      )}
    </details>
  )
}
