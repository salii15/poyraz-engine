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
    (item) => item.name.toLocaleLowerCase('tr') === name.trim().toLocaleLowerCase('tr'),
  )
  const valid = !!name.trim() && !duplicate
  return (
    <dialog
      ref={ref}
      className="layout-manager"
      aria-label="Çalışma düzenleri"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <header>
        <LayoutDashboard />
        <h2>Çalışma düzenleri</h2>
        <button aria-label="Kapat" onClick={close}>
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
            Geçerli düzeni kaydet
            <input
              aria-label="Düzen adı"
              placeholder="Örn. Arazi tasarımı"
              value={name}
              maxLength={48}
              onChange={(ev) => input(ev.target.value)}
            />
          </label>
          <button type="submit" className="primary" disabled={!valid}>
            <Save />
            Kaydet
          </button>
        </form>
        {duplicate && (
          <p role="alert">Bu ad kullanımda. Farklı bir ad seç veya aşağıdaki kaydı güncelle.</p>
        )}
        <div className="layout-list-title">
          Kayıtlı düzenler <small>{saved.length}</small>
        </div>
        {!saved.length && (
          <p>Bir ad vererek panel konumlarını, açık sekmeleri ve boyutları saklayabilirsin.</p>
        )}
        {saved.map((item) => (
          <div key={item.id} className="layout-row" data-current={layout === item.id}>
            {pending?.item.id === item.id ? (
              <>
                <strong>
                  “{item.name}”{' '}
                  {pending.action === 'remove'
                    ? 'silinsin mi?'
                    : 'geçerli düzenle değiştirilsin mi?'}
                </strong>
                <button onClick={() => ask(undefined)}>Vazgeç</button>
                <button
                  className="primary"
                  onClick={() => {
                    if (pending.action === 'remove') remove(item.id)
                    else save(item.name, item.id)
                    ask(undefined)
                  }}
                >
                  {pending.action === 'remove' ? 'Sil' : 'Değiştir'}
                </button>
              </>
            ) : (
              <>
                <MapPreview data={item.data} />
                <strong title={item.name}>{item.name}</strong>
                {layout === item.id ? (
                  <span>
                    <Check />
                    Etkin
                  </span>
                ) : (
                  <button
                    title="Bu düzeni aç"
                    onClick={() => {
                      change(item.id)
                      close()
                    }}
                  >
                    <FolderOpen />
                    Aç
                  </button>
                )}
                <button
                  disabled={layout === item.id}
                  title="Geçerli düzenle güncelle"
                  aria-label={item.name + ' düzenini güncelle'}
                  onClick={() => ask({ item, action: 'replace' })}
                >
                  <Save />
                </button>
                <button
                  title="Düzeni sil"
                  aria-label={item.name + ' düzenini sil'}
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
            ? 'Tarayıcı kaydı başarısız. Değişiklikler yalnızca bu oturumda kalacak.'
            : 'Son yerleşim bu tarayıcıda otomatik saklanır.'}
        </small>
        <button
          onClick={() => {
            change('standard')
            close()
          }}
        >
          <RotateCcw />
          Standart düzene dön
        </button>
      </footer>
    </dialog>
  )
}
