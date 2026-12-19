import { exhaust, wetGlass } from './effects'
import { standard, carrierBudget, type CarrierConfig } from './config'
import * as T from 'three'
import { arrestingGear } from './cables'
import { ocean } from '../environment/sea'
import { atmosphere } from '../environment/sky'
import { Weather } from '../weather'
import { climateDefault } from '../climate'
import { deck, parked } from './deck'
import { panelMaps } from './panels'
import { deckCrew } from './crew'
import { falcon, carrierHull, tender } from './models'
import { deckHeight, deckMotion, shipSpeed, bands, type Sortie } from './flight'
import { cockpit } from './cockpit'

export const fronts = [
  { ...climateDefault, minutes: 0, mode: 'rain', strength: 0.24, cover: 0.57, wind: 12 },
  { ...climateDefault, minutes: 0, mode: 'storm', strength: 0.85, cover: 0.84, wind: 17 },
  { ...climateDefault, minutes: 0, mode: 'clear', strength: 0, cover: 0.12, wind: 5 },
] as const
export const views = ['Güverte', 'Takip', 'Kokpit', 'Filo']
function glowMap() {
  const el = document.createElement('canvas')
  el.width = el.height = 128
  const ctx = el.getContext('2d')!,
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, '#fff')
  g.addColorStop(0.13, '#ffffffc9')
  g.addColorStop(0.36, '#ffffff3b')
  g.addColorStop(1, '#ffffff00')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(el)
}
export function theatre(
  canvas: HTMLCanvasElement,
  mobile: boolean,
  config: CarrierConfig = standard,
) {
  const limits = carrierBudget(config, mobile),
    low = limits.low
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: !low,
    powerPreference: low ? 'low-power' : 'high-performance',
  })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.1
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const camera = new T.PerspectiveCamera(53, 1, 0.09, 11500)
  const scene = new T.Scene(),
    ship = new T.Group(),
    jet = falcon(low),
    panel = cockpit()
  const sky = atmosphere('day', 0.0004),
    u = sky.uniforms
  const water = ocean(u, 1.1, low ? 64 : 192, 10800),
    wu = water.material.uniforms
  water.position.y = 2
  const pos = water.geometry.getAttribute('position')
  const bed = water.geometry.getAttribute('bed')
  // Concentrate the ocean grid around the observer, coarsening into the haze.
  const count = low ? 64 : 192
  const warp = (v: number) => v * 120 + v ** 3 * 680 + v ** 7 * 4600
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(
      i,
      warp((2 * (i % (count + 1))) / count - 1),
      0,
      warp((2 * Math.floor(i / (count + 1))) / count - 1),
    )
    bed.setX(i, 90)
  }
  water.geometry.computeBoundingSphere()
  wu.basin!.value = true
  wu.largeWake!.value = true
  bands.forEach((a, i) => wu.spectrum!.value[i].set(...a))
  const weather = new Weather()
  const sun = new T.DirectionalLight(),
    ambient = new T.HemisphereLight()
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(low ? 512 : 2048)
  Object.assign(sun.shadow.camera, {
    left: -44,
    right: 44,
    bottom: -44,
    top: 44,
    near: 1,
    far: 260,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.00018
  sun.shadow.normalBias = 0.045
  scene.add(ship, jet.root, sky.sky, water, weather.root, sun, sun.target, ambient, camera)
  scene.fog = new T.Fog(u.haze.value, 15, 2350)
  scene.background = u.haze.value
  camera.add(panel.frame)
  const plume = exhaust(low),
    glass = wetGlass(camera, low)
  jet.root.add(plume.root)
  const hull = carrierHull(low),
    maps = config.panels ? panelMaps(low) : undefined,
    crew = deckCrew(low, limits.crew)
  maps?.coat(jet.hull, 2.9)
  maps?.coat(hull, 7.2, 0.75)
  ship.add(hull, deck(low, limits.parked), crew.root)
  const escort = tender()
  maps?.coat(escort, 6.7, 0.7)
  escort.position.set(-165, 7, -312)
  const wingman = escort.clone()
  wingman.position.set(265, 7, -210)
  scene.add(escort, wingman)
  const staticJet = falcon(true)
  maps?.coat(staticJet.hull, 2.9)
  const slots = parked.slice(0, limits.parked)
  const squadron = new T.Group()
  for (const child of staticJet.root.children) {
    const part = child as T.Mesh
    const instances = new T.InstancedMesh(part.geometry, part.material, slots.length)
    slots.forEach(([x, z, a], i) =>
      instances.setMatrixAt(i, new T.Matrix4().makeRotationY(-a).setPosition(x, 0, z)),
    )
    instances.castShadow = instances.receiveShadow = true
    squadron.add(instances)
  }
  ship.add(squadron)
  const cables = arrestingGear(ship, jet.root)
  const map = glowMap()
  function glow(parent: T.Object3D, color: number, x: number, y: number, z: number, size: number) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map,
        color,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        toneMapped: false,
      }),
    )
    sprite.position.set(x, y, z)
    sprite.scale.setScalar(size)
    parent.add(sprite)
    return sprite
  }
  const flames: T.Sprite[] = []
  const rings: T.Object3D[] = []
  const cores: T.MeshBasicMaterial[] = []
  for (const s of [-1, 1]) {
    const nozzle = new T.Mesh(
      new T.CircleGeometry(0.455, 32),
      new T.MeshBasicMaterial({ color: 0xff8c26 }),
    )
    for (let ring = 0; ring < 4; ring++) {
      const band = new T.Mesh(
        new T.RingGeometry(0.425 - ring * 0.09, 0.45 - ring * 0.09, 32),
        new T.MeshBasicMaterial({ color: ring % 2 ? 0xffdf87 : 0xb94213 }),
      )
      band.position.z = 0.008
      nozzle.add(band)
    }
    rings.push(...nozzle.children)
    cores.push(nozzle.material)
    nozzle.position.set(s * 0.93, 2.22, 7.85)
    jet.root.add(nozzle)
    flames.push(glow(jet.root, 0xff641e, s * 0.93, 2.22, 8, 3))
    glow(jet.root, s === 1 ? 0x49ffaa : 0xff1832, s * 6.81, 2.29, 4.25, 1.25)
    glow(jet.root, 0xff1425, s * 2.62, 5.99, 7.26, 1.16)
  }
  const flare = glow(ship, 0xff3134, 23, 39, 7, 4)
  for (let i = 0; i < 12; i++) glow(ship, 0xffb457, -16.4, 0.19, 54 - i * 15, 1.4)
  const target = new T.Vector3(),
    offset = new T.Vector3(),
    heading = new T.Quaternion()
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    const scale = Math.min(devicePixelRatio, Math.sqrt(limits.pixels / Math.max(1, w * h)))
    renderer.setSize(Math.round(w * scale), Math.round(h * scale), false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)
  function draw(s: Sortie, view: number, front: number, live: CarrierConfig = config) {
    const t = s.time,
      climate = fronts[front]!
    const m = deckMotion(t, s.waveGain)
    cables(s)
    wu.travel!.value = -shipSpeed * t
    ship.position.y = deckHeight + m.heave
    escort.position.y = 7 + m.heave * 1.4
    wingman.position.y = 7 - m.heave
    escort.rotation.z = m.roll * 2
    wingman.rotation.z = -m.roll * 2
    ship.rotation.set(m.pitch, 0, m.roll)
    const flying = s.phase === 'flight' || s.phase === 'lost'
    if (!flying) {
      jet.root.position.set(s.x, 0, s.z).applyQuaternion(ship.quaternion).add(ship.position)
      jet.root.quaternion.copy(ship.quaternion)
      jet.root.rotateX(s.climb)
    } else {
      jet.root.position.set(s.x, s.y, s.z)
      jet.root.rotation.set(s.climb, -s.heading, -s.bank, 'YXZ')
    }
    const retract = flying
      ? Math.min(1 - s.gearTravel, T.MathUtils.smoothstep(s.airborne, 0.3, 1.25))
      : 0
    jet.wheels.visible = retract < 1
    jet.wheels.position.y = 1.55 * retract
    jet.root.visible = view !== 2
    panel.frame.visible = view === 2
    if (view === 2) panel.draw(s)
    for (const ring of rings) ring.visible = live.exhaust > 0
    const heat = plume.update(t, s.power, live.exhaust)
    for (const core of cores)
      core.color.setRGB(0.15 + heat * 3, 0.04 + heat * 0.65, 0.02 + heat * 0.24)
    for (const f of flames) {
      f.scale.setScalar(1.6 + heat * 3.5)
      f.material.opacity = Math.min(1, heat * 1.44)
    }
    flare.material.opacity = 0.55 + 0.45 * Math.sin(t * 3)
    const p = jet.root.position
    camera.up.set(0, 1, 0)
    const vertical = camera.aspect < 1
    camera.fov = (view === 2 ? 64 : view === 3 ? 46 : 49) + (vertical ? 23 : 0)
    camera.updateProjectionMatrix()
    if (view === 2) {
      camera.position.set(0, 3.59, -4.76).applyQuaternion(jet.root.quaternion).add(p)
      camera.quaternion.copy(jet.root.quaternion)
      camera.rotateX(-0.043)
    } else if (view === 3) {
      if (flying) {
        camera.position
          .copy(p)
          .add(
            offset
              .set(vertical ? -6 : -11, 9, vertical ? 43 : 31)
              .applyAxisAngle(camera.up, Math.atan2(p.x, p.z)),
          )
        // Bound framing independently of flight range, including long outbound legs.
        const range = Math.max(1, p.distanceTo(ship.position))
        camera.lookAt(target.copy(p).lerp(ship.position, Math.min(0.065, 22 / range)))
      } else {
        camera.position.set(-146, 98, 238)
        camera.lookAt(0, 12, 25)
      }
    } else if (view === 0 && !flying) {
      camera.position.set(-17.9, 2.37, 60.5).applyQuaternion(ship.quaternion).add(ship.position)
      camera.lookAt(target.set(-5.2, 2.99, 40).applyQuaternion(ship.quaternion).add(ship.position))
    } else {
      heading.setFromAxisAngle(camera.up, -s.heading)
      camera.position
        .copy(p)
        .add(
          offset
            .set(view === 0 ? -14 : 0, view === 0 ? 3.8 : 7.9, view === 0 ? 14 : 22)
            .applyQuaternion(heading),
        )
      camera.lookAt(
        target.copy(p).add(offset.set(0, 2.55 + s.climb * 9, -4).applyQuaternion(heading)),
      )
      camera.rotateZ(-s.bank * 0.22)
    }
    const distance = camera.position.distanceTo(ship.position)
    crew.animate(s, distance)
    squadron.visible = distance < (low ? 720 : 1800)
    ship.visible = distance < 3400
    water.position.x = Math.round(camera.position.x / 4) * 4
    water.position.z = Math.round(camera.position.z / 4) * 4
    u.time.value = t
    const state = weather.update(climate, t, u, sun, ambient, scene, 4000, low, 0.0003)
    glass(t, state.rain * live.glass, s.speed, view === 2)
    u.density.value = 0.00041 + 0.00046 * state.storm
    u.sun.value.set(-0.05, 0.22, -1).normalize()
    u.zenith.value.set(front === 2 ? 0x426f96 : 0x253d50)
    u.haze.value.set(front === 1 ? 0x788e9b : front === 2 ? 0xc5d9ea : 0xb7cbd6)
    u.glow.value.set(0xffedda).multiplyScalar(front === 1 ? 0.78 : front === 0 ? 1.06 : 1.82)
    u.wake.value.set(0, 149, 0, 1)
    wu.seaState!.value = front === 1 ? 2 : front === 2 ? 1 : 1.54
    ambient.color.set(0xc5e3ff)
    ambient.groundColor.set(0x536072)
    ambient.intensity = 1.57 + u.bolt.value.y
    sun.intensity = front === 1 ? 1.55 : 3.36
    sun.target.position.copy(p)
    sun.position.copy(p).addScaledVector(u.sun.value, 120)
    sun.castShadow = distance < 240
    renderer.render(scene, camera)
  }
  return {
    draw,
    resize,
    dispose() {
      window.removeEventListener('resize', resize)
      scene.traverse((o) => {
        if (
          o instanceof T.Mesh ||
          o instanceof T.Sprite ||
          o instanceof T.Line ||
          o instanceof T.Points
        ) {
          if (!(o instanceof T.Sprite)) o.geometry.dispose()
          if (o instanceof T.InstancedMesh) o.dispose()
          for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
            if (m.map !== jet.hull.material.map) m.map?.dispose()
            m.dispose()
          }
        }
      })
      maps?.dispose()
      sun.shadow.dispose()
      // Studio can reuse this canvas for a different preset. Clear the unpack flags
      // left by CanvasTexture before Three creates the next renderer's 3D textures.
      renderer.resetState()
      renderer.dispose()
    },
  }
}
