import { preset, make } from '../packages/runtime/src/presets.ts'
import { template } from '../packages/runtime/src/graph.ts'
import {
  buildGame,
  saveProject,
  openGame,
  openProject,
  bodySettings,
} from '../packages/runtime/src/format.ts'
import { writeFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'

// A self-contained OBJ with eight triangular faces, shared by three collectibles.
const obj = Buffer.from(
  'v 0 1 0\nv 0 -1 0\nv .65 0 0\nv 0 0 .65\nv -.65 0 0\nv 0 0 -.65\nf 1 4 3\nf 1 5 4\nf 1 6 5\nf 1 3 6\nf 2 3 4\nf 2 4 5\nf 2 5 6\nf 2 6 3\n',
)
const level = preset()
level.name = 'Sıçrama Vadisi'
level.goal = 3
const id = createHash('sha256').update(obj).digest('hex')
level.models = [{ id, type: 'obj', data: obj.toString('base64') }]
level.entities = level.entities.filter((e) => !['crystal', 'chest', 'mushroom'].includes(e.kind))
const gate = level.entities.find((e) => e.kind === 'gate')
gate.graph = template('gate', level.goal)
const hero = level.entities[0]
hero.graph = template('hello')
hero.graph.nodes[1].text = 'Üç mavi taşı topla. Mantar seni havaya fırlatır!'
const mushroom = make('mushroom', 0, 1, 'jump')
mushroom.name = 'Zıplama mantarı'
mushroom.graph = template('hello')
mushroom.graph.nodes[0].op = 'enter'
mushroom.graph.nodes[1].op = 'jump'
mushroom.graph.nodes[1].amount = 9
level.entities.push(mushroom)
for (const [i, [x, z]] of [
  [-3, 2.7],
  [3, 2.7],
  [0, -2.4],
].entries()) {
  const gem = make('model', x, z, 'gem-' + i)
  gem.name = 'Mavi taş ' + (i + 1)
  gem.color = '#81eaff'
  gem.spin = true
  gem.model = id
  gem.scale = 0.72
  gem.rule = 'collect'
  gem.graph = template('gift')
  gem.material = {
    metalness: 0.46,
    roughness: 0.14,
    opacity: 0.95,
    emission: '#238db8',
    intensity: 0.85,
    wire: false,
    solid: true,
  }
  level.entities.push(gem)
}
const crate = make('crate', -2.4, -0.25, 'box')
crate.name = 'İtilebilir kasa'
crate.y = 3
crate.body = { ...bodySettings(crate), mode: 'dynamic', mass: 1.5, bounce: 0.52 }
level.entities.push(crate)
const project = { version: 1, selected: gate.id, level }
const gameData = await buildGame(level)
const sourceData = await saveProject(project)
assert.deepEqual(await openGame(new Blob([gameData])), level)
assert.deepEqual(await openProject(new Blob([sourceData])), project)
await writeFile('examples/Sicrama-Vadisi.poyproj', sourceData)
await writeFile('examples/Sicrama-Vadisi.poygame', gameData)
