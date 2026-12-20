import { writeFile } from 'node:fs/promises'
import { highlands } from '../packages/runtime/src/presets.ts'
import { generate, recipe, applyRelief } from '../packages/runtime/src/erosion.ts'
import { alpineLook } from '../packages/runtime/src/land.ts'
import { widgetKit, clickGraph } from '../packages/runtime/src/widgets.ts'
import { buildGame, saveProject } from '../packages/runtime/src/format.ts'

const level = highlands()
level.name = 'Kuzey Sırtı'
level.land.size = 256
const { map } = generate(level.land, {
  ...recipe,
  peak: 33,
  span: 108,
  resolution: 257,
  rain: 49,
  thermal: 7,
})
level.land = applyRelief(level.land, map, false)
level.land.look = { ...alpineLook, snowline: 16 }
level.land.layers[0].color = '#74844d'
level.land.layers[1].color = '#94755b'
level.land.nature.trees = 50
level.land.nature.grass = 90
level.graphics = {
  ...level.graphics,
  ao: true,
  volume: true,
  density: 0.004,
  grading: true,
  saturation: 0.92,
  contrast: 1.13,
  warmth: 0.04,
  tone: 'agx',
  exposure: 1.14,
  smoothing: true,
}
level.hud = {
  score: true,
  tips: true,
  right: false,
  scale: 1,
  accent: '#efbc76',
  hint: 'Üç kristali al ve geçide ulaş',
}
level.widgets = widgetKit('tactical')
const [, , menu, aid] = level.widgets
menu.menu = { title: level.name, resume: 'Yola çık', exit: 'Ayrıl', start: true, restart: false }
aid.graph = clickGraph('aid')
level.entities[0].graph = {
  nodes: [
    { id: 'start', x: 20, y: 100, op: 'start', text: '', amount: 1 },
    { id: 'injury', x: 310, y: 100, op: 'damage', text: '', amount: 25 },
  ],
  edges: [{ from: 'start', to: 'injury', port: 'next' }],
}
// Stable IDs keep an unchanged example byte-identical between builds.
for (const [i, w] of level.widgets.entries()) {
  w.id = '6af48000-8db3-472a-b806-3db61e7bbd0' + i
  if (!w.graph) continue
  const ids = new Map(w.graph.nodes.map((n, j) => [n.id, 'w' + i + '-node-' + j]))
  for (const node of w.graph.nodes) node.id = ids.get(node.id)
  for (const e of w.graph.edges) {
    e.from = ids.get(e.from)
    e.to = ids.get(e.to)
  }
}
await writeFile(
  'examples/North-Ridge.poyproj',
  await saveProject({ level, selected: level.entities[0].id, version: 1 }),
)
await writeFile('examples/North-Ridge.poygame', await buildGame(level))
