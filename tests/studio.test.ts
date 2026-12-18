import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readHeight, heightSchema, sampleHeight } from '../packages/runtime/src/height.ts'
import { landSchema, lattice } from '../packages/runtime/src/land.ts'
test('unsigned RAW16 little endian has bilinear samples and reversible origin', async () => {
  const h = await readHeight(
    new File([new Uint8Array([0, 0, 0, 0, 255, 255, 255, 255])], 'terrain.raw'),
  )
  const l = landSchema.parse({ heightmap: h, size: 256 })
  assert.equal(lattice(l, 0, 0), 12)
  assert.equal(lattice(l, 128, 128), 24)
  assert.equal(sampleHeight({ ...h, flip: true }, 0, -128, 256), 24)
  assert.equal(heightSchema.safeParse({ ...h, width: 4 }).success, false)
  await assert.rejects(readHeight(new File([new Uint8Array(6)], 'bad.raw')))
})
test('spline grades are reversible and consistent on both sides of a chunk border', () => {
  const points = [
    { x: 24, y: 2, z: 0 },
    { x: 40, y: 2, z: 0 },
  ]
  const base = { id: 'a', kind: 'road', width: 6, depth: 1, offset: 1, points }
  const l = landSchema.parse({ relief: 0, paths: [base] })
  for (const x of [31, 32, 33]) assert.equal(lattice(l, x, 0), 3)
  assert.equal(lattice(l, 32, 7), 0)
  assert.equal(lattice({ ...l, paths: [] }, 32, 0), 0)
  const water = landSchema.parse({ relief: 0, paths: [{ ...base, kind: 'river' }] })
  assert.ok(Math.abs(lattice(water, 32, 0) - 2) < 1e-6)
  const lake = landSchema.parse({
    relief: 0,
    paths: [
      {
        ...base,
        kind: 'lake',
        points: [...points, { x: 40, z: 20, y: 5 }, { x: 24, z: 20, y: 6 }],
      },
    ],
  })
  assert.ok(Math.abs(lattice(lake, 32, 10) - 2) < 1e-6)
  assert.equal(lattice(lake, 54, 10), 0)
  assert.equal(landSchema.safeParse({ paths: [base, base] }).success, false)
})
