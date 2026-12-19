import * as T from 'three'
import { SoilMaps } from './soilMaps.ts'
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
  readonly texture = grain()
  readonly cover = new T.Vector2()
  maps = new SoilMaps()
  private colors = [new T.Color(), new T.Color(), new T.Color(), new T.Color()]
  private geology = new T.Vector4()
  private route = { value: 0 }
  private rough = new T.Vector4()
  private detail = new T.Vector4()
  private repeat = new T.Vector4()
  sync(l: Land) {
    this.route.value =
      l.paths.find(
        (p) => p.id === 'course' && p.kind === 'road' && p.points.every((v) => v.x === 0),
      )?.width ?? 0
    this.geology.set(
      l.look?.strata ?? 0,
      l.look?.wetness ?? 0,
      l.sea?.height ?? -500,
      l.look ? 1 : 0,
    )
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
        ...this.maps.uniforms,
        deposit: { value: this.cover },
        soilNoise: { value: this.texture },
        roadWidth: this.route,
        soilGeology: { value: this.geology },
        soilColors: { value: this.colors },
        soilRough: { value: this.rough },
        soilRepeat: { value: this.repeat },
        soilDepth: { value: this.detail },
      })
      shader.vertexShader =
        'attribute float roadEdge; varying float vEdge; attribute vec4 blend; varying vec4 vBlend; varying vec3 vTerrain;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        vEdge=roadEdge;vBlend=blend;vTerrain=position;`,
        )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <aomap_fragment>',
        `#include <aomap_fragment>
        reflectedLight.indirectDiffuse*=soilOcclusion;
        reflectedLight.indirectSpecular*=soilOcclusion;`,
      )
      shader.fragmentShader =
        `
        varying float vEdge; varying vec4 vBlend; varying vec3 vTerrain;
        uniform vec3 soilColors[4];
        uniform highp sampler2DArray soilBase,soilN,soilORM;
        uniform vec4 soilFlags[4];
        uniform float roadWidth;uniform vec2 deposit;uniform sampler2D soilNoise; uniform vec4 soilGeology;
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
        diffuseColor.rgb=vec3(0.);
        float soilOcclusion=0.;
        roughnessFactor=0.;
        vec2 slopes=vec2(0.);
        vec4 procedural=soilDepth;
        for(int idx=0;idx<4;idx++){
          vec3 coords=vec3(p*.25*soilRepeat[idx],float(idx));
          vec4 flags=soilFlags[idx];
          vec3 orm=vec3(1.,1.,0.);
          if(flags.w>.5)orm=texture(soilORM,coords).rgb;
          if(flags.x>.5)diffuseColor.rgb+=texture(soilBase,coords).rgb*soilColors[idx]*w[idx];
          else diffuseColor.rgb+=soilColors[idx]*tint[idx];
          if(flags.y>.5){
            slopes+=(texture(soilN,coords).rg*2.-1.)*soilDepth[idx]*w[idx];
            procedural[idx]=0.;
          }
          roughnessFactor+=w[idx]*mix(soilRough[idx]+(grains[idx]-.5)*.3,soilRough[idx]*orm.g,flags.z);
          metalnessFactor+=w[idx]*orm.b;
          soilOcclusion+=w[idx]*orm.r;
        }
        float flake=0.;
        if(soilGeology.w>.5){
          vec3 worldN=inverseTransformDirection(normal,viewMatrix);
          vec3 tri=pow(abs(worldN),vec3(5.));
          tri/=max(.001,dot(tri,vec3(1.)));
          vec3 q=vTerrain*.19;
          float stone=dot(tri,vec3(texture2D(soilNoise,q.zy).b,texture2D(soilNoise,q.xz).b,texture2D(soilNoise,q.xy).b));
          float seam=vTerrain.y*.84+dot(vTerrain.xz,vec2(.079,-.125))+macro.r*.71+stone*.21;
          float crack=1.-smoothstep(.028,.16,abs(fract(seam)-.5));
          float cliff=soilGeology.x*w.z;
          vec4 scatter=texture2D(soilNoise,mat2(.79,.61,-.61,.79)*p*.83+macro.ga*.06);
          float pebble=smoothstep(.62,.84,scatter.g)*(w.y+w.z*.46);
          float humus=w.x*smoothstep(.43,.71,macro.a*.57+scatter.a*.43);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.21,.165)*(.76+scatter.b),pebble);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.083,.059,.032)*(.47+scatter.r),humus*.58);
          
          flake=.021*pebble+(stone*.145-crack*.048)*cliff;
          float proximity=1.-smoothstep(0.,1.4,vTerrain.y-soilGeology.z);
          float moisture=clamp(soilGeology.y*(.42+macro.b*.83)+proximity*.65,0.,1.)*(1.-w.w);
          diffuseColor.rgb*=mix(1.,.52+stone-.44*crack,cliff)*mix(.78,1.19,macro.g)*(1.-moisture*.43);
          roughnessFactor=mix(roughnessFactor,.19,moisture);
          soilOcclusion*=1.-cliff*.29*crack;
        }
        float asphalt=1.-smoothstep(-.12,.12,vEdge);
        float stripe=1.-smoothstep(.045,.1,abs(vEdge+.32));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.042,.049,.056)*(.55+grains.x)+vec3(.72,.68,.5)*stripe,asphalt);
        if(roadWidth>0.){
          float lane=abs(p.x);
          float width=roadWidth>16.?.23:.086;
          float dash=1.-smoothstep(width,width+.05,lane);
          dash*=smoothstep(.38,.4,fract(p.y/(roadWidth>16.?14.:7.)));
          float rubber=1.-smoothstep(.16,.48,abs(lane-1.1+macro.b*.18));
          diffuseColor.rgb*=1.-asphalt*rubber*.19;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.77,.72),asphalt*dash*(.69+.29*grains.x));
        }
        metalnessFactor*=1.-asphalt;
        roughnessFactor=mix(clamp(roughnessFactor,.04,1.),.82,asphalt);
        float skySide=inverseTransformDirection(normal,viewMatrix).y;
        float wet=deposit.x*smoothstep(.14,1.,skySide)*(.73+.27*macro.b);
        float snow=deposit.y*smoothstep(.24,.82,skySide+.35*(macro.a-.5))*(1.-.42*asphalt);
        diffuseColor.rgb=mix(diffuseColor.rgb*(1.-wet*.48),vec3(.77,.85,.94)*(.73+grains.a*.48),snow);
        roughnessFactor=mix(mix(roughnessFactor,.105,wet),.87,snow);
        vec3 axisX=mat3(viewMatrix)*vec3(1.,0.,0.);
        vec3 tangentX=normalize(axisX-normal*dot(axisX,normal));
        normal=normalize(normal+tangentX*slopes.x+cross(normal,tangentX)*slopes.y);
        float micro=flake+dot(w*procedural,grains*vec4(.012,.016,.055,.012));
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
    this.maps.dispose()
    this.texture.dispose()
    this.material.dispose()
  }
}
