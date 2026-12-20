import { ListTree, ChevronDown } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'

// Use the mounted headings so optional panels and imported models stay in sync.
export function SectionJump({ context }: { context: string }) {
  const bar = useRef<HTMLDivElement>(null)
  const [sections, setSections] = useState<{ name: string; element: HTMLElement }[]>([])
  useLayoutEffect(() => {
    const root = bar.current!.parentElement!
    root.scrollTop = 0
    function index() {
      const headings = root.querySelectorAll<HTMLElement>('h3,h4,summary')
      setSections(
        Array.from(headings, (element) => {
          const title = element.cloneNode(true) as HTMLElement
          title
            .querySelectorAll('button,small,svg,input,output,select')
            .forEach((child) => child.remove())
          return { element, name: title.textContent?.split('·')[0]?.trim() ?? '' }
        }).filter((h) => h.name),
      )
    }
    index()
    const observer = new MutationObserver((changes) => {
      if (
        changes.some(
          (change) =>
            !bar.current?.contains(change.target) &&
            (change.target.parentElement?.closest('h3,h4,summary') ||
              [...change.addedNodes, ...change.removedNodes].some(
                (n) =>
                  n instanceof Element &&
                  (n.matches('h3,h4,summary') || n.querySelector('h3,h4,summary')),
              )),
        )
      )
        index()
    })
    observer.observe(root, { childList: true, subtree: true, characterData: true })
    return () => observer.disconnect()
  }, [context])

  function jump(value: string) {
    const nav = bar.current!
    const root = nav.parentElement!
    const target = sections[Number(value)]?.element
    if (!target || !value) {
      root.scrollTop = 0
      return
    }
    for (let el = target.parentElement; el && el !== root; el = el.parentElement) {
      if (el instanceof HTMLDetailsElement) el.open = true
    }
    root.scrollTop += target.getBoundingClientRect().top - nav.getBoundingClientRect().bottom - 14
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      target.animate(
        [{ color: '#83ccff', background: '#438add35' }, { background: 'transparent' }],
        { duration: 850 },
      )
  }
  return (
    <div className="section-jump" ref={bar}>
      <ListTree />
      <select aria-label="Jump to section" value="" onChange={(ev) => jump(ev.target.value)}>
        <option disabled value="">
          Jump to section
        </option>
        <option value="-1">Back to top</option>
        {sections.map(({ name }, i) => (
          <option key={i} label={name} value={i} />
        ))}
      </select>
      <ChevronDown />
    </div>
  )
}
