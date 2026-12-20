import {
  Box,
  Mountain,
  Workflow,
  PanelsTopLeft,
  SunMedium,
  Sun,
  Sunset,
  Moon,
  PanelLeft,
  LayoutDashboard,
  LayoutTemplate,
  Minimize2,
  Contrast,
  Check,
  TimerReset,
  Gem,
} from 'lucide-react'
import type { Level } from '@platform/runtime/format'
import { useI18n } from './i18n'
export const modes = {
  scene: ['mode.scene', Box],
  terrain: ['mode.terrain', Mountain],
  behavior: ['mode.behavior', Workflow],
  ui: ['mode.ui', PanelsTopLeft],
  light: ['mode.light', SunMedium],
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
  const { t } = useI18n()
  return (
    <>
      <label title={t('layout.label')}>
        <PanelLeft />
        <select
          aria-label={t('layout.label')}
          value={layout}
          onChange={(e) => change(e.target.value)}
        >
          {layout === 'custom' && <option value="custom">{t('layout.custom')}</option>}
          <option value="standard">{t('layout.standard')}</option>
          <option value="wide">{t('layout.wide')}</option>
          <option value="detail">{t('layout.detail')}</option>
          {saved.length > 0 && (
            <optgroup label={t('layout.saved')}>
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
        aria-label={t('layout.manage')}
        title={failed ? t('layout.saveFailed') : t('layout.manage.title')}
        data-warning={failed}
        onClick={manage}
      >
        <LayoutDashboard />
        <span>{t('layout.manage')}</span>
      </button>
    </>
  )
}
export function Workbar({
  active,
  go,
  ...controls
}: Controls & { active: Mode; go: (m: Mode) => void }) {
  const { t } = useI18n()
  return (
    <nav className="workbar" aria-label={t('workbar.aria')}>
      {(Object.keys(modes) as Mode[]).map((k) => {
        const [key, Icon] = modes[k]
        const name = t(key)
        return (
          <button
            key={k}
            aria-label={name}
            title={k === 'behavior' ? t('mode.behavior.tip') : name}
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
  const { t } = useI18n()
  const ui = level.hud ?? defaults
  const patch = (changes: Partial<Hud>) => edit({ ...level, hud: { ...ui, ...changes } })
  return (
    <aside className="inspector panel hud-panel">
      {controls}
      <section>
        <h3>
          <PanelsTopLeft /> {t('hud.title')}
        </h3>
        <p>{t('hud.desc')}</p>
        <h4>{t('hud.presets')}</h4>
        <div className="hud-presets">
          <button onClick={() => patch(defaults)}>
            <LayoutTemplate size={14} aria-hidden="true" />
            {t('hud.classic')}
          </button>
          <button
            onClick={() =>
              patch({ ...defaults, accent: '#58efcb', right: true, scale: 0.88, tips: false })
            }
          >
            <Minimize2 size={14} aria-hidden="true" />
            {t('hud.minimal')}
          </button>
          <button onClick={() => patch({ ...defaults, accent: '#ff8a56', scale: 1.15 })}>
            <Contrast size={14} aria-hidden="true" />
            {t('hud.contrast')}
          </button>
        </div>
        <h4>{t('hud.indicators')}</h4>
        <label className="prop">
          {t('hud.scoreCounter')}
          <input
            type="checkbox"
            className="switch"
            checked={ui.score}
            onChange={() => patch({ score: !ui.score })}
          />
        </label>
        <label className="prop">
          {t('hud.scorePosition')}
          <select
            value={Number(ui.right)}
            onChange={(e) => patch({ right: e.target.value === '1' })}
          >
            <option value="0">{t('hud.topLeft')}</option>
            <option value="1">{t('hud.topRight')}</option>
          </select>
        </label>
        <label className="prop">
          {t('hud.accentColor')}
          <input
            type="color"
            value={ui.accent}
            onChange={(e) => patch({ accent: e.target.value })}
          />
        </label>
        <label className="land-slider">
          {t('hud.counterSize')}<output>{Math.round(ui.scale * 100)}%</output>
          <input
            type="range"
            min=".75"
            max="1.25"
            step=".05"
            value={ui.scale}
            onChange={(e) => patch({ scale: e.target.valueAsNumber })}
          />
        </label>
        <h4>{t('hud.guidance')}</h4>
        <label className="prop">
          {t('hud.showTips')}
          <input
            type="checkbox"
            className="switch"
            checked={ui.tips}
            onChange={() => patch({ tips: !ui.tips })}
          />
        </label>
        <input
          className="hint-text"
          aria-label={t('hud.missionText')}
          placeholder={t('hud.autoMission')}
          disabled={!ui.tips}
          maxLength={64}
          value={ui.hint}
          onChange={(e) => patch({ hint: e.target.value })}
        />
        <p>{t('hud.missionNote')}</p>
        <button className="primary" onClick={close}>
          <Check /> {t('hud.done')}
        </button>
      </section>
    </aside>
  )
}
export function HudPreview({ level }: { level: Level }) {
  const { t } = useI18n()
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
              ? t('player.hint.coastGates')
              : level.goal
                ? t('player.hint.collect')
                : t('player.hint.gate'))}
        </b>
      )}
    </div>
  )
}
export function SkyLooks({ level, edit }: { level: Level; edit: (l: Level) => void }) {
  const { t } = useI18n()
  return (
    <div className="sky-looks">
      {(
        [
          ['day', t('sky.day'), Sun],
          ['sunset', t('sky.sunset'), Sunset],
          ['night', t('sky.night'), Moon],
        ] as const
      ).map(([light, label, Icon]) => (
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
          <Icon size={14} aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  )
}
