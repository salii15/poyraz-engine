import * as T from 'three'
import { hash, type Land } from './land.ts'

// Four periodic micro-height fields share a filtered RGBA sampler.
let cached: Uint8Array<ArrayBuffer> | undefined
export function soilPixels() {
  if (cached) return cached
  const size = 256,
    data = new Uint8Array(size * size * 4)
  function octave(x: number, y: number, n: number) {
    const i = Math.floor(x * n),
      j = Math.floor(y * n),
      u = x * n - i,
      v = y * n - j
    const h = (a: number, b: number) => hash(a & (n - 1), b & (n - 1), 41)
    return (
      (1 - v) * ((1 - u) * h(i, j) + u * h(i + 1, j)) +
      v * ((1 - u) * h(i, j + 1) + u * h(i + 1, j + 1))
    )
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = x / size,
        v = y / size,
        k = (y * size + x) * 4
      const a = octave(u, v, 8),
        b = octave(u, v, 32),
        c = octave(u, v, 64),
        d = hash(x, y, 7)
      const ridges = 1 - Math.abs(2 * octave(u + 0.045 * b, v + 0.035 * c, 16) - 1)
      data[k] = 255 * (0.32 * a + 0.33 * c + 0.35 * d)
      data[k + 1] = 255 * (0.32 * b + 0.26 * c + 0.18 * d + 0.24 * (d > 0.87 ? 1 : 0.2))
      data[k + 2] = 255 * (0.34 * a + 0.33 * ridges + 0.18 * c + 0.15 * d)
      data[k + 3] = 255 * (0.56 * a + 0.28 * b + 0.16 * d)
    }
  cached = data
  return data
}
function grain() {
  const tex = new T.DataTexture(soilPixels(), 256, 256, T.RGBAFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}
export class Soil {
  material = new T.MeshStandardMaterial({ roughness: 1 })
  private texture = grain()
  private colors = [new T.Color(), new T.Color(), new T.Color(), new T.Color()]
  private rough = new T.Vector4()
  private detail = new T.Vector4()
  private repeat = new T.Vector4()
  sync(l: Land) {
    l.layers.forEach((s, i) => {
      this.colors[i]!.set(s.color)
      this.rough.setComponent(i, s.roughness)
      this.detail.setComponent(i, s.relief)
      this.repeat.setComponent(i, s.repeat)
    })
  }
  constructor(l: Land) {
    this.sync(l)
    this.material.customProgramCacheKey = () => 'pz-soil-1'
    this.material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, {
        soilNoise: { value: this.texture },
        soilColors: { value: this.colors },
        soilRough: { value: this.rough },
        soilRepeat: { value: this.repeat },
        soilDepth: { value: this.detail },
      })
      shader.vertexShader =
        'attribute vec4 blend; varying vec4 vBlend; varying vec3 vTerrain;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        vBlend=blend;vTerrain=position;`,
        )
      shader.fragmentShader =
        `
        varying vec4 vBlend; varying vec3 vTerrain;
        uniform vec3 soilColors[4];
        uniform sampler2D soilNoise;
        uniform vec4 soilRough,soilRepeat,soilDepth;
      ` +
        shader.fragmentShader.replace(
          '#include <normal_fragment_maps>',
          `
        #include <normal_fragment_maps>
        vec2 p=vTerrain.xz+vTerrain.y*vec2(.28,.42);
        vec4 macro=texture2D(soilNoise,p*.038);
        vec4 grains=vec4(
          texture2D(soilNoise,p*.32*soilRepeat.x).r,
          texture2D(soilNoise,p*.37*soilRepeat.y).g,
          texture2D(soilNoise,p*.13*soilRepeat.z).b,
          texture2D(soilNoise,p*.25*soilRepeat.w).a);
        vec4 w=max(vBlend,vec4(0.))*(.32+grains+macro*.5);
        w/=max(dot(w,vec4(1.)),.001);
        vec4 tint=w*(.37+grains*.83+macro*.48);
        diffuseColor.rgb=soilColors[0]*tint.x+soilColors[1]*tint.y+soilColors[2]*tint.z+soilColors[3]*tint.w;
        roughnessFactor=clamp(dot(w,soilRough+(grains-.5)*.3),.04,1.);
        float micro=dot(w*soilDepth,grains*vec4(.012,.016,.055,.012));
        vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
        vec3 a=cross(dy,normal),b=cross(normal,dx);
        float det=dot(dx,a);
        float detailFade=1.-smoothstep(12.,55.,length(vViewPosition));
        normal=normalize(normal-detailFade*sign(det)*(dFdx(micro)*a+dFdy(micro)*b)/max(abs(det),1.e-8));
      `,
        )
    }
  }
  dispose() {
    this.texture.dispose()
    this.material.dispose()
  }
}
