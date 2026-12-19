import { Plus, Search, X } from 'lucide-react'
import {
  carrierLevel,
  training,
  preset,
  highlands,
  landscapes,
  landscapePreset,
} from '@platform/runtime/presets'
import { coast } from './coast'

const covers = import.meta.glob<string>('./covers/*.jpg', {
  eager: true,
  query: '?url',
  import: 'default',
})

export const templates = [
  ['carrier', 'Poyraz 07 · Uçak gemisi', 'uçuş deniz simülasyon'],
  ['coast', 'Kıyı Tatbikatı', 'araç sahil arazi'],
  ['land', 'Çam Geçidi', 'orman arazi'],
  ['ridge', 'Kuzey Sırtı', 'dağ arazi'],
  ['truck', 'Dağ Sürüşü', 'araba kamyon araç'],
  ['plane', 'Uçuş Okulu', 'uçak araç'],
  ['boat', 'Açık Deniz', 'tekne araç'],
  ['ship', 'Fener Boğazı', 'gemi deniz araç'],
  ...(Object.keys(landscapes) as (keyof typeof landscapes)[]).map(
    (k) => [k, landscapes[k], 'arazi'] as const,
  ),
  ['forest', 'Kristal Vadisi', 'orman platform'],
  ['snow', 'Karlı Zirveler', 'dağ platform'],
  ['desert', 'Kanyon Koşusu', 'çöl platform'],
  ['empty', 'Boş sahne', 'yeni'],
] as const
export type Template = (typeof templates)[number][0]

export async function createScene(t: Template) {
  switch (t) {
    case 'carrier':
      return carrierLevel()
    case 'truck':
    case 'boat':
    case 'plane':
    case 'ship':
      return training(t)
    case 'sky':
    case 'isle':
    case 'summit':
    case 'delta':
      return landscapePreset(t)
    case 'coast':
    case 'ridge':
      return coast(t === 'ridge')
    case 'land':
      return highlands()
    default:
      return preset(t === 'empty' ? 'forest' : t, t === 'empty')
  }
}

function fold(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('ı', 'i')
}
export function exactMatch(query: string, value: string) {
  return fold(query.trim()) === fold(value)
}

export function matches(query: string, value: string) {
  if (!query.trim()) return true
  const text = fold(value)
  return fold(query)
    .trim()
    .split(/\s+/)
    .every((term) => text.includes(term))
}

export function FilterField({
  placeholder,
  value,
  update,
}: {
  placeholder: string
  value: string
  update: (text: string) => void
}) {
  return (
    <div className="search">
      <Search />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(ev) => update(ev.target.value)}
        onKeyDown={(ev) => {
          if (ev.key === 'Escape' && value) {
            ev.stopPropagation()
            update('')
          }
        }}
      />
      {value && (
        <button aria-label={placeholder + ' · Temizle'} onClick={() => update('')}>
          <X />
        </button>
      )}
    </div>
  )
}

export function SceneCards({ query, choose }: { query: string; choose: (id: Template) => void }) {
  return templates
    .filter((row) => matches(query, row.join(' ')))
    .map(([id, name]) => (
      <button key={id} className={'tile template ' + id} onClick={() => choose(id)} title={name}>
        {id === 'empty' ? (
          <Plus />
        ) : (
          <img src={covers['./covers/' + id + '.jpg']} alt="" draggable={false} />
        )}
        <span>{name}</span>
      </button>
    ))
}
