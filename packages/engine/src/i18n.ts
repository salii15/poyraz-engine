export const DEFAULT_LOCALE = 'en' as const

export const SUPPORTED_LOCALES = ['en', 'tr', 'es', 'de', 'fr', 'ja'] as const
export type Locale = (typeof SUPPORTED_LOCALES)[number]

export interface LocaleMeta {
  code: Locale
  name: string
  nativeName: string
  dir: 'ltr' | 'rtl'
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  en: { code: 'en', name: 'English', nativeName: 'English', dir: 'ltr' },
  tr: { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', dir: 'ltr' },
  es: { code: 'es', name: 'Spanish', nativeName: 'Español', dir: 'ltr' },
  de: { code: 'de', name: 'German', nativeName: 'Deutsch', dir: 'ltr' },
  fr: { code: 'fr', name: 'French', nativeName: 'Français', dir: 'ltr' },
  ja: { code: 'ja', name: 'Japanese', nativeName: '日本語', dir: 'ltr' },
}

export type TranslationParams = Record<string, string | number>
export type Messages = Record<string, string>
export type LocaleListener = (locale: Locale) => void

export const STORAGE_KEY = 'poyraz.locale'

export function isLocale(value: string): value is Locale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value)
}

export function normalizeLocale(input?: string | null): Locale {
  if (!input) return DEFAULT_LOCALE
  const trimmed = input.trim().toLowerCase()
  if (isLocale(trimmed)) return trimmed
  const base = trimmed.split(/[-_]/)[0]
  if (base && isLocale(base)) return base
  return DEFAULT_LOCALE
}

export function detectInitialLocale(options?: {
  search?: string
  storage?: Pick<Storage, 'getItem'> | null
}): Locale {
  const search =
    options?.search ?? (typeof location !== 'undefined' ? location.search : '')
  if (search) {
    const param = new URLSearchParams(search).get('lang')
    if (param) return normalizeLocale(param)
  }
  try {
    const store =
      options && 'storage' in options
        ? options.storage
        : typeof localStorage !== 'undefined'
          ? localStorage
          : null
    const saved = store?.getItem(STORAGE_KEY)
    if (saved) return normalizeLocale(saved)
  } catch {
    // Storage may be unavailable in restricted contexts.
  }
  return DEFAULT_LOCALE
}

function interpolate(template: string, params?: TranslationParams): string {
  if (!params) return template
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key: string) => {
    const value = params[key]
    return value === undefined ? match : String(value)
  })
}

const coreCatalogs: Record<Locale, Messages> = {
  en: {
    'engine.webglUnavailable': 'WebGL 2 is not available on this device.',
    'engine.contextLost': 'Graphics context was lost.',
    'engine.cannotRestart': 'This engine session cannot be restarted.',
    'xr.unsupported': 'WebXR is not supported on this browser or device.',
    'xr.vrUnsupported': 'Immersive VR is not supported on this device.',
    'xr.arUnsupported': 'Immersive AR is not supported on this device.',
    'xr.sessionActive': 'An XR session is already active.',
    'xr.sessionFailed': 'Failed to start XR session: {reason}',
    'xr.enterVR': 'Enter VR',
    'xr.enterAR': 'Enter AR',
    'xr.exitXR': 'Exit XR',
    'xr.ready': 'XR Ready',
    'xr.activeVR': 'VR Active',
    'xr.activeAR': 'AR Active',
    'xr.previewStereo': 'VR Preview',
    'xr.previewAR': 'AR Preview',
  },
  tr: {
    'engine.webglUnavailable': 'Bu cihazda WebGL 2 kullanılamıyor.',
    'engine.contextLost': 'Grafik bağlantısı kesildi.',
    'engine.cannotRestart': 'Bu motor oturumu yeniden başlatılamaz.',
    'xr.unsupported': 'Bu tarayıcı veya cihaz WebXR desteklemiyor.',
    'xr.vrUnsupported': 'Bu cihazda sarmalayıcı VR desteklenmiyor.',
    'xr.arUnsupported': 'Bu cihazda sarmalayıcı AR desteklenmiyor.',
    'xr.sessionActive': 'Zaten aktif bir XR oturumu var.',
    'xr.sessionFailed': 'XR oturumu başlatılamadı: {reason}',
    'xr.enterVR': 'VR Başlat',
    'xr.enterAR': 'AR Başlat',
    'xr.exitXR': 'XR Çıkış',
    'xr.ready': 'XR Hazır',
    'xr.activeVR': 'VR Aktif',
    'xr.activeAR': 'AR Aktif',
    'xr.previewStereo': 'VR Önizleme',
    'xr.previewAR': 'AR Önizleme',
  },
  es: {
    'engine.webglUnavailable': 'WebGL 2 no está disponible en este dispositivo.',
    'engine.contextLost': 'Se perdió el contexto gráfico.',
    'engine.cannotRestart': 'Esta sesión del motor no se puede reiniciar.',
    'xr.unsupported': 'WebXR no es compatible con este navegador o dispositivo.',
    'xr.vrUnsupported': 'La realidad virtual inmersiva no es compatible con este dispositivo.',
    'xr.arUnsupported': 'La realidad aumentada inmersiva no es compatible con este dispositivo.',
    'xr.sessionActive': 'Ya hay una sesión XR activa.',
    'xr.sessionFailed': 'Error al iniciar la sesión XR: {reason}',
    'xr.enterVR': 'Entrar en VR',
    'xr.enterAR': 'Entrar en AR',
    'xr.exitXR': 'Salir de XR',
    'xr.ready': 'XR Listo',
    'xr.activeVR': 'VR Activo',
    'xr.activeAR': 'AR Activo',
    'xr.previewStereo': 'Vista previa VR',
    'xr.previewAR': 'Vista previa AR',
  },
  de: {
    'engine.webglUnavailable': 'WebGL 2 ist auf diesem Gerät nicht verfügbar.',
    'engine.contextLost': 'Der Grafikkontext ging verloren.',
    'engine.cannotRestart': 'Diese Engine-Sitzung kann nicht neu gestartet werden.',
    'xr.unsupported': 'WebXR wird in diesem Browser oder auf diesem Gerät nicht unterstützt.',
    'xr.vrUnsupported': 'Immersives VR wird auf diesem Gerät nicht unterstützt.',
    'xr.arUnsupported': 'Immersives AR wird auf diesem Gerät nicht unterstützt.',
    'xr.sessionActive': 'Eine XR-Sitzung ist bereits aktiv.',
    'xr.sessionFailed': 'XR-Sitzung konnte nicht gestartet werden: {reason}',
    'xr.enterVR': 'VR starten',
    'xr.enterAR': 'AR starten',
    'xr.exitXR': 'XR beenden',
    'xr.ready': 'XR Bereit',
    'xr.activeVR': 'VR Aktiv',
    'xr.activeAR': 'AR Aktiv',
    'xr.previewStereo': 'VR-Vorschau',
    'xr.previewAR': 'AR-Vorschau',
  },
  fr: {
    'engine.webglUnavailable': 'WebGL 2 n’est pas disponible sur cet appareil.',
    'engine.contextLost': 'Le contexte graphique a été perdu.',
    'engine.cannotRestart': 'Cette session du moteur ne peut pas être redémarrée.',
    'xr.unsupported': 'WebXR n’est pas pris en charge sur ce navigateur ou cet appareil.',
    'xr.vrUnsupported': 'La VR immersive n’est pas prise en charge sur cet appareil.',
    'xr.arUnsupported': 'La RA immersive n’est pas prise en charge sur cet appareil.',
    'xr.sessionActive': 'Une session XR est déjà active.',
    'xr.sessionFailed': 'Impossible de démarrer la session XR : {reason}',
    'xr.enterVR': 'Lancer VR',
    'xr.enterAR': 'Lancer AR',
    'xr.exitXR': 'Quitter XR',
    'xr.ready': 'XR Prêt',
    'xr.activeVR': 'VR Actif',
    'xr.activeAR': 'AR Actif',
    'xr.previewStereo': 'Aperçu VR',
    'xr.previewAR': 'Aperçu AR',
  },
  ja: {
    'engine.webglUnavailable': 'このデバイスでは WebGL 2 を利用できません。',
    'engine.contextLost': 'グラフィックスコンテキストが失われました。',
    'engine.cannotRestart': 'このエンジンセッションは再起動できません。',
    'xr.unsupported': 'このブラウザまたはデバイスは WebXR に対応していません。',
    'xr.vrUnsupported': 'このデバイスは没入型 VR に対応していません。',
    'xr.arUnsupported': 'このデバイスは没入型 AR に対応していません。',
    'xr.sessionActive': 'XR セッションはすでにアクティブです。',
    'xr.sessionFailed': 'XR セッションの開始に失敗しました: {reason}',
    'xr.enterVR': 'VR を開始',
    'xr.enterAR': 'AR を開始',
    'xr.exitXR': 'XR を終了',
    'xr.ready': 'XR 準備完了',
    'xr.activeVR': 'VR アクティブ',
    'xr.activeAR': 'AR アクティブ',
    'xr.previewStereo': 'VR プレビュー',
    'xr.previewAR': 'AR プレビュー',
  },
}

export class I18n {
  private locale: Locale
  private readonly catalogs = new Map<Locale, Messages>()
  private readonly listeners = new Set<LocaleListener>()

  constructor(initialLocale?: Locale) {
    for (const code of SUPPORTED_LOCALES) {
      this.catalogs.set(code, { ...coreCatalogs[code] })
    }
    this.locale = initialLocale ?? detectInitialLocale()
    this.syncDocument()
  }

  getLocale(): Locale {
    return this.locale
  }

  setLocale(next: Locale, persist = true) {
    const normalized = normalizeLocale(next)
    if (normalized === this.locale) {
      this.syncDocument()
      return
    }
    this.locale = normalized
    this.syncDocument()
    if (persist) {
      try {
        if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, normalized)
      } catch {
        // Ignore storage write errors in private/restricted environments.
      }
    }
    for (const listener of this.listeners) listener(normalized)
  }

  register(locale: Locale, messages: Messages) {
    const existing = this.catalogs.get(locale) ?? {}
    this.catalogs.set(locale, { ...existing, ...messages })
  }

  registerAll(bundle: Partial<Record<Locale, Messages>>) {
    for (const [locale, messages] of Object.entries(bundle)) {
      if (isLocale(locale) && messages) this.register(locale, messages)
    }
  }

  t(key: string, params?: TranslationParams, fallback?: string): string {
    const active = this.catalogs.get(this.locale)?.[key]
    if (active !== undefined) return interpolate(active, params)
    const english = this.catalogs.get(DEFAULT_LOCALE)?.[key]
    if (english !== undefined) return interpolate(english, params)
    return interpolate(fallback ?? key, params)
  }

  subscribe(listener: LocaleListener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private syncDocument() {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.lang = this.locale
      document.documentElement.dir = LOCALE_META[this.locale].dir
    }
  }
}

export const i18n = new I18n()

export const t = (key: string, params?: TranslationParams, fallback?: string) =>
  i18n.t(key, params, fallback)
export const getLocale = () => i18n.getLocale()
export const setLocale = (locale: Locale, persist = true) => i18n.setLocale(locale, persist)
export const registerMessages = (bundle: Partial<Record<Locale, Messages>>) =>
  i18n.registerAll(bundle)
