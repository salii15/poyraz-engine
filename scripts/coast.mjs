import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { buildGame, saveProject, bodySettings } from '../packages/runtime/src/format.ts'
import { autoMotion } from '../packages/runtime/src/motion.ts'
import { make } from '../packages/runtime/src/presets.ts'
const bytes = await readFile('examples/Scout.glb')
const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
const clips = gltf.animations.map((a) => ({
  name: a.name,
  duration: Math.max(...a.samplers.map((s) => gltf.accessors[s.input].max[0])),
}))
const model = {
  id: createHash('sha256').update(bytes).digest('hex'),
  type: 'glb',
  data: bytes.toString('base64'),
  clips,
}
const hero = {
  ...make('hero', -1.8, 5, 'scout'),
  name: 'Keşif eri',
  color: '#ffffff',
  model: model.id,
  yaw: 180,
  motion: { ...autoMotion(clips), sprint: 1.95, jump: 5.35 },
}
const gate = make('gate', 0, -68, 'finish')
gate.name = 'Kontrol noktası'
gate.body = { ...bodySettings(gate), size: 8, height: 4, depth: 3 }
const markers = [-18, -43].map((z, i) => {
  const e = make('gate', 0, z, 'point-' + i)
  return { ...e, name: 'Geçiş 0' + (i + 1), body: gate.body, rule: 'collect', color: '#ffae27' }
})
const level = {
  name: 'Kıyı Tatbikatı',
  theme: 'forest',
  light: 'sunset',
  speed: 3.1,
  goal: 2,
  gravity: 9.81,
  coast: { vehicle: true, trees: true, sky: true, sea: true, swell: 0.85, fog: 0.009, exposure: 1 },
  models: [model],
  entities: [hero, ...markers, gate],
}
await writeFile('examples/Kiyi-Tatbikati.poygame', await buildGame(level))
await writeFile(
  'examples/Kiyi-Tatbikati.poyproj',
  await saveProject({ version: 1, selected: hero.id, level }),
)
