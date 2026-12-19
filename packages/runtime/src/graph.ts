import { z } from 'zod'
export const blocks = {
  press: 'Bileşene basıldığında',
  heal: 'Can yenile',
  damage: 'Hasar ver',
  giveItem: 'Envantere ekle',
  takeItem: 'Envanterden çıkar',
  start: 'Oyun başladığında',
  roadEnter: 'Yola girildiğinde',
  waterEnter: 'Suya girildiğinde',
  caveEnter: 'Mağaraya girildiğinde',
  caveExit: 'Mağaradan çıkıldığında',
  waterExit: 'Sudan çıkıldığında',
  roadExit: 'Yoldan çıkıldığında',
  enter: 'Temas başladığında',
  exit: 'Temas bittiğinde',
  timer: 'Belirli aralıklarla',
  board: 'Araca binildiğinde',
  dismount: 'Araçtan inildiğinde',
  idle: 'Oyuncu durduğunda',
  walk: 'Yürümeye başladığında',
  run: 'Koşmaya başladığında',
  airborne: 'Havalandığında',
  land: 'Yere indiğinde',
  playClip: 'Klip oynat',
  resumeMotion: 'Harekete dön',
  sprint: 'Koştur',
  hasItem: 'Eşya yeterli mi?',
  healthy: 'Can yeterli mi?',
  score: 'Puan yeterli mi?',
  bonus: 'Puan ekle',
  speed: 'Hızlandır',
  message: 'Mesaj göster',
  jump: 'Oyuncuyu zıplat',
  impulse: 'Yukarı it',
  remove: 'Nesneyi kaldır',
  win: 'Kazandır',
  lose: 'Kaybettir',
}
export type Op = keyof typeof blocks
export const events: Op[] = [
  'press',
  'roadEnter',
  'waterEnter',
  'caveEnter',
  'caveExit',
  'waterExit',
  'roadExit',
  'board',
  'dismount',
  'start',
  'enter',
  'exit',
  'timer',
  'idle',
  'walk',
  'run',
  'airborne',
  'land',
]
export const condition = (op: Op) => op === 'score' || op === 'healthy' || op === 'hasItem'
export const terminal: Op[] = ['win', 'lose']
export const args: Partial<Record<Op, string>> = {
  heal: 'Can',
  damage: 'Hasar',
  giveItem: 'Adet',
  takeItem: 'Adet',
  playClip: 'Süre (sn)',
  sprint: 'Süre (sn)',
  hasItem: 'En az adet',
  healthy: 'En az can',
  score: 'En az puan',
  timer: 'Aralık (sn)',
  bonus: 'Puan',
  speed: 'Süre (sn)',
  jump: 'Hız (m/sn)',
  impulse: 'İtki (N·s)',
}
const id = z.string().regex(/^[a-z0-9-]{1,48}$/)
const node = z.strictObject({
  id,
  op: z.enum(Object.keys(blocks) as Op[]),
  x: z.number().min(-10000).max(10000),
  y: z.number().min(-10000).max(10000),
  item: z.enum(['gem', 'key', 'potion']).optional(),
  clip: z.int().min(0).max(127).optional(),
  amount: z.int().min(1).max(999),
  text: z.string().max(96),
})
const edge = z.strictObject({ from: id, to: id, port: z.enum(['next', 'else']) })
const schema = z.strictObject({ nodes: z.array(node).max(48), edges: z.array(edge).max(96) })
export type Graph = z.infer<typeof schema>
export type Block = Graph['nodes'][number]
export function issue(g: Graph, complete = true) {
  if (!schema.safeParse(g).success)
    return 'En fazla 48 düğüm kullanın. Sayılar 1 ile 999 arasında olmalı.'
  const byId = new Map(g.nodes.map((b) => [b.id, b]))
  if (byId.size !== g.nodes.length) return 'Düğüm kimlikleri benzersiz olmalı.'
  const ports = new Set<string>()
  for (const e of g.edges) {
    const a = byId.get(e.from),
      b = byId.get(e.to)
    if (
      !a ||
      !b ||
      terminal.includes(a.op) ||
      events.includes(b.op) ||
      (e.port === 'else' && !condition(a.op))
    )
      return 'Geçersiz bağlantı.'
    const key = e.from + ':' + e.port
    if (ports.has(key)) return 'Bir çıkış yalnızca bir girişe bağlanabilir.'
    ports.add(key)
  }
  const visiting = new Set<string>(),
    seen = new Set<string>()
  function cycle(id: string): boolean {
    if (visiting.has(id)) return true
    if (seen.has(id)) return false
    visiting.add(id)
    if (g.edges.some((e) => e.from === id && cycle(e.to))) return true
    visiting.delete(id)
    seen.add(id)
    return false
  }
  if (g.nodes.some((b) => cycle(b.id))) return 'Döngü kurulamaz. Tekrar için zamanlayıcı ekleyin.'
  if (complete) {
    if (!g.nodes.some((b) => events.includes(b.op))) return 'Bir olay ekleyin.'
    if (g.nodes.some((b) => !events.includes(b.op) && !g.edges.some((e) => e.to === b.id)))
      return 'Bağlantısız düğümleri bağlayın veya silin.'
    if (
      g.nodes.some(
        (b) => (events.includes(b.op) || condition(b.op)) && !g.edges.some((e) => e.from === b.id),
      )
    )
      return 'Her olay ve koşulu bir eyleme bağlayın.'
  }
  return ''
}
export const graph = schema.refine((g) => !issue(g))
export function block(op: Op, x: number, y: number, amount = 1, text = 'Harika!'): Block {
  return { id: crypto.randomUUID(), op, x, y, amount, text }
}
export function template(name: string, amount = 1): Graph {
  const ops: Op[] =
    name === 'tunnel'
      ? ['caveEnter', 'message']
      : name === 'current'
        ? ['waterEnter', 'message']
        : name === 'asphalt'
          ? ['roadEnter', 'sprint']
          : name === 'gate'
            ? ['enter', 'score', 'win', 'message']
            : name === 'gift'
              ? ['enter', 'bonus', 'remove']
              : name === 'clock'
                ? ['timer', 'bonus']
                : name === 'speed'
                  ? ['enter', 'speed', 'remove']
                  : name === 'hurt'
                    ? ['enter', 'lose']
                    : ['start', 'message']
  const nodes = ops.map((op, i) =>
    block(
      op,
      45 + Math.min(i, 2) * 290,
      i === 3 ? 290 : i === 2 && name === 'gate' ? 40 : 150,
      op === 'sprint' ? 4 : op === 'timer' ? 3 : op === 'speed' ? 5 : Math.max(1, amount),
      name === 'tunnel'
        ? 'Tünele girdin. Işığı takip et.'
        : name === 'current'
          ? 'Suya girdin. Kıyıya doğru ilerle.'
          : name === 'gate'
            ? 'Biraz daha puan topla!'
            : 'Macera başlıyor!',
    ),
  )
  const edges: Graph['edges'] = nodes
    .slice(1)
    .map((b, i) => ({ from: nodes[Math.min(i, 1)]!.id, to: b.id, port: i === 2 ? 'else' : 'next' }))
  return { nodes, edges }
}
// One output per port, no loops. A chain executes at most once per node.
export function execute(
  g: Graph,
  event: Op,
  oldTime: number,
  time: number,
  score: () => number,
  act: (b: Block) => boolean,
  read: (b: Block) => number = () => 0,
) {
  for (const start of g.nodes) {
    if (
      start.op !== event ||
      (event === 'timer' && Math.floor(oldTime / start.amount) === Math.floor(time / start.amount))
    )
      continue
    let b: Block | undefined = start
    for (let i = 0; b && i < g.nodes.length; i++) {
      if (!events.includes(b.op) && !condition(b.op) && !act(b)) return
      const port: string =
        condition(b.op) && (b.op === 'score' ? score() : read(b)) < b.amount ? 'else' : 'next'
      const next: string | undefined = g.edges.find((e) => e.from === b?.id && e.port === port)?.to
      b = g.nodes.find((n) => n.id === next)
    }
  }
}
