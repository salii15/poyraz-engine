import * as T from 'three'
import { strike, conditions, particleBudget, type Climate } from './climate'
import type { atmosphere } from './environment/sky'

function shower(flakes: boolean, low: boolean) {
  const count = particleBudget(low),
    n = flakes ? 1 : 2
  const positions = new Float32Array(count * 3 * n),
    tails = new Float32Array(count * n)
  for (let i = 0; i < count; i++) {
    const p = [Math.random() * 26, Math.random() * 18, Math.random() * 26]
    for (let j = 0; j < n; j++) {
      positions.set(p, 3 * (i * n + j))
      tails[i * n + j] = j
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3))
  geometry.setAttribute('tail', new T.BufferAttribute(tails, 1))
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      time: { value: 0 },
      drift: { value: new T.Vector2() },
      direction: { value: new T.Vector2() },
      lum: { value: 1 },
    },
    vertexShader: `attribute float tail; uniform vec2 drift,direction;uniform float time; varying float fade;
 void main(){
 vec3 p=position;
 p.xz+=drift*${flakes ? '0.72' : '0.38'};
 p.y-=time*${flakes ? '1.62' : '17.'};
 ${flakes ? 'p.x+=sin(position.y+time)*.46;p.z+=cos(position.x+1.4*time)*.34;' : ''}
 vec3 box=vec3(26.,18.,26.);
 p=mod(p-cameraPosition+.5*box,box)-.5*box;
 fade=(1.-smoothstep(8.,13.,length(p)))*smoothstep(.4,2.,length(p));
 p.y+=tail*.43;p.xz-=tail*.0096*direction;
 vec4 q=viewMatrix*vec4(p+cameraPosition,1.);
 gl_Position=projectionMatrix*q;gl_PointSize=clamp(23./max(1.,-q.z),1.4,8.);
 }`,
    fragmentShader: `varying float fade; uniform float lum;
 void main(){float a=${flakes ? '(1.-smoothstep(.22,.5,length(gl_PointCoord-.5)))*.91' : '.32'};
 gl_FragColor=vec4(vec3(.78,.88,1.)*lum,fade*a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
  const mesh = flakes ? new T.Points(geometry, material) : new T.LineSegments(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 8
  return mesh
}
export class Weather {
  root = new T.Group()
  private rain?: ReturnType<typeof shower>
  private snow?: ReturnType<typeof shower>
  private tint = new T.Color()
  private previous = 0
  private reduced =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  private drift = new T.Vector2()
  update(
    c: Climate,
    t: number,
    sky: ReturnType<typeof atmosphere>['uniforms'],
    sun: T.DirectionalLight,
    ambient: T.HemisphereLight,
    scene: T.Scene,
    range: number,
    low: boolean,
    baseFog: number,
  ) {
    const s = conditions(c, t),
      angle = ((s.hour - 6) * Math.PI) / 12
    const altitude = Math.sin(angle),
      day = T.MathUtils.smoothstep(altitude, -0.16, 0.27)
    const warmth = 1 - T.MathUtils.smoothstep(Math.abs(altitude), 0, 0.42)
    const over = s.clouds
    const event = strike(t)
    const flash = c.lightning === false || this.reduced ? 0 : s.storm * event.flash
    sky.bolt.value.set(event.azimuth, flash, event.id % 91)
    sky.moon.value = c.moon ?? 1
    sky.daylight.value = day
    sky.cloudCost.value = low ? 0 : 1
    sky.squall.value = s.storm
    sky.sun.value.set(Math.cos(angle), Math.abs(altitude) * 0.85 + 0.065, -0.42).normalize()
    sun.color.set(0xaccbff).lerp(this.tint.set(0xfff3d7), day).lerp(this.tint.set(0xff8541), warmth)
    sun.intensity =
      (0.23 * (c.moon ?? 1) * (1 - day) + day * 3.88) * (1 - 0.84 * over) * (1 - 0.57 * s.storm)
    ambient.color.set(0x6689d4).lerp(this.tint.set(0xcbe1ff), day)
    ambient.intensity = (0.22 + day * 1.32) * (1 - 0.61 * s.storm) + flash * 1.85
    ambient.groundColor.set(0x978879)
    sky.zenith.value
      .set(0x070c24)
      .lerp(this.tint.set(0x1562af), day)
      .lerp(this.tint.set(0x566676).multiplyScalar(0.08 + day), over)
    sky.haze.value
      .set(0x202d49)
      .lerp(this.tint.set(0xc4e1f6), day)
      .lerp(this.tint.set(0xffac73), warmth * 0.83)
      .lerp(this.tint.set(0x9aa8b6).multiplyScalar(0.09 + day), over)
    sky.zenith.value.multiplyScalar(1 - 0.79 * s.storm).addScalar(flash * 0.23)
    sky.haze.value.multiplyScalar(1 - 0.56 * s.storm).addScalar(flash * 0.33)
    sky.glow.value.copy(sun.color).multiplyScalar(0.45 * sun.intensity)
    sky.nightLight.value = (1 - day) * (1 - over)
    sky.cover.value = over
    const dt = t - this.previous
    this.previous = t
    this.drift.x += s.windX * dt
    this.drift.y += s.windZ * dt
    sky.flow.value.copy(this.drift).multiplyScalar(-0.003)
    const obscurity = Math.min(
      0.67,
      0.34 * s.rain + 0.43 * s.snow + 0.08 * over + 0.09 * s.storm + 0.27 * (c.haze ?? 0),
    )
    if (scene.fog) {
      scene.fog.color.copy(sky.haze.value)
      if (scene.fog instanceof T.Fog) scene.fog.far = Math.max(46, range * (1 - obscurity))
      else if (scene.fog instanceof T.FogExp2) scene.fog.density = baseFog + 0.024 * obscurity
    }
    sky.visibilityRange.value = scene.fog instanceof T.Fog ? scene.fog.far : 158
    sky.density.value = baseFog + 0.024 * obscurity
    for (const key of ['rain', 'snow'] as const) {
      let fx = this[key]
      if (
        fx &&
        fx.geometry.getAttribute('position').count !==
          particleBudget(low) * (key === 'rain' ? 2 : 1)
      ) {
        fx.removeFromParent()
        fx.material.dispose()
        fx.geometry.dispose()
        fx = this[key] = undefined
      }
      if (!fx && s[key] > 0) {
        fx = this[key] = shower(key === 'snow', low)
        this.root.add(fx)
      }
      if (!fx) continue
      fx.visible = s[key] > 0
      const u = fx.material.uniforms
      u.time!.value = t
      u.drift!.value.copy(this.drift)
      u.direction!.value.set(s.windX, s.windZ)
      u.lum!.value = 0.12 + day
      fx.geometry.setDrawRange(
        0,
        Math.round(s[key] * particleBudget(low)) * (key === 'rain' ? 2 : 1),
      )
    }
    return s
  }
}
