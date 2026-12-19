import * as T from 'three'
import { makeRover, outpost } from './convoy'
import { landscape } from './terrain'
import { atmosphere } from './sky'
import { ocean } from './sea'
import type { Level } from '../format'
export function createCoast(level: Level) {
  const options = level.coast!
  const { sky, uniforms } = atmosphere(level.light, options.fog)
  const terrain = landscape(level)
  const root = terrain.group
  const vehicle = options.vehicle ? makeRover() : undefined
  const tower = vehicle ? outpost() : undefined
  if (vehicle && tower) root.add(vehicle.root, tower)
  if (options.sky) root.add(sky)
  else {
    sky.geometry.dispose()
    sky.material.dispose()
  }
  if (options.sea) root.add(ocean(uniforms, options.swell))
  function frame(t: number, x: number, z: number, sun: T.DirectionalLight) {
    uniforms.time.value = t
    sun.target.position.set(x, 0, z)
    sun.target.updateMatrixWorld()
    sun.position.copy(uniforms.sun.value).multiplyScalar(56).add(sun.target.position)
  }
  return {
    frame,
    sky,
    uniforms,
    root,
    terrain,
    vehicle,
    tower,
    direction: uniforms.sun.value,
    haze: uniforms.haze.value,
  }
}
