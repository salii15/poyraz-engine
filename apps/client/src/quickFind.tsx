import { useLayoutEffect, useRef, useState } from 'react'
import { Search, X, CornerDownLeft, type LucideIcon } from 'lucide-react'
import { exactMatch, matches } from './catalog'
import { useI18n } from './i18n'

export type Command = {
  name: string
  group: string
  icon: LucideIcon
  run: () => void
  shortcut?: string
  tags?: string
}

export function QuickFind({ commands, close }: { commands: Command[]; close: () => void }) {
  const { t } = useI18n()
  const dialog = useRef<HTMLDialogElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)
  const [query, search] = useState('')
  const [active, highlight] = useState(0)
  const results = commands.filter((c) => matches(query, [c.name, c.group, c.tags].join(' ')))
  // A typed object name should select it before offering to create a copy.
  if (query.trim())
    results.sort((a, b) => Number(exactMatch(query, b.name)) - Number(exactMatch(query, a.name)))
  const current = Math.min(active, results.length - 1)
  useLayoutEffect(() => {
    previousFocus.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    const el = dialog.current!
    el.showModal()
    el.querySelector('input')?.focus()
    return () => {
      el.close()
      previousFocus.current?.focus()
    }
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
      aria-label={t('studio.quickFind')}
      onCancel={close}
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) close()
      }}
    >
      <div className="quick-entry">
        <Search aria-hidden="true" />
        <input
          placeholder={t('quick.placeholder')}
          aria-label={t('quick.search')}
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
            } else if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') {
              ev.preventDefault()
              highlight(
                (current + (ev.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length,
              )
            } else if (ev.key === 'Home') {
              ev.preventDefault()
              highlight(0)
            } else if (ev.key === 'End') {
              ev.preventDefault()
              highlight(results.length - 1)
            }
          }}
        />
        <button aria-label={t('quick.close')} onClick={close}>
          <X aria-hidden="true" />
        </button>
      </div>
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {results.length
          ? t('quick.resultsCount', { count: results.length })
          : t('quick.empty')}
      </div>
      <div id="matches" role="listbox" aria-label={t('quick.results')}>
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
            <Icon aria-hidden="true" />
            <strong>{name}</strong>
            <small>{group}</small>
            {shortcut && <kbd>{shortcut}</kbd>}
          </button>
        ))}
      </div>
      {!results.length && <p>{t('quick.empty')}</p>}
      <footer>
        <b>↑ ↓</b> {t('quick.navigate')} <CornerDownLeft aria-hidden="true" /> {t('quick.select')}{' '}
        <kbd>Esc</kbd> {t('quick.close')}
      </footer>
    </dialog>
  )
}
