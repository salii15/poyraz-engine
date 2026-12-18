import * as T from 'three'
import { landscape } from './terrain'
import { atmosphere } from './sky'
import { ocean } from './sea'
import type { Level } from '../format'
export function createCoast(level: Level) {
  const options = level.coast!
  const { sky, uniforms } = atmosphere(level.light, options.fog)
  const root = landscape(level)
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
  return { frame, root, haze: uniforms.haze.value }
}
