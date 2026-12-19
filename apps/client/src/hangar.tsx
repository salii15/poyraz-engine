import { useEffect, useRef, useState } from 'react'
import { carrierPresets, carrierBudget, type CarrierConfig } from '@platform/runtime/carrierConfig'
import { Sortie } from '@platform/runtime/flight'
import { PanelsTopLeft, Camera, Anchor, SlidersHorizontal, PlaneTakeoff } from 'lucide-react'
import './hangar.css'
import { Dock } from './Dock'
import { LayoutControls } from './workbench'
import type { Controller } from './layouts'
const cameras = ['Güverte', 'Takip', 'Kokpit', 'Filo']
const weather = ['Sağanak', 'Fırtına', 'Açık']
const coarse = matchMedia('(pointer: coarse)').matches
export function Hangar({
  workspace,
  manage,
  config: c,
  templates,
  apply,
  playing,
  run,
}: {
  workspace: Controller
  manage: () => void
  templates: () => void
  config: CarrierConfig
  apply: (config: CarrierConfig) => void
  playing: boolean
  run: () => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const current = useRef(c)
  current.current = c
  const [error, report] = useState('')
  const [boost, jet] = useState(false)
  const full = useRef(false)
  const budget = carrierBudget(c, coarse)
  const preset = Object.entries(carrierPresets).find(([, config]) =>
    (Object.keys(config) as (keyof CarrierConfig)[]).every((k) => config[k] === c[k]),
  )?.[0]
  function update(patch: Partial<CarrierConfig>) {
    apply({ ...c, ...patch })
  }
  useEffect(() => {
    if (playing) return
    let disposed = false,
      raf = 0,
      stage: ReturnType<typeof import('@platform/runtime/carrier').theatre> | undefined
    const el = canvas.current!
    const ob = new ResizeObserver(() => stage?.resize())
    const s = new Sortie()
    let last = performance.now()
    const frame = (now: number) => {
      if (!stage || disposed) return
      raf = requestAnimationFrame(frame)
      if (now - last < 1000 / (budget.low ? 18 : 30) || document.hidden) return
      s.step(Math.min(0.15, (now - last) / 1000))
      last = now
      s.power = full.current ? 1 : 0.18
      const cfg = current.current
      s.waveGain = cfg.weather === 1 ? 2.2 : cfg.weather === 2 ? 1.1 : 1.694
      stage.draw(s, cfg.camera, cfg.weather, cfg)
    }
    const timer = setTimeout(() => {
      void import('@platform/runtime/carrier')
        .then(({ theatre }) => {
          if (disposed) return
          stage = theatre(el, coarse, current.current)
          ob.observe(el)
          report('')
          raf = requestAnimationFrame(frame)
        })
        .catch((e) => report(String(e)))
    }, 140)
    return () => {
      disposed = true
      clearTimeout(timer)
      cancelAnimationFrame(raf)
      ob.disconnect()
      stage?.dispose()
    }
  }, [c.crew, c.parked, c.panels, c.eco, playing])
  function slider(
    key: 'crew' | 'parked' | 'exhaust' | 'glass',
    title: string,
    max: number,
    step = 1,
  ) {
    return (
      <label>
        {title}
        <output>{step === 1 ? c[key] : Math.round(c[key] * 100) + '%'}</output>
        <input
          type="range"
          min="0"
          max={max}
          step={step}
          value={c[key]}
          aria-label={title}
          onChange={(e) => update({ [key]: +e.target.value })}
        />
      </label>
    )
  }
  return (
    <section className="hangar">
      <nav className="workbar deck-bar" aria-label="Güverte çalışma alanı">
        <strong>
          <Anchor /> Güverte stüdyosu
        </strong>
        <span>
          {cameras[c.camera]} · {weather[c.weather]}
        </span>
        <LayoutControls {...workspace} manage={manage} />
      </nav>
      <Dock data={workspace.data} update={workspace.update}>
        <div className="bay-view">
          <canvas ref={canvas} aria-label="Güverte önizlemesi" />
          <div className="bay-cam">
            <Camera />
            {cameras.map((name, i) => (
              <button
                key={name}
                aria-pressed={c.camera === i}
                onClick={() => update({ camera: i })}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="bay-info">
            <span>{error || 'GÜVERTE ÖNİZLEMESİ'}</span>
            <button
              aria-pressed={boost}
              onClick={() => {
                full.current = !boost
                jet(!boost)
              }}
            >
              Egzozu dene
            </button>
          </div>
        </div>
        <div className="bay-settings">
          <div className="bay-title">
            <h2>
              <Anchor /> Uçak gemisi
            </h2>
            <button onClick={templates} title="Hazır sahneler">
              <PanelsTopLeft />
              Sahneler
            </button>
          </div>
          <div className="bay-summary">
            <span>{preset ?? 'Özel ayarlar'}</span>
            <span>
              {budget.low ? 'Tasarruf' : 'Tam kalite'} · {budget.parked} jet · {budget.crew} kişi
            </span>
          </div>
          <div className="bay-presets">
            {Object.entries(carrierPresets).map(([name, config]) => (
              <button
                key={name}
                aria-pressed={preset === name}
                onClick={() => apply({ ...config })}
              >
                {name}
              </button>
            ))}
          </div>
          <h3>
            <PlaneTakeoff />
            Uçuş
          </h3>
          <label>
            Başlangıç
            <select
              value={c.start}
              onChange={(e) => update({ start: e.target.value as CarrierConfig['start'] })}
            >
              <option value="deck">Güverteden kalkış</option>
              <option value="guided">Yardımlı iniş</option>
              <option value="manual">Elle iniş</option>
            </select>
          </label>
          <label>
            Hava
            <select value={c.weather} onChange={(e) => update({ weather: +e.target.value })}>
              {weather.map((name, i) => (
                <option key={name} value={i}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <p>
            Oyun {['güverte', 'takip', 'kokpit', 'filo'][c.camera]} kamerasıyla başlar. Önizlemedeki
            düğmelerle kamerayı değiştir.
          </p>
          <h3>
            <SlidersHorizontal />
            Görünüm
          </h3>
          {slider('parked', 'Park hâlindeki jetler', 13)}
          {slider('crew', 'Güverte ekibi', 8)}
          {slider('exhaust', 'Egzoz şiddeti', 1.3, 0.05)}
          {slider('glass', 'Cam damlaları', 1, 0.05)}
          {(['panels', 'eco'] as const).map((k, i) => (
            <label key={k}>
              {i ? 'Tasarruf profili' : 'PBR panel kaplaması'}
              <input
                type="checkbox"
                checked={c[k]}
                onChange={(e) => update({ [k]: e.target.checked })}
              />
            </label>
          ))}
          {budget.low && <p>Tasarruf profilinde en fazla 8 jet ve 4 personel gösterilir.</p>}
          <button className="primary" onClick={run}>
            Uçuşu dene
          </button>
        </div>
      </Dock>
    </section>
  )
}
