import { Plus, Search, X, Glasses } from 'lucide-react'
import {
  carrierLevel,
  training,
  preset,
  highlands,
  landscapes,
  landscapePreset,
  spatialLab,
} from '@platform/runtime/presets'
import { coast } from './coast'
import { useI18n } from './i18n'

const covers = import.meta.glob<string>('./covers/*.jpg', {
  eager: true,
  query: '?url',
  import: 'default',
})

export const templates = [
  ['xr', 'tpl.xr', 'xr vr ar webxr spatial headset passthrough'],
  ['carrier', 'tpl.carrier', 'flight sea ocean naval simulation carrier jet'],
  ['coast', 'tpl.coast', 'vehicle coast terrain shoreline driving'],
  ['land', 'tpl.land', 'forest terrain open world highlands'],
  ['ridge', 'tpl.ridge', 'mountain ridge terrain alpine'],
  ['truck', 'tpl.truck', 'car truck offroad vehicle driving'],
  ['plane', 'tpl.plane', 'plane aircraft flight vehicle'],
  ['boat', 'tpl.boat', 'boat sea water craft vehicle'],
  ['ship', 'tpl.ship', 'ship ocean vessel marine vehicle'],
  ...(Object.keys(landscapes) as (keyof typeof landscapes)[]).map(
    (k) => [k, landscapes[k], 'terrain open world landscape'] as const,
  ),
  ['forest', 'tpl.forest', 'forest woodland platform'],
  ['snow', 'tpl.snow', 'snow mountain winter platform'],
  ['desert', 'tpl.desert', 'desert canyon sand platform'],
  ['empty', 'tpl.empty', 'new blank empty scene'],
] as const
export type Template = (typeof templates)[number][0]

export async function createScene(t: Template) {
  switch (t) {
    case 'xr':
      return spatialLab()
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
  const { t } = useI18n()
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
        <button aria-label={placeholder + ' · ' + t('clear')} onClick={() => update('')}>
          <X />
        </button>
      )}
    </div>
  )
}

export function SceneCards({ query, choose }: { query: string; choose: (id: Template) => void }) {
  const { t } = useI18n()
  return templates
    .filter((row) => matches(query, [row[0], t(row[1], undefined, row[1]), row[2]].join(' ')))
    .map(([id, keyOrName]) => {
      const name = t(keyOrName, undefined, keyOrName)
      return (
        <button key={id} className={'tile template ' + id} onClick={() => choose(id)} title={name}>
          {id === 'empty' ? (
            <Plus />
          ) : id === 'xr' ? (
            <Glasses />
          ) : (
            <img src={covers['./covers/' + id + '.jpg']} alt="" draggable={false} />
          )}
          <span>{name}</span>
        </button>
      )
    })
}
