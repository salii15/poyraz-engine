import { training } from '../packages/runtime/src/presets.ts'
import { saveProject, buildGame } from '../packages/runtime/src/format.ts'
import { writeFile } from 'node:fs/promises'

for (const [kind, file] of Object.entries({
  truck: 'Mountain-Drive',
  boat: 'Open-Sea',
  plane: 'Flight-School',
  ship: 'Lighthouse-Strait',
})) {
  if (process.argv[2] && kind !== process.argv[2]) continue
  const level = training(kind)
  await writeFile(
    'examples/' + file + '.poyproj',
    await saveProject({ version: 1, level, selected: level.entities[0].id }),
  )
  await writeFile('examples/' + file + '.poygame', await buildGame(level))
}
