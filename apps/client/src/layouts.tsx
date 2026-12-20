import { useState, useLayoutEffect, useRef } from 'react'
import { Check, LayoutDashboard, RotateCcw, Save, Trash2, X, FolderOpen } from 'lucide-react'
import { activate, project, preset, validLayout, type Pane, type Layout } from './docking'

const storageKey = (deck: boolean) =>
  deck ? 'poyraz-hangar-layouts-v1' : 'poyraz-studio-layouts-v1'
const builtins = ['standard', 'wide', 'detail']
type Saved = { id: string; name: string; data: Layout }
type Workspace = { layout: string; data: Layout; saved: Saved[] }
function restore(deck: boolean): Workspace {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey(deck)) ?? 'null')
    const saved: Saved[] = Array.isArray(raw?.saved)
      ? raw.saved.filter(
          (v: Saved) =>
            v &&
            typeof v.id === 'string' &&
            v.id.startsWith('user-') &&
            typeof v.name === 'string' &&
            v.name.trim() &&
            validLayout(v.data, deck),
        )
      : []
    const layout = raw?.layout ?? localStorage.getItem('poyraz-layout')
    const current = saved.find((s) => s.id === layout)
    if (current) return { layout, data: current.data, saved }
    if (layout === 'custom' && validLayout(raw?.data, deck))
      return { layout, data: raw.data, saved }
    const base = builtins.includes(layout) ? layout : 'standard'
    return { layout: base, data: preset(base, deck), saved }
  } catch {
    return { layout: 'standard', data: preset('standard', deck), saved: [] }
  }
}
export function useLayout(deck = false) {
  const [space, set] = useState(() => restore(deck))
  const [failed, warn] = useState(false)
  function commit(next: Workspace) {
    set(next)
    try {
      localStorage.setItem(storageKey(deck), JSON.stringify(next))
      warn(false)
    } catch {
      warn(true)
    }
  }
  function change(id: string) {
    const saved = space.saved.find((s) => s.id === id)
    if (!saved && !builtins.includes(id)) return
    commit({ ...space, layout: id, data: saved?.data ?? preset(id, deck) })
  }
  function update(data: Layout) {
    if (JSON.stringify(data) === JSON.stringify(space.data)) return
    commit({ ...space, layout: 'custom', data })
  }
  function save(name: string, id = 'user-' + crypto.randomUUID()) {
    const copy = { name, id, data: space.data }
    commit({ ...space, layout: id, saved: [copy, ...space.saved.filter((s) => s.id !== id)] })
  }
  function remove(id: string) {
    commit({
      ...space,
      layout: space.layout === id ? 'custom' : space.layout,
      saved: space.saved.filter((s) => s.id !== id),
    })
  }
  return {
    ...space,
    failed,
    change,
    update,
    save,
    remove,
    reveal: (id: Pane) => {
      if (window.matchMedia('(min-width: 851px)').matches) update(activate(space.data, id))
    },
  }
}
export type Controller = ReturnType<typeof useLayout>

function MapPreview({ data }: { data: Layout }) {
  const { frames } = project(data, 1280, 750)
  return (
    <svg className="layout-map" aria-hidden="true" viewBox="0 0 1280 750">
      {frames.map((f) => (
        <rect
          key={f.active}
          x={f.x + 9}
          y={f.y + 9}
          width={f.w - 18}
          height={f.h - 18}
          rx={28}
          fill={f.active === 'view' ? '#579fff' : f.layer ? '#80cfbd' : '#45566c'}
          stroke={f.layer ? '#112241' : 'none'}
          strokeWidth={20}
        />
      ))}
    </svg>
  )
}
export function LayoutManager({ workspace, close }: { workspace: Controller; close: () => void }) {
  const { saved, layout, data, save, change, remove, failed } = workspace
  const [name, input] = useState('')
  const [pending, ask] = useState<{ item: Saved; action: 'remove' | 'replace' }>()
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dlg = ref.current!
    dlg.showModal()
    dlg.querySelector('input')?.focus()
    return () => dlg.close()
  }, [])
  const duplicate = saved.some(
    (item) => item.name.toLocaleLowerCase() === name.trim().toLocaleLowerCase(),
  )
  const valid = !!name.trim() && !duplicate
  return (
    <dialog
      ref={ref}
      className="layout-manager"
      aria-label="Workspace layouts"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <header>
        <LayoutDashboard />
        <h2>Workspace Layouts</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </header>
      <div className="layout-content">
        <form
          onSubmit={(ev) => {
            ev.preventDefault()
            if (valid) {
              save(name.trim())
              input('')
              ask(undefined)
            }
          }}
        >
          <MapPreview data={data} />
          <label>
            Save current layout
            <input
              aria-label="Layout name"
              placeholder="e.g. Terrain Design"
              value={name}
              maxLength={48}
              onChange={(ev) => input(ev.target.value)}
            />
          </label>
          <button type="submit" className="primary" disabled={!valid}>
            <Save />
            Save
          </button>
        </form>
        {duplicate && (
          <p role="alert">This name is already in use. Choose another name or update the saved entry below.</p>
        )}
        <div className="layout-list-title">
          Saved Layouts <small>{saved.length}</small>
        </div>
        {!saved.length && (
          <p>Give your layout a name to save panel positions, open tabs, and split sizes.</p>
        )}
        {saved.map((item) => (
          <div key={item.id} className="layout-row" data-current={layout === item.id}>
            {pending?.item.id === item.id ? (
              <>
                <strong>
                  {pending.action === 'remove'
                    ? `Delete “${item.name}”?`
                    : `Replace “${item.name}” with current layout?`}
                </strong>
                <button onClick={() => ask(undefined)}>Cancel</button>
                <button
                  className="primary"
                  onClick={() => {
                    if (pending.action === 'remove') remove(item.id)
                    else save(item.name, item.id)
                    ask(undefined)
                  }}
                >
                  {pending.action === 'remove' ? 'Delete' : 'Replace'}
                </button>
              </>
            ) : (
              <>
                <MapPreview data={item.data} />
                <strong title={item.name}>{item.name}</strong>
                {layout === item.id ? (
                  <span>
                    <Check />
                    Active
                  </span>
                ) : (
                  <button
                    title="Load this layout"
                    onClick={() => {
                      change(item.id)
                      close()
                    }}
                  >
                    <FolderOpen />
                    Open
                  </button>
                )}
                <button
                  disabled={layout === item.id}
                  title="Overwrite with current layout"
                  aria-label={'Update layout ' + item.name}
                  onClick={() => ask({ item, action: 'replace' })}
                >
                  <Save />
                </button>
                <button
                  title="Delete layout"
                  aria-label={'Delete layout ' + item.name}
                  onClick={() => ask({ item, action: 'remove' })}
                >
                  <Trash2 />
                </button>
              </>
            )}
          </div>
        ))}
      </div>
      <footer>
        <small role="status">
          {failed
            ? 'Browser storage failed. Changes will only persist for this session.'
            : 'The last layout is saved automatically in this browser.'}
        </small>
        <button
          onClick={() => {
            change('standard')
            close()
          }}
        >
          <RotateCcw />
          Reset to Standard
        </button>
      </footer>
    </dialog>
  )
}
