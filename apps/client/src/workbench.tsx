import {
  Box,
  Mountain,
  Workflow,
  PanelsTopLeft,
  SunMedium,
  PanelLeft,
  LayoutDashboard,
  Check,
  TimerReset,
  Gem,
} from 'lucide-react'
import type { Level } from '@platform/runtime/format'
export const modes = {
  scene: ['Sahne düzeni', Box],
  terrain: ['Arazi tasarımı', Mountain],
  behavior: ['Blueprint', Workflow],
  ui: ['Oyun arayüzü', PanelsTopLeft],
  light: ['Atmosfer', SunMedium],
} as const
export type Mode = keyof typeof modes

type Controls = {
  saved: { id: string; name: string }[]
  failed: boolean
  manage: () => void
  layout: string
  change: (v: string) => void
}
export function LayoutControls({ layout, change, saved, manage, failed }: Controls) {
  return (
    <>
      <label title="Panel yerleşimi">
        <PanelLeft />
        <select
          aria-label="Panel yerleşimi"
          value={layout}
          onChange={(e) => change(e.target.value)}
        >
          {layout === 'custom' && <option value="custom">Özel düzen</option>}
          <option value="standard">Standart</option>
          <option value="wide">Geniş görünüm</option>
          <option value="detail">Geniş denetçi</option>
          {saved.length > 0 && (
            <optgroup label="Kayıtlı düzenler">
              {saved.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </optgroup>
          )}
        </select>
      </label>
      <button
        className="layouts-open"
        aria-label="Çalışma düzenleri"
        title={failed ? 'Düzen kaydedilemedi' : 'Düzen kaydet ve yönet'}
        data-warning={failed}
        onClick={manage}
      >
        <LayoutDashboard />
        <span>Düzenler</span>
      </button>
    </>
  )
}
export function Workbar({
  active,
  go,
  ...controls
}: Controls & { active: Mode; go: (m: Mode) => void }) {
  return (
    <nav className="workbar" aria-label="Çalışma modları">
      {(Object.keys(modes) as Mode[]).map((k) => {
        const [name, Icon] = modes[k]
        return (
          <button
            key={k}
            aria-label={name}
            title={k === 'behavior' ? 'Seçili nesnenin kodsuz olay akışını aç' : name}
            aria-pressed={active === k}
            onClick={() => go(k)}
          >
            <Icon />
            <span>{name}</span>
          </button>
        )
      })}
      <LayoutControls {...controls} />
    </nav>
  )
}
type Hud = NonNullable<Level['hud']>
const defaults: Hud = {
  right: false,
  score: true,
  tips: true,
  accent: '#ffce54',
  scale: 1,
  hint: '',
}
export function HudPanel({
  level,
  edit,
  close,
  controls,
}: {
  controls?: React.ReactNode
  level: Level
  edit: (p: Level) => void
  close: () => void
}) {
  const ui = level.hud ?? defaults
  const patch = (changes: Partial<Hud>) => edit({ ...level, hud: { ...ui, ...changes } })
  return (
    <aside className="inspector panel hud-panel">
      {controls}
      <section>
        <h3>
          <PanelsTopLeft /> Oyun arayüzü
        </h3>
        <p>Sahnedeki önizleme, oyun paketine kaydedilecek ayarları gösterir.</p>
        <h4>Hazır düzenler</h4>
        <div className="hud-presets">
          <button onClick={() => patch(defaults)}>Klasik</button>
          <button
            onClick={() =>
              patch({ ...defaults, accent: '#58efcb', right: true, scale: 0.88, tips: false })
            }
          >
            Sade
          </button>
          <button onClick={() => patch({ ...defaults, accent: '#ff8a56', scale: 1.15 })}>
            Kontrast
          </button>
        </div>
        <h4>Göstergeler</h4>
        <label className="prop">
          Puan sayacı
          <input
            type="checkbox"
            className="switch"
            checked={ui.score}
            onChange={() => patch({ score: !ui.score })}
          />
        </label>
        <label className="prop">
          Puan konumu
          <select
            value={Number(ui.right)}
            onChange={(e) => patch({ right: e.target.value === '1' })}
          >
            <option value="0">Sol üst</option>
            <option value="1">Sağ üst</option>
          </select>
        </label>
        <label className="prop">
          Vurgu rengi
          <input
            type="color"
            value={ui.accent}
            onChange={(e) => patch({ accent: e.target.value })}
          />
        </label>
        <label className="land-slider">
          Sayaç boyutu<output>%{Math.round(ui.scale * 100)}</output>
          <input
            type="range"
            min=".75"
            max="1.25"
            step=".05"
            value={ui.scale}
            onChange={(e) => patch({ scale: e.target.valueAsNumber })}
          />
        </label>
        <h4>Yönlendirme</h4>
        <label className="prop">
          İpuçlarını göster
          <input
            type="checkbox"
            className="switch"
            checked={ui.tips}
            onChange={() => patch({ tips: !ui.tips })}
          />
        </label>
        <input
          className="hint-text"
          aria-label="Görev metni"
          placeholder="Otomatik görev metni"
          disabled={!ui.tips}
          maxLength={64}
          value={ui.hint}
          onChange={(e) => patch({ hint: e.target.value })}
        />
        <p>Özel görevi başlangıçta göster. Kilit, bonus ve olay mesajları önceliklidir.</p>
        <button className="primary" onClick={close}>
          <Check /> Tamamla
        </button>
      </section>
    </aside>
  )
}
export function HudPreview({ level }: { level: Level }) {
  const ui = level.hud ?? defaults
  return (
    <div className={'hud-preview' + (ui.right ? ' reverse' : '')}>
      <div>
        {ui.score && (
          <strong style={{ borderColor: ui.accent, fontSize: ui.scale * 15 }}>
            <Gem color={ui.accent} /> 0 / {level.goal}
          </strong>
        )}
        <span>
          <TimerReset /> II　×
        </span>
      </div>
      {ui.tips && (
        <b>
          {ui.hint ||
            (level.coast
              ? 'Sarı kapılardan geç'
              : level.goal
                ? 'Puanları topla ve geçide ulaş'
                : 'Geçide ulaş')}
        </b>
      )}
    </div>
  )
}
export function SkyLooks({ level, edit }: { level: Level; edit: (l: Level) => void }) {
  return (
    <div className="sky-looks">
      {(
        [
          ['day', 'Açık'],
          ['sunset', 'Gün batımı'],
          ['night', 'Gece'],
        ] as const
      ).map(([light, label]) => (
        <button
          key={light}
          className={light}
          aria-pressed={!level.climate && level.light === light}
          onClick={() =>
            edit({
              ...level,
              light,
              climate: undefined,
              coast: level.coast ? { ...level.coast, sky: true } : undefined,
              graphics: level.graphics ? { ...level.graphics, backdrop: false } : undefined,
            })
          }
        >
          {label}
        </button>
      ))}
    </div>
  )
}
