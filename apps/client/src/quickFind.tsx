import { useLayoutEffect, useRef, useState } from 'react'
import { Search, X, CornerDownLeft, type LucideIcon } from 'lucide-react'
import { exactMatch, matches } from './catalog'

export type Command = {
  name: string
  group: string
  icon: LucideIcon
  run: () => void
  shortcut?: string
  tags?: string
}

export function QuickFind({ commands, close }: { commands: Command[]; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, search] = useState('')
  const [active, highlight] = useState(0)
  const results = commands.filter((c) => matches(query, [c.name, c.group, c.tags].join(' ')))
  // A typed object name should select it before offering to create a copy.
  if (query.trim())
    results.sort((a, b) => Number(exactMatch(query, b.name)) - Number(exactMatch(query, a.name)))
  const current = Math.min(active, results.length - 1)
  useLayoutEffect(() => {
    const el = dialog.current!
    el.showModal()
    el.querySelector('input')?.focus()
    return () => el.close()
  }, [])
  useLayoutEffect(() => {
    dialog.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
  }, [current, query])
  function choose(item: Command) {
    close()
    item.run()
  }
  return (
    <dialog
      ref={dialog}
      className="quick-find"
      aria-label="Hızlı erişim"
      onCancel={close}
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) close()
      }}
    >
      <div className="quick-entry">
        <Search />
        <input
          placeholder="Komut, nesne veya sahne ara"
          aria-label="Hızlı ara"
          role="combobox"
          aria-controls="matches"
          aria-autocomplete="list"
          aria-expanded="true"
          aria-activedescendant={current < 0 ? undefined : 'result-' + current}
          value={query}
          onChange={(ev) => {
            search(ev.target.value)
            highlight(0)
          }}
          onKeyDown={(ev) => {
            if (ev.nativeEvent.isComposing || !results.length) return
            if (ev.key === 'Enter') {
              ev.preventDefault()
              choose(results[current]!)
            }
            if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') {
              ev.preventDefault()
              highlight(
                (current + (ev.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length,
              )
            }
          }}
        />
        <button aria-label="Kapat" onClick={close}>
          <X />
        </button>
      </div>
      <div id="matches" role="listbox" aria-label="Sonuçlar">
        {results.map(({ name, group, icon: Icon, shortcut }, i) => (
          <button
            type="button"
            tabIndex={-1}
            key={i}
            role="option"
            id={'result-' + i}
            aria-selected={i === current}
            onClick={() => choose(results[i]!)}
          >
            <Icon />
            <strong>{name}</strong>
            <small>{group}</small>
            {shortcut && <kbd>{shortcut}</kbd>}
          </button>
        ))}
      </div>
      {!results.length && <p>Sonuç bulunamadı. Nesne adını veya yapmak istediğin işlemi ara.</p>}
      <footer>
        <b>↑ ↓</b> Gezin <CornerDownLeft /> Seç <kbd>Esc</kbd> Kapat
      </footer>
    </dialog>
  )
}
