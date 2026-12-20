import { writeFile } from 'node:fs/promises'
import { landscapePreset } from '../packages/runtime/src/presets.ts'
import { template } from '../packages/runtime/src/graph.ts'
import { buildGame, saveProject } from '../packages/runtime/src/format.ts'
const level = landscapePreset('delta')
level.name = 'Kaya Vadisi'
level.land.paths.push({
  id: 'tunnel',
  kind: 'cave',
  width: 8,
  depth: 1.25,
  offset: 0,
  points: [
    { x: -5, y: 0, z: -12 },
    { x: -5, y: 0, z: -18 },
    { x: -3.7, y: 0, z: -25 },
  ],
})
const hero = level.entities[0]
hero.graph = template('tunnel')
hero.graph.nodes[0].id = hero.graph.edges[0].from = 'enter-cave'
hero.graph.nodes[1].id = hero.graph.edges[0].to = 'tell-player'
level.hud = {
  right: true,
  score: true,
  tips: true,
  accent: '#6febdb',
  scale: 1,
  hint: 'Yolu takip et ve üç kristali topla',
}
await writeFile(
  'examples/Rock-Valley.poyproj',
  await saveProject({ version: 1, level, selected: hero.id }),
)
await writeFile('examples/Rock-Valley.poygame', await buildGame(level))
