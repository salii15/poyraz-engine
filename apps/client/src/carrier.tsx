import { useEffect, useRef, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  Anchor,
  Camera,
  CloudRain,
  Volume2,
  VolumeX,
  RotateCcw,
  PlaneTakeoff,
  PlaneLanding,
  Pause,
  Play,
  X,
  Navigation,
  Compass,
  Settings2,
} from 'lucide-react'
import { theatre, views, fronts } from '@platform/runtime/carrier'
import { Sortie } from '@platform/runtime/flight'
import { Soundscape } from '@platform/runtime/soundscape'
import { mixes } from '@platform/runtime/sound'
import './carrier.css'

import { standard, type CarrierConfig } from '@platform/runtime/carrierConfig'
function spawn(c: CarrierConfig) {
  const plane = new Sortie()
  if (c.start !== 'deck') plane.finalApproach(c.start === 'guided')
  return plane
}
const mobile =
  matchMedia('(pointer:coarse)').matches || new URLSearchParams(location.search).has('eco')
const weatherLabels = ['Squall', 'Storm', 'Clear']
const phaseLabels = {
  ready: 'Ready for launch',
  launch: 'Catapult launch',
  flight: 'Free flight · 6-DOF',
  rollout: 'Touchdown',
  arrest: 'Wire arrested',
  parked: 'Landing complete',
  lost: 'Sortie ended',
}
function state(s: Sortie) {
  return {
    speed: Math.round(s.speed * 1.944),
    alt: Math.round(s.y),
    hdg: Math.round(((s.heading * 180) / Math.PI + 360) % 360) % 360,
    phase: s.phase,
    circuit: s.circuit,
    gear: s.gear,
    hook: s.hook,
    wire: s.wire,
    notice: s.notice,
    returning: s.recovering,
    final: s.recovering && !s.legs.length,
    cross: Math.round(s.x + 7),
    error: Math.round(s.pathError),
    power: Math.round(s.power * 100),
    range: Math.round(Math.hypot(s.x, s.z)),
    bearing: Math.atan2(-s.x, s.z) - s.heading,
    sixDof: s.sixDof,
  }
}
export function Carrier({
  config = standard,
  close,
  title,
}: { config?: CarrierConfig; close?: () => void; title?: string } = {}) {
  const low = mobile || config.eco
  const canvas = useRef<HTMLCanvasElement>(null)
  const s = useRef(spawn(config)),
    keys = useRef(new Set<string>())
  const [hud, h] = useState(state(s.current)),
    [error, fail] = useState('')
  const audio = useRef<{ ctx: AudioContext; sound: Soundscape } | null>(null)
  const [sound, setSound] = useState(false)
  const settings = useRef({
    camera: config.camera,
    weather: config.weather,
    pause: false,
    hide: false,
    telemetry: !mobile,
  })
  const [options, set] = useState(settings.current)
  function update(change: Partial<typeof options>) {
    settings.current = { ...settings.current, ...change }
    set(settings.current)
  }
  function togglePause() {
    const pause = !settings.current.pause
    update({ pause })
    keys.current.clear()
    if (pause) void audio.current?.ctx.suspend()
    else if (audio.current?.ctx.state === 'suspended' && enabled.current)
      void audio.current.ctx.resume()
  }
  const enabled = useRef(false)
  function toggleAudio() {
    if (!audio.current) {
      const ctx = new AudioContext()
      audio.current = { ctx, sound: new Soundscape(ctx) }
    }
    enabled.current = !enabled.current
    setSound(enabled.current)
    if (enabled.current && !settings.current.pause) void audio.current.ctx.resume()
    else void audio.current.ctx.suspend()
  }
  function action(code: string) {
    const o = settings.current
    if (code === 'KeyP' || code === 'Escape') togglePause()
    if (code === 'KeyH') update({ hide: !o.hide })
    if (code === 'KeyI') update({ telemetry: !o.telemetry })
    if (code === 'KeyC') update({ camera: (o.camera + 1) % views.length })
    if (code === 'KeyV') update({ weather: (o.weather + 1) % fronts.length })
    if (code === 'KeyR') {
      s.current = spawn(config)
      update({ camera: config.camera, hide: false })
      keys.current.clear()
    }
    if (o.pause) return
    if (code === 'Space' && s.current.phase === 'ready') {
      s.current.launch()
      if (o.camera === 0 || o.camera === 3) update({ camera: 1 })
    }
    const plane = s.current
    if (code === 'KeyT' && plane.phase === 'ready') {
      plane.finalApproach()
      update({ camera: 1 })
    }
    if (plane.phase !== 'flight') return
    if (code === 'KeyO') {
      plane.release()
      plane.circuit = !plane.circuit
    }
    if (code === 'KeyL') {
      if (plane.recovering) plane.release()
      else {
        plane.returnToShip()
        if (o.camera === 0 || o.camera === 3) update({ camera: 1 })
      }
    }
    if (code === 'KeyG' || code === 'KeyK') {
      plane.release()
      if (code === 'KeyG') plane.gear = !plane.gear
      else plane.hook = !plane.hook
    }
  }
  useEffect(() => {
    let stage: ReturnType<typeof theatre> | undefined,
      raf = 0,
      last = performance.now(),
      lastHud = -Infinity
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
      if (!e.repeat) action(e.code)
      keys.current.add(e.code)
    }
    const up = (e: KeyboardEvent) => keys.current.delete(e.code)
    const release = () => keys.current.clear()
    const hidden = () => {
      if (document.hidden && !settings.current.pause) togglePause()
    }
    function draw(now: number) {
      if (!stage) return
      const ship = s.current,
        o = settings.current
      const k = (key: string) => Number(keys.current.has(key))
      let dt = Math.min(0.15, Math.max(0, (now - last) / 1000))
      last = now
      if (!o.pause) {
        ship.waveGain = o.weather === 1 ? 2.2 : o.weather === 2 ? 1.1 : 1.694
        while (dt > 0) {
          const step = Math.min(1 / 90, dt)
          ship.step(
            step,
            k('KeyD') - k('KeyA') || k('ArrowRight') - k('ArrowLeft'),
            k('ArrowUp') - k('ArrowDown'),
            k('KeyW') - k('KeyS'),
            k('KeyE') - k('KeyQ'),
          )
          dt -= step
        }
        stage.draw(ship, o.camera, o.weather)
        if (enabled.current)
          audio.current?.sound.update(
            {
              climate: fronts[o.weather],
              sea: 1,
              depth: Math.max(0, ship.y - 18),
              motor: 'plane',
              power: ship.power,
              speed: ship.speed * 3.6,
              rpm: ship.power * 6000,
              inside: o.camera === 2,
              score: 0,
              health: 100,
            },
            mixes.balanced,
            ship.time,
          )
        if (now - lastHud > 96) {
          h(state(ship))
          lastHud = now
        }
      }
      raf = requestAnimationFrame(draw)
    }
    try {
      stage = theatre(canvas.current!, low, config)
      raf = requestAnimationFrame(draw)
    } catch (e) {
      fail(String(e))
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', release)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', release)
      document.removeEventListener('visibilitychange', hidden)
      stage?.dispose()
      audio.current?.sound.dispose()
      void audio.current?.ctx.close()
    }
  }, [])
  const flight = hud.phase === 'flight',
    lost = hud.phase === 'lost',
    landed = hud.phase === 'parked'
  const dof = hud.sixDof
  function pad(key: string, name: string) {
    return (
      <button
        key={key}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          keys.current.add(key)
        }}
        onLostPointerCapture={() => keys.current.delete(key)}
      >
        {name}
      </button>
    )
  }
  return (
    <main className="sortie" data-phase={hud.phase} data-profile={low ? 'eco' : 'full'}>
      <canvas
        ref={canvas}
        aria-label="Poyraz 07 flight deck"
        onClick={() => {
          if (options.hide) update({ hide: false })
        }}
      />
      {error && <output>{error}</output>}
      {(!options.hide || options.pause || lost) && (
        <>
          <header>
            <section>
              <strong>
                {title || (
                  <>
                    POYRAZ <em>07</em>
                  </>
                )}
              </strong>
              <small>
                {hud.returning
                  ? hud.final
                    ? 'Final approach'
                    : 'Returning to carrier'
                  : hud.circuit
                    ? 'Autopilot orbit'
                    : hud.notice || phaseLabels[hud.phase]}
              </small>
            </section>
            <nav>
              <button aria-label="Camera" onClick={() => action('KeyC')}>
                <Camera aria-hidden="true" />
                {views[options.camera]}
              </button>
              <button aria-label="Weather" onClick={() => action('KeyV')}>
                <CloudRain aria-hidden="true" />
                <span>{weatherLabels[options.weather]}</span>
              </button>
              <button
                aria-label="6-DOF Telemetry"
                title="Toggle 6-Axis Telemetry (I)"
                aria-pressed={options.telemetry}
                onClick={() => action('KeyI')}
              >
                <Activity aria-hidden="true" />
                <span>6-DOF</span>
              </button>
              <button aria-label="Audio" onClick={toggleAudio}>
                {sound ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
              </button>
              <button aria-label="Restart" onClick={() => action('KeyR')}>
                <RotateCcw aria-hidden="true" />
              </button>
              <button aria-label="Pause" onClick={togglePause}>
                {options.pause ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
              </button>
              <button
                aria-label={close ? 'Exit game' : 'Back to Arcade'}
                onClick={close ?? (() => (location.search = '?player'))}
              >
                <X aria-hidden="true" />
              </button>
            </nav>
          </header>
          {options.camera === 2 && <div className="sight">─ ⊕ ─</div>}
          {options.telemetry && (
            <aside className="sixdof-hud" aria-label="6-DOF flight telemetry">
              <div className="sixdof-title">
                <Activity size={13} aria-hidden="true" />
                <span>6-DOF TELEMETRY</span>
                {dof.stall && (
                  <b className="warn">
                    <AlertTriangle size={12} aria-hidden="true" /> STALL
                  </b>
                )}
                {dof.overspeed && <b className="warn">OVERSPEED</b>}
              </div>
              <div className="sixdof-grid">
                <span>MACH</span>
                <b>{dof.mach.toFixed(2)}</b>
                <span>G-LOAD</span>
                <b>{dof.gLoad.toFixed(1)} G</b>
                <span>AoA α</span>
                <b>{dof.alphaDeg.toFixed(1)}°</b>
                <span>SLIP β</span>
                <b>{dof.betaDeg.toFixed(1)}°</b>
                <span>V/S</span>
                <b>{dof.verticalSpeedFpm} fpm</b>
                <span>GE</span>
                <b>{Math.round(dof.groundEffect * 100)}%</b>
              </div>
              <div className="sixdof-axes">
                <div>
                  <small>ROTATION (R / P / Y)</small>
                  <code>
                    {dof.rollDeg.toFixed(0)}° · {dof.pitchDeg.toFixed(0)}° · {dof.yawDeg}°
                  </code>
                  <code>
                    p:{dof.rollRateDegS.toFixed(0)} q:{dof.pitchRateDegS.toFixed(0)} r:{dof.yawRateDegS.toFixed(0)} °/s
                  </code>
                </div>
                <div>
                  <small>ACCEL (SURGE / SWAY / HEAVE)</small>
                  <code>
                    ax:{dof.ax.toFixed(1)} ay:{dof.ay.toFixed(1)} az:{dof.az.toFixed(1)} m/s²
                  </code>
                </div>
              </div>
            </aside>
          )}
          {flight && (
            <div className="landing">
              <button aria-pressed={hud.returning} onClick={() => action('KeyL')}>
                <PlaneLanding size={14} aria-hidden="true" />
                {hud.returning ? 'Cancel assist' : 'Landing assist'}
              </button>
              <button aria-pressed={hud.gear} onClick={() => action('KeyG')}>
                <Settings2 size={14} aria-hidden="true" />
                Gear
              </button>
              <button aria-pressed={hud.hook} onClick={() => action('KeyK')}>
                <Anchor size={14} aria-hidden="true" />
                Hook
              </button>
            </div>
          )}
          {flight && (
            <div className="home">
              <Navigation style={{ transform: 'rotate(' + (hud.bearing - Math.PI / 4) + 'rad)' }} />{' '}
              {hud.gear && hud.range < 850
                ? 'Lineup ' + hud.cross + ' m · Glide ' + hud.error + ' m'
                : 'CV 07 · ' + hud.range + ' m'}
            </div>
          )}
          {hud.phase === 'ready' && (
            <button className="train" onClick={() => action('KeyT')}>
              <PlaneLanding size={15} aria-hidden="true" />
              Landing training
            </button>
          )}
          {landed && (
            <div className="caught">
              <strong>Landing complete · Wire {hud.wire}</strong>
              <button onClick={() => action('KeyR')}>New sortie</button>
            </div>
          )}
          <footer>
            <div className="tapes">
              {[
                [dof.iasKnots || hud.speed, 'KT'],
                [hud.alt, 'M'],
                [String(hud.hdg).padStart(3, '0'), '°'],
                [hud.power, '%'],
              ].map(([v, u]) => (
                <b key={u}>
                  {v}
                  <small>{u}</small>
                </b>
              ))}
            </div>
            {!options.pause && hud.phase === 'ready' && (
              <button className="launch" onClick={() => action('Space')}>
                <PlaneTakeoff aria-hidden="true" />
                Launch <kbd>SPACE</kbd>
              </button>
            )}
            {flight && (
              <button className="orbit" aria-pressed={hud.circuit} onClick={() => action('KeyO')}>
                <Compass aria-hidden="true" />
                {hud.circuit ? 'Manual flight' : 'Carrier orbit'}
              </button>
            )}
            <aside>
              {flight
                ? 'A/D Roll · ↑/↓ Pitch · Q/E Yaw · W/S Throttle · L Land · I 6-DOF'
                : 'C Camera · V Weather · I 6-DOF · H Hide HUD'}
            </aside>
          </footer>
          {flight && low && (
            <div className="pads">
              <div>
                {pad('KeyA', '◀')}
                {pad('ArrowUp', '▲')}
                {pad('KeyD', '▶')}
                {pad('ArrowDown', '▼')}
              </div>
              <section>
                {pad('KeyW', 'Thr +')}
                {pad('KeyS', 'Thr −')}
              </section>
            </div>
          )}
          {(lost || options.pause) && (
            <div className="hold">
              <h2>{options.pause ? 'Paused' : hud.notice || 'Sortie ended'}</h2>
              <button onClick={() => action(options.pause ? 'KeyP' : 'KeyR')}>
                {options.pause ? 'Resume' : 'Return to deck'}
              </button>
            </div>
          )}
        </>
      )}
    </main>
  )
}
