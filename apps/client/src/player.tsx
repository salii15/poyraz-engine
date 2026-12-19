import { film, defaultGraphics, profiles, budget, type Graphics } from '@platform/runtime/graphics'
import { coast } from './coast'
import { install, listGames, forget } from './installed'
import { lazy, Suspense, useState, useRef, useEffect } from 'react'
import { Engine } from '@platform/engine'
import { type Level, openGame } from '@platform/runtime/format'
import { highlands, preset, training } from '@platform/runtime/presets'
import { World, type Hud } from '@platform/runtime/world'
import {
  Volume2,
  VolumeX,
  Gem,
  FolderOpen,
  Pause,
  Play,
  RotateCcw,
  X,
  Gamepad2,
} from 'lucide-react'
import './player.css'
import { GameWidgets } from './widgets'
function cinematic(level: Level): Level {
  return { ...level, graphics: { ...defaultGraphics, ...film } }
}
const CarrierGame = lazy(() => import('./carrier').then((m) => ({ default: m.Carrier })))
type PlayProps = { level: Level; close: () => void }
export function Player({ level, close }: PlayProps) {
  if (level.carrier)
    return (
      <Suspense fallback={<div className="pz-play">Uçuş yükleniyor…</div>}>
        <CarrierGame title={level.name} close={close} config={level.carrier} />
      </Suspense>
    )
  return <ScenePlayer level={level} close={close} />
}
function ScenePlayer({ level, close }: PlayProps) {
  const screen = useRef<HTMLCanvasElement>(null)
  const active = useRef<{ game: World; engine: Engine } | null>(null)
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
        setError(error instanceof Error ? error.message : 'Grafik ayarı uygulanamadı.')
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
    const fail = (e: unknown) => setError(e instanceof Error ? e.message : 'Sahne açılamadı.')
    try {
      const engine = new Engine(screen.current!, game, { stats: () => {}, error: fail })
      active.current = { engine, game }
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
            <small>{hud?.driving ? hud.speed + ' km/sa' : 'DEVRİYE'}</small>
          ) : (
            <Gem size={21} color={ui?.accent ?? '#ffce54'} />
          )}
          {hud?.score ?? 0} / {level.goal}
        </strong>
        <div>
          <button
            title={unavailable ? 'Ses aygıtına erişilemedi' : sound ? 'Sesi kapat' : 'Sesi aç'}
            aria-label={sound ? 'Sesi kapat' : 'Sesi aç'}
            aria-pressed={sound}
            onClick={() => void toggleSound()}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          <button title="Yeniden başlat" aria-label="Yeniden başlat" onClick={again}>
            <RotateCcw />
          </button>
          <button
            aria-label="Duraklat"
            onClick={() => {
              menuFor(undefined)
              setPause(!pause)
            }}
          >
            {pause ? <Play /> : <Pause />}
          </button>
          <button aria-label="Oyundan çık" onClick={close}>
            <X />
          </button>
        </div>
      </div>
      {!ended && !pause && !error && (
        <>
          {hud?.gauges && (
            <div className="instruments">
              <output>
                {hud.shoal ? '⚠ Sığ su · ' : ''}
                {hud.gauges}
              </output>
              <button
                title="Başlangıca dön · R"
                aria-label="Aracı sıfırla"
                onClick={() => active.current?.game.round.physics.rig?.reset()}
              >
                ↺
              </button>
            </div>
          )}
          {level.vehicle?.kind === 'ship' && hud?.driving && (
            <div className="deck-switch">
              {sound && <button onClick={() => active.current?.game.horn()}>Düdük</button>}
              <button
                aria-pressed={hud.lock}
                onClick={() => {
                  const rig = active.current?.game.round.physics.rig
                  if (rig) rig.courseLock = !rig.courseLock
                }}
              >
                Rota tut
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
                Köprüüstü
              </button>
            </div>
          )}
          {plane && (
            <div
              className="pz-stick pitch"
              aria-label="İrtifa ve yön dümeni"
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
              {hud.driving ? 'İn' : 'Araca bin'}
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
              {level.vehicle?.kind === 'ship' || level.vehicle?.kind === 'boat'
                ? 'Ters itki'
                : 'Fren'}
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
                Koş
              </button>
              <button
                className="jump"
                aria-label="Zıpla"
                onPointerDown={() => active.current?.game.round.jump()}
              >
                ↑ Zıpla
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
                    ? 'Sol kol gaz ve yatış · Sağ kolu çekerek yüksel'
                    : 'İleri / geri · Yön'
                  : plane
                    ? 'W/S gaz · A/D yatış · ↓ kalkış · ↑ alçal · Q/C dümen'
                    : level.vehicle.kind === 'ship'
                      ? 'W/S makine · A/D dümen · Boşluk durdur'
                      : level.vehicle.kind === 'boat'
                        ? 'W/S itki · A/D dümen · Boşluk ters itki'
                        : 'W/S gaz ve geri · A/D yön · Boşluk fren'
                : level.coast
                  ? hud?.locked
                    ? 'Önce sarı kapılardan geç'
                    : hud?.driving
                      ? window.matchMedia('(pointer: coarse)').matches
                        ? 'Kolu ileri veya geri çek'
                        : 'W/S · Gaz ve geri　 A/D · Yön　 Boşluk · Fren'
                      : (hud?.score ?? 0) >= level.goal
                        ? 'Yeşil kapıya ulaş'
                        : 'Sarı kapılardan geç'
                  : hud?.locked
                    ? 'Önce hedef puana ulaş'
                    : hud?.boost
                      ? 'Hız arttı!'
                      : (hud?.score ?? 0) >= level.goal
                        ? 'Geçide ulaş'
                        : 'Puanları topla ve geçide ulaş')}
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
                    ? 'Kazandın!'
                    : 'Oyun bitti'
                  : menu?.title || 'Oyun duraklatıldı')}
            </h2>
            {pause && !ended && !error && (
              <div className="pause-quality">
                <label>
                  Grafik kalitesi
                  <select
                    value={graphics.profile}
                    onChange={(e) => changeQuality(e.target.value as Graphics['profile'])}
                  >
                    {Object.entries(profiles).map(([key, name]) => (
                      <option key={key} value={key}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
                <small>
                  {profiles[limits.profile]} · En fazla {(limits.pixels / 1e6).toFixed(2)} MP
                </small>
              </div>
            )}
            {!error && (
              <button onClick={ended ? again : () => setPause(false)}>
                <Play size={16} />
                {ended ? 'Tekrar oyna' : menu?.resume || 'Devam et'}
              </button>
            )}
            {menu?.restart && !error && <button onClick={again}>Baştan başlat</button>}
            <button onClick={close}>{menu?.exit || 'Çıkış'}</button>
          </div>
        </div>
      )}
    </div>
  )
}
export function Launcher() {
  const [game, setGame] = useState<Level>()
  const [error, setError] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const [library, setLibrary] = useState<Awaited<ReturnType<typeof listGames>>>([])
  const refresh = () =>
    listGames()
      .then(setLibrary)
      .catch(() => setError('Cihaz kütüphanesine erişilemiyor.'))
  useEffect(() => {
    void refresh()
    const params = new URLSearchParams(location.search)
    const rig = params.get('vehicle')
    if (rig === 'truck' || rig === 'plane' || rig === 'boat' || rig === 'ship')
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
      <Gamepad2 size={58} color="#b1a4ff" />
      <h1>Poyraz Arcade</h1>
      <button onClick={() => file.current?.click()}>
        <FolderOpen size={18} />
        Oyun paketi aç
      </button>
      <input
        ref={file}
        aria-label="Oyun dosyası"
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
                setError('Oyun açıldı ancak bu cihazda saklanamadı.')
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
      <button
        onClick={() =>
          void coast()
            .then(setGame)
            .catch((e) => setError(String(e)))
        }
      >
        <Play size={17} />
        Kıyı Tatbikatı
      </button>
      <button
        onClick={() =>
          void coast()
            .then((l) => setGame(cinematic(l)))
            .catch((e) => setError(String(e)))
        }
      >
        <Play size={17} /> Sinematik kıyı
      </button>
      <button onClick={() => (location.search = '?carrier')}>
        <Play size={17} /> Poyraz 07 · Güverte uçuşu
      </button>
      <button onClick={() => setGame(highlands())}>
        <Play size={17} /> Çam Geçidi
      </button>
      {(
        [
          ['truck', 'Dağ Sürüşü'],
          ['plane', 'Uçuş Okulu'],
          ['boat', 'Açık Deniz'],
          ['ship', 'Fener Boğazı'],
        ] as const
      ).map(([kind, title]) => (
        <button key={kind} onClick={() => setGame(training(kind))}>
          <Play size={17} /> {title}
        </button>
      ))}
      <button onClick={() => setGame(preset())}>
        <Play size={17} />
        Kristal Vadisi’ni oyna
      </button>
      {library.length > 0 && (
        <section className="installed">
          <small>Bu cihazdaki oyunlar</small>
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
                aria-label={item.name + ' paketini kaldır'}
                title="Cihazdan kaldır"
                onClick={async () => {
                  try {
                    await forget(item.id)
                    void refresh()
                  } catch {
                    setError('Paket kaldırılamadı.')
                  }
                }}
              >
                <X size={15} />
              </button>
            </div>
          ))}
        </section>
      )}
      <small>{error || '.poygame  ·  Motor 11'}</small>
    </div>
  )
}
