import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Activity,
  ChartNoAxesColumn,
  ChevronDown,
  Hand,
  Maximize,
  Minimize,
  Moon,
  Mouse,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { Engine, type FrameStats, type Quality } from '@platform/engine'
import { Island, type Sky } from '@platform/island'
import '@fontsource-variable/manrope'
import './style.css'

const skies = [
  ['day', 'Day', Sun],
  ['sunset', 'Sunset', Sunset],
  ['night', 'Night', Moon],
] as const
const qualityLevels = [
  ['low', 'Low'],
  ['auto', 'Auto'],
  ['high', 'High'],
] as const

function App() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const runtime = useRef<{ engine: Engine; game: Island } | null>(null)
  const [stats, setStats] = useState<FrameStats>()
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [sky, setSky] = useState<Sky>('day')
  const [paused, setPaused] = useState(false)
  const [audio, setAudio] = useState(false)
  const [panel, setPanel] = useState(false)
  const [full, setFull] = useState(false)
  const [quality, setQuality] = useState<Quality>('auto')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const onFull = () => setFull(!!document.fullscreenElement)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPanel(false)
    }
    document.addEventListener('fullscreenchange', onFull)
    window.addEventListener('keydown', onKey)
    const fail = (err: unknown) => {
      setReady(false)
      setError(err instanceof Error ? err.message : 'Failed to open scene.')
    }
    try {
      const game = new Island()
      const engine = new Engine(canvas.current!, game, { stats: setStats, error: fail })
      runtime.current = { game, engine }
      void engine.start().then((started) => {
        if (started && runtime.current?.engine === engine) setReady(true)
      })
    } catch (err) {
      fail(err)
    }
    return () => {
      document.removeEventListener('fullscreenchange', onFull)
      window.removeEventListener('keydown', onKey)
      runtime.current?.engine.dispose()
      runtime.current = null
    }
  }, [])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 2200)
    return () => clearTimeout(timer)
  }, [notice])

  function togglePause() {
    runtime.current?.engine.setPaused(!paused)
    setPaused(!paused)
  }
  async function toggleFull() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      setNotice('Fullscreen unavailable')
    }
  }
  async function toggleAudio() {
    try {
      await runtime.current?.engine.setSound(!audio)
      setAudio(!audio)
    } catch {
      setNotice('Failed to start audio')
    }
  }
  const soundLabel = audio ? 'Mute audio' : 'Enable audio'
  const screenLabel = full ? 'Exit fullscreen' : 'Fullscreen'
  const pauseLabel = paused ? 'Resume' : 'Pause'

  return (
    <main data-mode={sky}>
      <canvas
        ref={canvas}
        aria-label="Lighthouse Island 3D test scene"
        onPointerDown={() => setPanel(false)}
      />
      <header>
        <div className="brand">
          <svg width="42" height="42" viewBox="0 0 44 44" aria-hidden="true">
            <path fill="#1470ff" d="M22 1 42 12 22 23 2 12Z" />
            <path fill="#084bd8" d="M2 17 22 28 42 17V25L22 36 2 25Z" />
            <path fill="#1b97ff" d="M2 30 22 41 42 30V34L22 45 2 34Z" transform="translate(0 -1)" />
          </svg>
          <div>
            Poyraz <span>Engine</span>
          </div>
        </div>
        <div className="tools">
          <button
            className="meter surface"
            aria-label="Performance"
            aria-expanded={panel}
            onClick={() => setPanel(!panel)}
          >
            <Activity size={18} />
            <b>{paused ? 'Ⅱ' : (stats?.fps ?? '–')}</b> FPS
          </button>
          <div className="surface controls">
            <button
              disabled={!ready}
              onClick={toggleAudio}
              title={soundLabel}
              aria-label={soundLabel}
              aria-pressed={audio}
            >
              {audio ? <Volume2 /> : <VolumeX />}
            </button>
            <button
              className={panel ? 'active' : ''}
              title="Settings"
              aria-label="Settings"
              aria-expanded={panel}
              onClick={() => setPanel(!panel)}
            >
              <SlidersHorizontal />
            </button>
            {document.fullscreenEnabled && (
              <button title={screenLabel} aria-label={screenLabel} onClick={toggleFull}>
                {full ? <Minimize /> : <Maximize />}
              </button>
            )}
          </div>
        </div>
      </header>
      {panel && (
        <aside className="surface">
          <div className="row">
            <strong>Engine Settings</strong>
            <button aria-label="Close" onClick={() => setPanel(false)}>
              <X size={18} />
            </button>
          </div>
          <div className="section">
            <ChartNoAxesColumn size={16} /> Performance
          </div>
          <dl>
            <dt>Renderer</dt>
            <dd>WebGL 2</dd>
            <dt>Resolution</dt>
            <dd>{stats ? stats.width + ' × ' + stats.height : '–'}</dd>
            <dt>Draw calls</dt>
            <dd>{stats?.calls ?? '–'}</dd>
            <dt>Triangles</dt>
            <dd>{stats?.triangles.toLocaleString() ?? '–'}</dd>
          </dl>
          <label>
            Graphics Quality
            <select
              value={quality}
              onChange={(e) => {
                const value = e.target.value as Quality
                setQuality(value)
                runtime.current?.engine.setQuality(value)
              }}
            >
              {qualityLevels.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
            <ChevronDown size={17} />
          </label>
          <p>Use arrow keys to orbit. Press + and − to zoom in and out.</p>
        </aside>
      )}
      {error ? (
        <div className="message surface" role="alert">
          {error}
          <button onClick={() => location.reload()}>Retry</button>
        </div>
      ) : !ready ? (
        <div className="message surface">Loading scene…</div>
      ) : (
        <>
          <div className="title">
            <div className="eyebrow">
              <span /> TEST SCENE 01
            </div>
            <h1>Lighthouse Island</h1>
          </div>
          <div className="hint">
            <span>
              <Hand size={16} /> Drag to orbit
            </span>
            <i />
            <span>
              <Mouse size={16} /> <span className="desktop">Scroll to zoom</span>
              <span className="touch">Pinch to zoom</span>
            </span>
          </div>
          <nav className="surface" aria-label="Time of day">
            {skies.map(([id, name, Icon]) => (
              <button
                key={id}
                aria-pressed={sky === id}
                onClick={() => {
                  runtime.current?.game.setSky(id)
                  runtime.current?.engine.refresh()
                  setSky(id)
                }}
              >
                <Icon size={19} />
                {name}
              </button>
            ))}
          </nav>
          <div className="bottom controls surface">
            <button
              title="Reset camera"
              aria-label="Reset camera"
              onClick={() => {
                runtime.current?.game.reset()
                runtime.current?.engine.refresh()
                setNotice('Camera reset')
              }}
            >
              <RotateCcw />
            </button>
            <button title={pauseLabel} aria-label={pauseLabel} onClick={togglePause}>
              {paused ? <Play fill="currentColor" /> : <Pause fill="currentColor" />}
            </button>
          </div>
          {(paused || notice) && (
            <div role="status" className="toast surface">
              {paused ? 'Scene paused' : notice}
            </div>
          )}
        </>
      )}
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
