import { z } from 'zod'
import { graph, events, block, type Graph, type Op } from './graph.ts'
export const symbolNames = {
  heart: 'Sağlık',
  shield: 'Zırh',
  kit: 'İlk yardım',
  bolt: 'Enerji',
  sword: 'Kılıç',
  target: 'Hedef',
  scan: 'Tarama',
  cross: 'Nişangâh',
  star: 'Yıldız',
  award: 'Madalyon',
  trophy: 'Kupa',
  coin: 'Para',
  gem: 'Kristal',
  key: 'Anahtar',
  bag: 'Çanta',
  box: 'Kutu',
  anchor: 'Çapa',
  ship: 'Gemi',
  waves: 'Deniz',
  helm: 'Dümen',
  plane: 'Uçak',
  car: 'Araç',
  fuel: 'Yakıt',
  speed: 'Hız',
  compass: 'Pusula',
  pin: 'Konum',
  map: 'Harita',
  flag: 'Bayrak',
  sun: 'Güneş',
  moon: 'Ay',
  storm: 'Fırtına',
  snow: 'Kar',
  wind: 'Rüzgâr',
  clock: 'Saat',
  altitude: 'İrtifa',
  sound: 'Ses',
  settings: 'Ayarlar',
  play: 'Oynat',
  pause: 'Duraklat',
  menu: 'Menü',
}
export type SymbolKey = keyof typeof symbolNames
export const meters = {
  speed: 'Hız',
  knots: 'Deniz hızı',
  heading: 'Pusula',
  altitude: 'İrtifa',
  clock: 'Saat',
  wind: 'Rüzgâr',
  throttle: 'Gaz',
  depth: 'Derinlik',
}
export type Meter = keyof typeof meters
export const widgetNames = {
  icon: 'İkon',
  gauge: 'Gösterge',
  button: 'Buton',
  menu: 'Menü',
  health: 'Can barı',
  inventory: 'Envanter',
  text: 'Metin',
  score: 'Puan',
  panel: 'Panel',
}
export const itemNames = { gem: 'Kristal', key: 'Anahtar', potion: 'İksir' }
export type Item = keyof typeof itemNames
export type WidgetKind = keyof typeof widgetNames
export const themesUI = { tactical: 'Taktik', glass: 'Cam', ember: 'Köz' }
const unit = z.number().min(0).max(100)
export const interactive = (kind: WidgetKind) =>
  kind === 'button' || kind === 'menu' || kind === 'inventory'
export const widgetSchema = z
  .strictObject({
    id: z.string().uuid(),
    kind: z.enum(Object.keys(widgetNames) as WidgetKind[]),
    symbol: z.enum(Object.keys(symbolNames) as SymbolKey[]).optional(),
    meter: z.enum(Object.keys(meters) as Meter[]).optional(),
    label: z.string().max(64),
    x: unit,
    y: unit,
    w: z.int().min(80).max(640),
    h: z.int().min(36).max(360),
    accent: z.string().regex(/^#[0-9a-f]{6}$/i),
    style: z.enum(['glass', 'tactical', 'ember']),
    opacity: z.int().min(10).max(100),
    font: z.int().min(10).max(40),
    menu: z
      .strictObject({
        title: z.string().max(48),
        resume: z.string().max(24),
        exit: z.string().max(24),
        restart: z.boolean(),
        start: z.boolean(),
      })
      .optional(),
    graph: graph.optional(),
  })
  .refine(
    (w) =>
      !w.graph ||
      (interactive(w.kind) &&
        w.graph.nodes.every((n) =>
          events.includes(n.op)
            ? n.op === 'press'
            : !['remove', 'playClip', 'resumeMotion'].includes(n.op),
        )),
  )
export const widgetsSchema = z
  .array(widgetSchema)
  .max(32)
  .refine(
    (ws) =>
      new Set(ws.map((w) => w.id)).size === ws.length &&
      ws.filter((w) => w.menu?.start).length <= 1,
  )
export type Widget = z.infer<typeof widgetSchema>
export const menuDefaults = {
  title: 'Oyun duraklatıldı',
  resume: 'Devam et',
  exit: 'Çıkış',
  restart: true,
  start: false,
}
export const clickPresets = {
  aid: 'Kristalle iyileş',
  leap: 'Zıplat',
  heal: 'Can yenile',
  reward: 'Kristal ver',
  dash: 'Hızlandır',
  ping: 'Mesaj göster',
  victory: 'Bölümü bitir',
}
export function clickGraph(name: string): Graph {
  if (name === 'aid') {
    const a = block('press', 20, 100),
      b = block('hasItem', 300, 100),
      c = block('takeItem', 580, 20),
      d = block('heal', 860, 20, 25),
      e = block('message', 580, 245, 1, 'Bir kristal gerekiyor.')
    return {
      nodes: [a, b, c, d, e],
      edges: [
        { from: a.id, to: b.id, port: 'next' },
        { from: b.id, to: c.id, port: 'next' },
        { from: c.id, to: d.id, port: 'next' },
        { from: b.id, to: e.id, port: 'else' },
      ],
    }
  }
  const ops: Record<string, Op> = {
    leap: 'jump',
    heal: 'heal',
    reward: 'giveItem',
    dash: 'speed',
    ping: 'message',
    victory: 'win',
  }
  const a = block('press', 30, 120),
    b = block(
      ops[name] ?? 'message',
      330,
      120,
      name === 'heal' ? 25 : name === 'leap' ? 8 : name === 'dash' ? 4 : 1,
      'Hazır!',
    )
  return { nodes: [a, b], edges: [{ from: a.id, to: b.id, port: 'next' }] }
}
export function widget(kind: WidgetKind, x = 50, y = 50): Widget {
  const sizes = {
    icon: [80, 72],
    gauge: [148, 52],
    button: [144, 48],
    health: [226, 58],
    inventory: [212, 76],
    text: [222, 44],
    menu: [128, 46],
    panel: [264, 158],
    score: [120, 46],
  } as const
  const [w, h] = sizes[kind]
  return {
    id: crypto.randomUUID(),
    kind,
    ...(kind === 'icon'
      ? { symbol: 'compass' as const }
      : kind === 'gauge'
        ? { meter: 'speed' as const, symbol: 'speed' as const }
        : {}),
    x,
    y,
    w,
    h,
    label:
      kind === 'button'
        ? 'Zıpla'
        : kind === 'text'
          ? 'Yeni görev'
          : kind === 'health'
            ? 'Sağlık'
            : widgetNames[kind],
    style: 'tactical',
    accent: kind === 'health' ? '#60e3b4' : '#e5bb70',
    font: 14,
    opacity: 96,
    graph: kind === 'button' ? clickGraph('leap') : undefined,
  }
}
export function widgetKit(style: Widget['style']) {
  const kit = [
    widget('health', 3, 4),
    widget('inventory', 97, 4),
    widget('menu', 3, 95),
    { ...widget('button', 97, 95), label: 'İlk yardım', graph: clickGraph('heal') },
  ]
  return kit.map((w) => ({
    ...w,
    style,
    accent: style === 'glass' ? '#8ddaff' : style === 'ember' ? '#ff8458' : w.accent,
  }))
}

export const instruments: Record<Meter, SymbolKey> = {
  speed: 'speed',
  knots: 'ship',
  heading: 'compass',
  altitude: 'altitude',
  clock: 'clock',
  wind: 'wind',
  throttle: 'fuel',
  depth: 'waves',
}
export function dial(meter: Meter, x = 50, y = 50): Widget {
  return {
    ...widget('gauge', x, y),
    label: meters[meter],
    meter,
    symbol: instruments[meter],
    accent: '#6ae5ce',
  }
}
export const dashboards = {
  deniz: ['knots', 'heading', 'depth', 'wind'],
  ucus: ['altitude', 'speed', 'heading', 'throttle'],
  surus: ['speed', 'heading', 'clock', 'throttle'],
} as const
export function dashboard(key: keyof typeof dashboards) {
  return dashboards[key].map((m, i) => ({
    ...dial(m, i % 2 ? 98 : 2, i < 2 ? 21 : 64),
    style:
      key === 'ucus'
        ? ('glass' as const)
        : key === 'surus'
          ? ('ember' as const)
          : ('tactical' as const),
  }))
}
