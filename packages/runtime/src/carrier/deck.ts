import * as T from 'three'
import { mirrorUniforms, mirrorShader, planar } from '../environment/mirror'
import { noise } from '../environment/sky'

export const parked = [
  [-23, 9, 0.71],
  [-23, -14, 0.71],
  [-23, -37, 0.71],
  [-23, -60, 0.71],
  [-23, -83, 0.71],
  [10, -30, -0.75],
  [18, -50, -0.78],
  [18, -73, -0.78],
  [19, -96, -0.78],
  [20, 61, -0.88],
  [20, 85, -0.88],
  [19, 109, -0.88],
  [-24, 85, 0.78],
] as const

function markings(low: boolean, slots: number) {
  const canvas = document.createElement('canvas')
  canvas.width = low ? 512 : 1024
  canvas.height = canvas.width * 4
  const g = canvas.getContext('2d')!
  g.scale(canvas.width / 68, canvas.height / 300)
  g.translate(34, 150)
  const line = (x: number, z: number, w: number, d: number, c = '#d5dedb') => {
    g.fillStyle = c
    g.fillRect(x, z, w, d)
  }
  line(-34, -150, 68, 300, '#36414a')
  for (let x = -34; x <= 34; x += 3.4) line(x, -150, 0.056, 300, '#20282e')
  for (let z = -149; z < 150; z += 7.5) {
    line(-34, z, 68, 0.068, '#20282e')
    for (let x = -32; x < 33; x += 2.8)
      for (let i = 1; i < 4; i++) {
        g.fillStyle = '#182025'
        g.beginPath()
        g.arc(x, z + i * 1.875, 0.124, 0, Math.PI * 2)
        g.fill()
        g.strokeStyle = '#717f81'
        g.lineWidth = 0.04
        g.stroke()
      }
  }
  for (const x of [-32.7, -17, 2, 31.8]) {
    line(x, -150, 0.34, 300)
    for (let j = -148; j < 150; j += 4) line(x + 0.58, j, 0.24, 2.42, '#e7ae42')
  }
  for (const x of [-7, 9]) {
    line(x - 0.72, -148, 1.44, 210, '#181e22')
    line(x - 0.52, -148, 1.04, 210, '#859194')
    line(x - 0.19, -148, 0.38, 210, '#11171b')
    line(x - 1.36, -148, 0.29, 210, '#f3c555')
    line(x + 1.09, -148, 0.29, 210, '#f3c555')
    for (let j = -145; j < 63; j += 9) line(x - 2.3, j, 4.6, 0.18)
  }
  g.save()
  g.translate(-6, 55)
  g.rotate(0.19)
  for (const x of [-11, 11]) {
    line(x, -160, 0.57, 252)
    for (let j = -148; j < 90; j += 6) line(x + 0.85, j, 0.51, 3, '#ce743e')
  }
  for (let j = 6; j < 80; j += 7) line(-0.42, j, 0.84, 4)
  g.restore()
  for (const x of [-16.5, 2.5]) line(x, 50, 0.35, 100)
  for (let z = 68; z < 149; z += 6) line(-7.25, z, 0.5, 3)
  for (const x of [-13, -2]) line(x, 110, 1.35, 8, '#ffeabe')
  for (let i = 0; i < 10; i++) line(-15 + i * 1.7, -136, 1, 6)
  g.fillStyle = '#c1cac8'
  g.font = '900 14px sans-serif'
  g.fillText('07', -16, 136)
  g.font = 'bold 2px sans-serif'
  g.fillText('POYRAZ   /   07', 5, 42)
  for (const [x, z] of parked.slice(0, slots)) {
    const ao = g.createRadialGradient(x, z, 1, x, z, 9)
    ao.addColorStop(0, '#020710d6')
    ao.addColorStop(1, '#02071000')
    g.fillStyle = ao
    g.fillRect(x - 10, z - 10, 20, 20)
  }
  let seed = 731
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  for (let i = 0; i < 22000; i++)
    line(
      rand() * 68 - 34,
      rand() * 300 - 150,
      rand() * 0.16,
      rand() * 1.15,
      rand() > 0.5 ? '#b9bcba20' : '#080c142a',
    )
  for (let i = 0; i < 560; i++)
    line(-7 + (rand() - 0.5) * 8, rand() * 180 - 126, rand() * 0.32, rand() * 13, '#0a0e161c')
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = low ? 2 : 8
  return tex
}
export function deck(low: boolean, slots = parked.length as number) {
  const u = mirrorUniforms()
  const surface = new T.MeshStandardMaterial({
    map: markings(low, slots),
    metalness: 0.22,
    roughness: 0.3,
  })
  surface.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u)
    shader.vertexShader =
      'varying vec3 worldPoint;\n' +
      shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nworldPoint=(modelMatrix*vec4(position,1.)).xyz;',
      )
    shader.fragmentShader =
      'varying vec3 worldPoint;\n' +
      mirrorShader +
      noise +
      '\n' +
      shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
 vec2 local=vMapUv*vec2(68.,300.);
 float wet=smoothstep(.26,.64,fbm(local*.68));
 float grit=noise2d(local*24.);
 roughnessFactor=clamp(.46-.29*wet+grit*.086,.09,.65);
 diffuseColor.rgb*=.68+.7*grit;
 `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
 vec3 ray=normalize(cameraPosition-worldPoint);
 float fres=pow(1.-max(ray.y,0.),4.);
 vec3 sheen=mirrorAt(worldPoint,vec2(grit-.5,noise2d(local*vec2(5.,21.))-.5)*(.018-.011*wet),vec3(.35,.47,.55));
 outgoingLight=mix(outgoingLight,sheen,(.08+.57*fres)*(.22+.78*wet));
 #include <opaque_fragment>`,
        )
  }
  const mesh = new T.Mesh(new T.PlaneGeometry(68, 300).rotateX(-Math.PI / 2), surface)
  mesh.receiveShadow = true
  if (!low) planar(mesh, 0, 768, 32, u)
  return mesh
}
