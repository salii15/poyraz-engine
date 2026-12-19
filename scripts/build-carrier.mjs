import { writeFile } from 'node:fs/promises'
import { buildGame, saveProject } from '../packages/runtime/src/format.ts'
import { carrierLevel } from '../packages/runtime/src/presets.ts'
const level = carrierLevel()
await writeFile(
  'examples/Poyraz-07.poyproj',
  await saveProject({ version: 1, level, selected: level.entities[0].id }),
)
await writeFile('examples/Poyraz-07.poygame', await buildGame(level))
