import { useState } from 'react'
import { patterns, arrange, type Layout } from '@platform/runtime/layout'
import { labels, type Level } from '@platform/runtime/format'
import './sceneKit.css'
export function SceneKit({
  level,
  center,
  apply,
}: {
  level: Level
  center: { x: number; z: number }
  apply: (l: Level, id: string) => void
}) {
  const [v, set] = useState<Layout>({
    pattern: 'line',
    kind: 'crate',
    x: Math.round(center.x) + 2,
    z: Math.round(center.z) + 3,
    spacing: 2,
    count: 4,
    angle: 0,
    snap: true,
    sea: false,
  })
  const patch = (a: Partial<Layout>) => set({ ...v, ...a })
  const { list, error, occupied } = arrange(level, v)
  const span =
    Math.max(6, ...list.map((e) => Math.max(Math.abs(v.x - e.x), Math.abs(v.z - e.z)))) + 1
  const xy = (a: number) => (a * 75) / span
  return (
    <div className="scene-kit">
      <h2>Scene Builder</h2>
      <div className="kit-types">
        {(Object.keys(patterns) as Layout['pattern'][]).map((k) => (
          <button key={k} aria-pressed={k === v.pattern} onClick={() => patch({ pattern: k })}>
            {patterns[k]}
          </button>
        ))}
      </div>
      <svg
        viewBox="-175 -84 350 168"
        aria-label="Top-down placement preview"
        onClick={(ev) => {
          const svg = ev.currentTarget,
            m = svg.getScreenCTM()
          if (!m) return
          const point = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse())
          const round = (a: number) => (v.snap ? Math.round(a) : Math.round(10 * a) / 10)
          patch({ x: round(v.x + (point.x * span) / 75), z: round(v.z + (point.y * span) / 75) })
        }}
      >
        <title>Click to move center</title>
        {Array.from({ length: 19 }, (_, i) => (
          <path
            key={i}
            d={'M' + (i - 9) * 18 + ' -84 v168 M-175 ' + (i - 9) * 18 + ' h350'}
            stroke="#233546"
          />
        ))}
        <path d="M-175 0H175M0 -84V84" stroke="#4b6c85" strokeDasharray="3 2" />
        {level.entities
          .filter((e) => e.visible)
          .map((e) => (
            <circle key={e.id} cx={xy(e.x - v.x)} cy={xy(e.z - v.z)} r="3" fill="#8395a8" />
          ))}
        {list.map((e, i) => (
          <g key={i} transform={'translate(' + xy(e.x - v.x) + ',' + xy(e.z - v.z) + ')'}>
            <circle r="6" fill={error ? '#ff796c' : e.color} stroke="#e7f6ff" />
            <text x="8" y="3" fill="white" fontSize="9">
              {i + 1}
            </text>
          </g>
        ))}
      </svg>
      <div className="kit-controls">
        <label>
          Object
          <select
            disabled={['depot', 'grove', 'route'].includes(v.pattern)}
            value={v.kind}
            onChange={(e) => patch({ kind: e.target.value as Layout['kind'] })}
          >
            {Object.entries(labels)
              .filter(([k]) => k !== 'hero' && k !== 'model')
              .map(([k, a]) => (
                <option key={k} value={k}>
                  {a}
                </option>
              ))}
          </select>
        </label>
        {(['x', 'z', 'angle', 'count', 'spacing'] as const).map((k) => (
          <label key={k}>
            {
              { x: 'Center X', z: 'Center Z', angle: 'Heading °', count: 'Count', spacing: 'Spacing (m)' }[
                k
              ]
            }
            <input
              type="number"
              value={v[k]}
              step={k === 'spacing' ? 0.5 : 1}
              onChange={(e) => {
                const n = +e.target.value
                patch({
                  [k]:
                    k === 'count'
                      ? Math.round(Math.max(2, Math.min(48, n)))
                      : k === 'spacing'
                        ? Math.max(0.5, Math.min(80, n))
                        : Math.max(-1024, Math.min(1024, n)),
                })
              }}
            />
          </label>
        ))}
      </div>
      <label>
        <input type="checkbox" checked={v.snap} onChange={() => patch({ snap: !v.snap })} /> Snap to
        meter grid
      </label>
      {level.land?.sea && (
        <label>
          <input type="checkbox" checked={v.sea} onChange={() => patch({ sea: !v.sea })} /> Place at
          water level
        </label>
      )}
      <p>
        {error ||
          (occupied
            ? `${occupied} potential ${occupied === 1 ? 'overlap' : 'overlaps'} · Adjust position or spacing.`
            : 'Gray dots mark existing objects. Click the map to reposition the center.')}
      </p>
      <button
        className="primary"
        disabled={!!error}
        onClick={() =>
          apply(
            {
              ...level,
              entities: [...level.entities, ...list],
              goal: v.pattern === 'route' ? list.length - 1 : level.goal,
            },
            list[0]!.id,
          )
        }
      >
        Add {list.length} {list.length === 1 ? 'object' : 'objects'}
        {v.pattern === 'route' ? ' · Goal ' + (list.length - 1) : ''}
      </button>
    </div>
  )
}
