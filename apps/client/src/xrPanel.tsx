import { useEffect, useState } from 'react'
import {
  Camera,
  Compass,
  Crosshair,
  Footprints,
  Glasses,
  Hand,
  RotateCw,
  ScanEye,
  Sparkles,
} from 'lucide-react'
import { defaultXR, arTabletopXR, vrRoomScaleXR, type XRSettings } from '@platform/runtime/xr'
import type { Level } from '@platform/runtime/format'
import type { XRCapabilities, XRPreviewMode } from '@platform/engine/xr'
import { useI18n } from './i18n'

async function probeCapabilities(): Promise<XRCapabilities> {
  const nav = navigator as Navigator & {
    xr?: { isSessionSupported?: (mode: 'immersive-vr' | 'immersive-ar') => Promise<boolean> }
  }
  if (!nav.xr?.isSessionSupported) {
    return { webxr: false, vr: false, ar: false, hitTest: false, handTracking: false }
  }
  const [vr, ar] = await Promise.all([
    nav.xr.isSessionSupported('immersive-vr').catch(() => false),
    nav.xr.isSessionSupported('immersive-ar').catch(() => false),
  ])
  return { webxr: true, vr, ar, hitTest: ar, handTracking: vr || ar }
}

export function XRPanel({
  level,
  edit,
  previewMode,
  setPreviewMode,
}: {
  level: Level
  edit: (next: Level) => void
  previewMode?: XRPreviewMode
  setPreviewMode?: (mode: XRPreviewMode) => void
}) {
  const { t } = useI18n()
  const xr = level.xr ?? defaultXR
  const [caps, setCaps] = useState<XRCapabilities>({
    webxr: false,
    vr: false,
    ar: false,
    hitTest: false,
    handTracking: false,
  })

  useEffect(() => {
    let active = true
    void probeCapabilities().then((result) => {
      if (active) setCaps(result)
    })
    return () => {
      active = false
    }
  }, [])

  const patch = (changes: Partial<XRSettings>) =>
    edit({ ...level, xr: { ...xr, ...changes } })

  return (
    <section className="xr-panel">
      <h3>
        <Glasses /> {t('xr.panelTitle')}
      </h3>
      <div className="xr-status-row">
        <span>{t('xr.deviceStatus')}</span>
        <span className="xr-badges">
          <b className={caps.vr ? 'ok' : ''}>VR: {caps.vr ? t('xr.supported') : t('xr.notDetected')}</b>
          <b className={caps.ar ? 'ok' : ''}>AR: {caps.ar ? t('xr.supported') : t('xr.notDetected')}</b>
        </span>
      </div>
      <label className="prop">
        <span>{t('xr.enable')}</span>
        <input
          type="checkbox"
          className="switch"
          checked={xr.enabled}
          onChange={() => patch({ enabled: !xr.enabled })}
        />
      </label>
      {xr.enabled && (
        <>
          <div className="xr-presets">
            <button type="button" onClick={() => patch(vrRoomScaleXR)}>
              <Glasses size={14} /> {t('xr.scalePreset.room')}
            </button>
            <button type="button" onClick={() => patch(arTabletopXR)}>
              <ScanEye size={14} /> {t('xr.scalePreset.mini')}
            </button>
          </div>
          <label className="prop">
            <span>{t('xr.allowVR')}</span>
            <input
              type="checkbox"
              className="switch"
              checked={xr.vr}
              onChange={() => patch({ vr: !xr.vr })}
            />
          </label>
          <label className="prop">
            <span>{t('xr.allowAR')}</span>
            <input
              type="checkbox"
              className="switch"
              checked={xr.ar}
              onChange={() => patch({ ar: !xr.ar })}
            />
          </label>
          <label className="prop">
            <span>
              <Compass size={14} aria-hidden="true" /> {t('xr.referenceSpace')}
            </span>
            <select
              value={xr.referenceSpace}
              onChange={(e) =>
                patch({ referenceSpace: e.target.value as XRSettings['referenceSpace'] })
              }
            >
              <option value="local-floor">{t('xr.space.local-floor')}</option>
              <option value="local">{t('xr.space.local')}</option>
              <option value="bounded-floor">{t('xr.space.bounded-floor')}</option>
            </select>
          </label>
          <label className="prop">
            <span>
              <Footprints size={14} aria-hidden="true" /> {t('xr.locomotion')}
            </span>
            <select
              value={xr.locomotion}
              onChange={(e) =>
                patch({ locomotion: e.target.value as XRSettings['locomotion'] })
              }
            >
              <option value="both">{t('xr.locomotion.both')}</option>
              <option value="teleport">{t('xr.locomotion.teleport')}</option>
              <option value="smooth">{t('xr.locomotion.smooth')}</option>
            </select>
          </label>
          <label className="land-slider">
            {t('xr.worldScale')}
            <output>{xr.worldScale.toFixed(2)}x</output>
            <input
              type="range"
              min="0.05"
              max="2"
              step="0.05"
              value={xr.worldScale}
              onChange={(e) => patch({ worldScale: e.target.valueAsNumber })}
            />
          </label>
          <label className="land-slider">
            {t('xr.eyeHeight')}
            <output>{xr.eyeHeight.toFixed(2)} m</output>
            <input
              type="range"
              min="0.5"
              max="2.5"
              step="0.05"
              value={xr.eyeHeight}
              onChange={(e) => patch({ eyeHeight: e.target.valueAsNumber })}
            />
          </label>
          <label className="prop">
            <span>
              <Camera size={14} aria-hidden="true" /> {t('xr.passthrough')}
            </span>
            <input
              type="checkbox"
              className="switch"
              checked={xr.arPassthrough}
              onChange={() => patch({ arPassthrough: !xr.arPassthrough })}
            />
          </label>
          <label className="prop">
            <span>
              <Crosshair size={14} aria-hidden="true" /> {t('xr.hitTest')}
            </span>
            <input
              type="checkbox"
              className="switch"
              checked={xr.arHitTest}
              onChange={() => patch({ arHitTest: !xr.arHitTest })}
            />
          </label>
          <label className="prop">
            <span>
              <Hand size={14} aria-hidden="true" /> {t('xr.handTracking')}
            </span>
            <input
              type="checkbox"
              className="switch"
              checked={xr.handTracking}
              onChange={() => patch({ handTracking: !xr.handTracking })}
            />
          </label>
          <label className="prop">
            <span>
              <RotateCw size={14} aria-hidden="true" /> {t('xr.comfortTurn')}
            </span>
            <input
              type="checkbox"
              className="switch"
              checked={xr.comfortTurn}
              onChange={() => patch({ comfortTurn: !xr.comfortTurn })}
            />
          </label>
        </>
      )}
      {setPreviewMode && (
        <label className="prop">
          <span>
            <Sparkles size={13} /> {t('xr.previewMode')}
          </span>
          <select
            value={previewMode ?? 'off'}
            onChange={(e) => setPreviewMode(e.target.value as XRPreviewMode)}
          >
            <option value="off">{t('xr.preview.off')}</option>
            <option value="vr">{t('xr.preview.vr')}</option>
            <option value="ar">{t('xr.preview.ar')}</option>
          </select>
        </label>
      )}
      <p className="xr-help">{t('xr.help')}</p>
    </section>
  )
}
