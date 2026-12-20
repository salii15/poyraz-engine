import { film, defaultGraphics, profiles, budget, type Graphics } from '@platform/runtime/graphics'
import { coast } from './coast'
import { install, listGames, forget } from './installed'
import { lazy, Suspense, useState, useRef, useEffect } from 'react'
import { Engine, type XRState } from '@platform/engine'
import { type Level, openGame } from '@platform/runtime/format'
import { highlands, preset, spatialLab, training } from '@platform/runtime/presets'
import { World, type Hud } from '@platform/runtime/world'
import {
  Anchor,
  ArrowUp,
  Car,
  Compass,
  Film,
  Volume2,
  VolumeX,
  Gem,
  FolderOpen,
  LogOut,
  OctagonX,
  Pause,
  Plane,
  PlaneTakeoff,
  Play,
  RotateCcw,
  Ship,
  Trees,
  Truck,
  Waves,
  X,
  Gamepad2,
  Glasses,
  ScanEye,
  Zap,
} from 'lucide-react'
import { LanguagePicker, useI18n } from './i18n'
import { LiveStatus } from './a11y'
import './player.css'
import './xr.css'
import { GameWidgets } from './widgets'
function cinematic(level: Level): Level {
  return { ...level, graphics: { ...defaultGraphics, ...film } }
}
const CarrierGame = lazy(() => import('./carrier').then((m) => ({ default: m.Carrier })))
type PlayProps = { level: Level; close: () => void }
export function Player({ level, close }: PlayProps) {
  const { t } = useI18n()
  if (level.carrier)
    return (
      <Suspense fallback={<div className="pz-play">{t('player.loadingFlight')}</div>}>
        <CarrierGame title={level.name} close={close} config={level.carrier} />
      </Suspense>
    )
  return <ScenePlayer level={level} close={close} />
}
function ScenePlayer({ level, close }: PlayProps) {
  const { t } = useI18n()
  const screen = useRef<HTMLCanvasElement>(null)
  const active = useRef<{ game: World; engine: Engine } | null>(null)
  const [xrState, setXrState] = useState<XRState>()
  const ui = level.hud
  const [sound, setSound] = useState(false)
  const [unavailable, audioError] = useState(false)
  async function toggleSound() {
    const engine = active.current?.engine
    if (!engine) return
    try {
      await engine.setSound(!sound)
      setSound(!sound)
      audioError(false)
    } catch {
      setSound(false)
      audioError(true)
    }
  }
  const [hud, setHud] = useState<Hud>()
  const first = level.widgets?.find((w) => w.kind === 'menu' && w.menu?.start)
  const [pausedBy, menuFor] = useState(first)
  const [pause, setPause] = useState(!!first)
  const menu = pause && (!hud || hud.status === 'playing') ? pausedBy?.menu : undefined
  const [graphics, setGraphics] = useState(level.graphics ?? defaultGraphics)
  const mobile = matchMedia('(pointer: coarse)').matches
  const limits = budget(graphics, mobile)
  function changeQuality(profile: Graphics['profile']) {
    const next = { ...graphics, profile }
    if (active.current) {
      try {
        active.current.game.sync({ ...level, graphics: next }, '')
        active.current.engine.refreshSize()
      } catch (error) {
        setError(error instanceof Error ? error.message : t('player.graphicsError'))
        return
      }
    }
    setGraphics(next)
  }
  const [run, restart] = useState(0)
  const [error, setError] = useState('')
  const [fast, toggleFast] = useState(false)
  const [stick, setStick] = useState({ x: 0, z: 0 })
  const ended = hud && hud.status !== 'playing'
  useEffect(() => {
    const game = new World({ ...level, graphics }, false)
    game.onHud = setHud
    const fail = (e: unknown) => setError(e instanceof Error ? e.message : t('player.openError'))
    try {
      const engine = new Engine(screen.current!, game, { stats: () => {}, error: fail })
      active.current = { engine, game }
      const unsubXr = engine.xr.subscribe(setXrState)
      void engine.xr.detectCapabilities()
      void engine.start()
      const key = (e: KeyboardEvent) => {
        if (e.code === 'Escape') {
          menuFor(undefined)
          setPause((v) => !v)
        }
      }
      window.addEventListener('keydown', key)
      return () => {
        window.removeEventListener('keydown', key)
        unsubXr()
        active.current = null
        engine.dispose()
      }
    } catch (err) {
      fail(err)
    }
  }, [run, level])
  useEffect(() => {
    active.current?.engine.setPaused(Boolean(pause || ended))
    setStick({ x: 0, z: 0 })
  }, [pause, ended, run])
  function move(x: number, z: number) {
    const size = Math.max(1, Math.hypot(x, z))
    const next = { x: x / size, z: z / size }
    if (active.current) active.current.game.stick = next
    setStick(next)
  }
  function again() {
    toggleFast(false)
    setSound(false)
    setBridge(false)
    setHud(undefined)
    menuFor(undefined)
    setPause(false)
    restart((n) => n + 1)
  }
  function nose(e: React.PointerEvent<HTMLDivElement>) {
    const game = active.current?.game
    if (!game || !e.currentTarget.hasPointerCapture(e.pointerId)) return
    const r = e.currentTarget.getBoundingClientRect()
    game.pitch = Math.max(-1, Math.min(1, (e.clientY - r.top - 55) / 36))
    game.rudder = Math.max(-1, Math.min(1, (e.clientX - r.left - 55) / 36))
    e.currentTarget.querySelector('i')!.style.transform =
      'translate(' + game.rudder * 32 + 'px,' + game.pitch * 32 + 'px)'
  }
  const [bridge, setBridge] = useState(false)
  const plane = level.vehicle?.kind === 'plane' && hud?.driving
  return (
    <div
      className={
        'pz-play' + (level.coast || level.vehicle ? ' field' : '') + (plane ? ' flight' : '')
      }
    >
      <canvas
        ref={screen}
        onPointerDown={(e) => {
          if (pause || ended) return
          const game = active.current?.game
          if (game)
            game.target = game.ground(game.ray(e.currentTarget, e.clientX, e.clientY)) ?? undefined
        }}
      />
      <LiveStatus
        politeness={error ? 'assertive' : 'polite'}
        message={
          error ||
          (ended
            ? hud?.status === 'won'
              ? t('player.won')
              : t('player.gameOver')
            : pause
              ? t('player.paused')
              : xrState?.activeMode === 'vr'
                ? t('xr.activeVR')
                : xrState?.activeMode === 'ar'
                  ? t('xr.activeAR')
                  : hud?.message || '')
        }
      />
      <div className="pz-hud" style={{ flexDirection: ui?.right ? 'row-reverse' : 'row' }}>
        <strong
          style={
            ui
              ? {
                  visibility: ui.score ? 'visible' : 'hidden',
                  borderLeft: '3px solid ' + ui.accent,
                  transform: 'scale(' + ui.scale + ')',
                  transformOrigin: ui.right ? 'right top' : 'left top',
                }
              : undefined
          }
        >
          {level.coast || level.vehicle ? (
            <small>{hud?.driving ? hud.speed + ' km/h' : t('player.patrol')}</small>
          ) : (
            <Gem size={21} color={ui?.accent ?? '#ffce54'} />
          )}
          {hud?.score ?? 0} / {level.goal}
        </strong>
        <div>
          <button
            title={
              unavailable
                ? t('player.audioUnavailable')
                : sound
                  ? t('player.mute')
                  : t('player.unmute')
            }
            aria-label={sound ? t('player.mute') : t('player.unmute')}
            aria-pressed={sound}
            onClick={() => void toggleSound()}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          <button title={t('player.restart')} aria-label={t('player.restart')} onClick={again}>
            <RotateCcw />
          </button>
          <button
            aria-label={t('player.pause')}
            onClick={() => {
              menuFor(undefined)
              setPause(!pause)
            }}
          >
            {pause ? <Play /> : <Pause />}
          </button>
          <button aria-label={t('player.exit')} onClick={close}>
            <X />
          </button>
        </div>
      </div>
      {!ended && !pause && !error && (
        <>
          {(level.xr?.enabled || xrState?.capabilities.vr || xrState?.capabilities.ar) && (
            <div className="pz-xr-bar">
              {xrState?.activeMode && xrState.activeMode !== 'none' ? (
                <button className="active" onClick={() => void active.current?.engine.xr.exit()}>
                  <Glasses size={15} /> {t('xr.exitXR')}
                </button>
              ) : (
                <>
                  {(level.xr?.vr ?? true) && (
                    <button
                      disabled={!xrState?.capabilities.vr}
                      title={
                        xrState?.capabilities.vr ? t('xr.enterVR') : t('xr.vrUnsupported')
                      }
                      onClick={() => void active.current?.engine.xr.enterVR()}
                    >
                      <Glasses size={15} /> {t('xr.enterVR')}
                    </button>
                  )}
                  {(level.xr?.ar ?? true) && (
                    <button
                      disabled={!xrState?.capabilities.ar}
                      title={
                        xrState?.capabilities.ar ? t('xr.enterAR') : t('xr.arUnsupported')
                      }
                      onClick={() => void active.current?.engine.xr.enterAR()}
                    >
                      <ScanEye size={15} /> {t('xr.enterAR')}
                    </button>
                  )}
                </>
              )}
            </div>
          )}
          {hud?.gauges && (
            <div className="instruments">
              <output>
                {hud.shoal ? t('player.shoal') : ''}
                {hud.gauges}
              </output>
              <button
                title={t('player.resetVehicleTip')}
                aria-label={t('player.resetVehicle')}
                onClick={() => active.current?.game.round.physics.rig?.reset()}
              >
                ↺
              </button>
            </div>
          )}
          {level.vehicle?.kind === 'ship' && hud?.driving && (
            <div className="deck-switch">
              {sound && (
                <button onClick={() => active.current?.game.horn()}>
                  <Volume2 size={14} aria-hidden="true" /> {t('player.horn')}
                </button>
              )}
              <button
                aria-pressed={hud.lock}
                onClick={() => {
                  const rig = active.current?.game.round.physics.rig
                  if (rig) rig.courseLock = !rig.courseLock
                }}
              >
                <Compass size={14} aria-hidden="true" /> {t('player.courseLock')}
              </button>
              <button
                aria-pressed={bridge}
                onClick={() => {
                  const g = active.current?.game
                  if (g) {
                    g.bridge = !g.bridge
                    setBridge(g.bridge)
                  }
                }}
              >
                <Ship size={14} aria-hidden="true" /> {t('player.bridge')}
              </button>
            </div>
          )}
          {plane && (
            <div
              className="pz-stick pitch"
              aria-label={t('player.pitchRudder')}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                nose(e)
              }}
              onPointerMove={nose}
              onLostPointerCapture={(e) => {
                const game = active.current?.game
                if (game) game.pitch = game.rudder = 0
                e.currentTarget.querySelector('i')!.style.transform = 'none'
              }}
            >
              <i />
            </div>
          )}
          {level.widgets && (
            <GameWidgets
              widgets={level.widgets}
              hud={hud}
              press={(w, item) => {
                const g = active.current?.game
                if (!g) return
                g.round.press(w.id, item)
                if (w.kind === 'menu' && g.round.status === 'playing') {
                  menuFor(w)
                  setPause(true)
                }
              }}
            />
          )}
          <div
            className="pz-stick"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              const r = e.currentTarget.getBoundingClientRect()
              move((e.clientX - r.left - 55) / 36, (e.clientY - r.top - 55) / 36)
            }}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
              const r = e.currentTarget.getBoundingClientRect()
              move((e.clientX - r.left - 55) / 36, (e.clientY - r.top - 55) / 36)
            }}
            onLostPointerCapture={() => move(0, 0)}
          >
            <i style={{ transform: 'translate(' + stick.x * 32 + 'px,' + stick.z * 32 + 'px)' }} />
          </div>
          {(hud?.driving || hud?.nearby) && (
            <button
              className="jump board"
              disabled={hud.driving && hud.speed > 3}
              onClick={() => active.current?.game.round.toggleVehicle()}
            >
              {hud.driving ? <LogOut size={15} aria-hidden="true" /> : <Car size={15} aria-hidden="true" />}{' '}
              {hud.driving ? t('player.dismount') : t('player.board')}
              {!window.matchMedia('(pointer: coarse)').matches && ' · E'}
            </button>
          )}
          {hud?.driving ? (
            <button
              className="jump"
              onPointerDown={(ev) => {
                ev.currentTarget.setPointerCapture(ev.pointerId)
                if (active.current) active.current.game.brake = true
              }}
              onLostPointerCapture={() => {
                if (active.current) active.current.game.brake = false
              }}
            >
              <OctagonX size={15} aria-hidden="true" />{' '}
              {level.vehicle?.kind === 'ship' || level.vehicle?.kind === 'boat'
                ? t('player.reverseThrust')
                : t('player.brake')}
            </button>
          ) : (
            <>
              <button
                className="jump fast"
                aria-pressed={fast}
                title="Shift"
                onClick={() => {
                  if (active.current) active.current.game.sprint = !fast
                  toggleFast(!fast)
                }}
              >
                <Zap size={15} aria-hidden="true" /> {t('player.sprint')}
              </button>
              <button
                className="jump"
                aria-label={t('player.jump')}
                onPointerDown={() => active.current?.game.round.jump()}
              >
                <ArrowUp size={15} aria-hidden="true" /> {t('player.jump')}
              </button>
            </>
          )}
          <strong
            className="pz-tip"
            style={ui && !ui.tips && !hud?.message ? { display: 'none' } : undefined}
          >
            {hud?.message ||
              (ui?.hint &&
              !hud?.locked &&
              !hud?.boost &&
              !hud?.driving &&
              (hud?.score ?? 0) < level.goal
                ? ui.hint
                : '') ||
              (level.vehicle && hud?.driving
                ? window.matchMedia('(pointer: coarse)').matches
                  ? plane
                    ? t('player.hint.planeTouch')
                    : t('player.hint.driveTouch')
                  : plane
                    ? t('player.hint.planeKeys')
                    : level.vehicle.kind === 'ship'
                      ? t('player.hint.shipKeys')
                      : level.vehicle.kind === 'boat'
                        ? t('player.hint.boatKeys')
                        : t('player.hint.driveKeys')
                : level.coast
                  ? hud?.locked
                    ? t('player.hint.coastLocked')
                    : hud?.driving
                      ? window.matchMedia('(pointer: coarse)').matches
                        ? t('player.hint.coastTouch')
                        : t('player.hint.driveKeys')
                      : (hud?.score ?? 0) >= level.goal
                        ? t('player.hint.coastFinish')
                        : t('player.hint.coastGates')
                  : hud?.locked
                    ? t('player.hint.locked')
                    : hud?.boost
                      ? t('player.hint.boost')
                      : (hud?.score ?? 0) >= level.goal
                        ? t('player.hint.gate')
                        : t('player.hint.collect'))}
          </strong>
        </>
      )}
      {(pause || ended || error) && (
        <div className="pz-scrim">
          <div
            className={pausedBy && pause ? 'game-menu theme-' + pausedBy.style : undefined}
            style={
              pausedBy && pause
                ? ({ '--accent-menu': pausedBy.accent } as React.CSSProperties)
                : undefined
            }
          >
            <h2>
              {error ||
                (ended
                  ? hud?.status === 'won'
                    ? t('player.won')
                    : t('player.gameOver')
                  : menu?.title || t('player.paused'))}
            </h2>
            {pause && !ended && !error && (
              <div className="pause-quality">
                <label>
                  {t('player.graphicsQuality')}
                  <select
                    value={graphics.profile}
                    onChange={(e) => changeQuality(e.target.value as Graphics['profile'])}
                  >
                    {Object.entries(profiles).map(([key, name]) => (
                      <option key={key} value={key}>
                        {t('profile.' + (key === 'battery' ? 'eco' : key), undefined, name)}
                      </option>
                    ))}
                  </select>
                </label>
                <small>
                  {t(
                    'profile.' + (limits.profile === 'battery' ? 'eco' : limits.profile),
                    undefined,
                    profiles[limits.profile],
                  )}{' '}
                  · {t('player.maxPixels', { mp: (limits.pixels / 1e6).toFixed(2) })}
                </small>
              </div>
            )}
            {!error && (
              <button onClick={ended ? again : () => setPause(false)}>
                <Play size={16} />
                {ended ? t('player.playAgain') : menu?.resume || t('player.resume')}
              </button>
            )}
            {menu?.restart && !error && (
              <button onClick={again}>
                <RotateCcw size={16} aria-hidden="true" />
                {t('player.restartFromBeginning')}
              </button>
            )}
            <button onClick={close}>
              <LogOut size={16} aria-hidden="true" />
              {menu?.exit || t('player.quit')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
export function Launcher() {
  const { t } = useI18n()
  const [game, setGame] = useState<Level>()
  const [error, setError] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const [library, setLibrary] = useState<Awaited<ReturnType<typeof listGames>>>([])
  const refresh = () =>
    listGames()
      .then(setLibrary)
      .catch(() => setError(t('player.libraryError')))
  useEffect(() => {
    void refresh()
    const params = new URLSearchParams(location.search)
    const rig = params.get('vehicle')
    if (params.has('xr')) setGame(spatialLab())
    else if (rig === 'truck' || rig === 'plane' || rig === 'boat' || rig === 'ship')
      setGame(training(rig))
    else if (params.has('land')) setGame(highlands())
    else if (params.has('coast') || params.has('cinema'))
      void coast()
        .then((level) => setGame(params.has('cinema') ? cinematic(level) : level))
        .catch((e) => setError(String(e)))
  }, [])
  if (game) return <Player level={game} close={() => setGame(undefined)} />
  return (
    <div className="pz-play pz-launch">
      <div style={{ position: 'absolute', top: 16, right: 16 }}>
        <LanguagePicker />
      </div>
      <Gamepad2 size={58} color="#b1a4ff" />
      <h1>Poyraz Arcade</h1>
      <button onClick={() => file.current?.click()}>
        <FolderOpen size={18} />
        {t('player.openPackage')}
      </button>
      <input
        ref={file}
        aria-label={t('player.gameFile')}
        hidden
        type="file"
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (f)
            try {
              const level = await openGame(f)
              try {
                await install(f, level.name)
                void refresh()
              } catch {
                setError(t('player.installWarn'))
                setGame(level)
                return
              }
              setGame(level)
              setError('')
            } catch (err) {
              setError((err as Error).message)
            }
        }}
      />
      <button onClick={() => setGame(spatialLab())}>
        <Glasses size={17} aria-hidden="true" /> {t('tpl.xr')}
      </button>
      <button
        onClick={() =>
          void coast()
            .then(setGame)
            .catch((e) => setError(String(e)))
        }
      >
        <Waves size={17} aria-hidden="true" />
        {t('tpl.coast')}
      </button>
      <button
        onClick={() =>
          void coast()
            .then((l) => setGame(cinematic(l)))
            .catch((e) => setError(String(e)))
        }
      >
        <Film size={17} aria-hidden="true" /> {t('tpl.cinemaCoast')}
      </button>
      <button onClick={() => (location.search = '?carrier')}>
        <PlaneTakeoff size={17} aria-hidden="true" /> {t('tpl.carrier')}
      </button>
      <button onClick={() => setGame(highlands())}>
        <Trees size={17} aria-hidden="true" /> {t('tpl.land')}
      </button>
      {(
        [
          ['truck', 'tpl.truck', Truck],
          ['plane', 'tpl.plane', Plane],
          ['boat', 'tpl.boat', Anchor],
          ['ship', 'tpl.ship', Ship],
        ] as const
      ).map(([kind, titleKey, Icon]) => (
        <button key={kind} onClick={() => setGame(training(kind))}>
          <Icon size={17} aria-hidden="true" /> {t(titleKey)}
        </button>
      ))}
      <button onClick={() => setGame(preset())}>
        <Gem size={17} aria-hidden="true" />
        {t('tpl.forest')}
      </button>
      {library.length > 0 && (
        <section className="installed">
          <small>{t('player.installedTitle')}</small>
          {library.map((item) => (
            <div key={item.id}>
              <button
                onClick={async () => {
                  try {
                    setGame(await openGame(item.file))
                  } catch (err) {
                    setError((err as Error).message)
                  }
                }}
              >
                {item.name}
              </button>
              <button
                aria-label={t('player.removePackage', { name: item.name })}
                title={t('player.removeDevice')}
                onClick={async () => {
                  try {
                    await forget(item.id)
                    void refresh()
                  } catch {
                    setError(t('player.removeError'))
                  }
                }}
              >
                <X size={15} />
              </button>
            </div>
          ))}
        </section>
      )}
      <small>{error || '.poygame · Engine 11 · WebXR'}</small>
    </div>
  )
}
