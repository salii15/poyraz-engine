import * as T from 'three'
import type { Surface } from './format'
type Family = NonNullable<Surface['shader']>
const patterns: Record<Exclude<Family, 'standard'>, string> = {
  concrete: `float grain=pzNoise(pos*112.);
  float pits=smoothstep(.71,.92,grain);
  float dust=pzNoise(pos*4.)*.32+pzNoise(pos*24.)*.18;
  float relief=grain*.33+dust-pits*.6;
  vec3 tint=vec3(.73,.71,.67)*(.63+dust+grain*.3-pits*.54);
  float grainRough=.17*(grain-.5)+.16*pits;`,
  brushed: `float grain=pzNoise(pos*vec3(5.,265.,265.));
  float relief=grain*.18;
  vec3 tint=vec3(.87,.94,1.)*(.65+.55*grain);
  float grainRough=(grain-.5)*.31;`,
  basalt: `float stratum=pzNoise(pos*vec3(4.,19.,4.)+pzNoise(pos*3.));
  float relief=.47*pzNoise(pos*58.)+stratum;
  vec3 tint=mix(vec3(.16,.185,.21),vec3(.72,.63,.5),smoothstep(.25,1.2,relief));
  float grainRough=(relief-.68)*.33;`,
  asphalt: `float grit=pzNoise(pos*110.);
  float pool=smoothstep(.38,.7,pzNoise(pos*.83)+.12*pzNoise(pos*5.));
  float relief=(grit-.5)*(1.-pool*.94);
  vec3 tint=mix(vec3(.84,.82,.8),vec3(.32,.39,.46),pool)*(.72+.61*grit);
  float grainRough=.16*grit-pool*.61;`,
}
const common = `
varying vec3 pzPoint;
uniform vec3 pzControls;
float pzHash(vec3 p){
  p=fract(p*.1031);
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float pzNoise(vec3 p){
  vec3 a=floor(p),t=fract(p);
  t=t*t*(3.-2.*t);
  vec3 x=vec3(1,0,0),y=x.yxz,z=x.yzx;
  return mix(mix(mix(pzHash(a),pzHash(a+x),t.x),mix(pzHash(a+y),pzHash(a+x+y),t.x),t.y),
   mix(mix(pzHash(a+z),pzHash(a+x+z),t.x),mix(pzHash(a+y+z),pzHash(a+1.),t.x),t.y),t.z);
}`
const controls = new WeakMap<T.MeshStandardMaterial, { family: Family; params: T.Vector3 }>()
// Extend the standard lighting path so shadows, IBL, skinning and maps still work.
export function shading(m: T.MeshStandardMaterial, s?: Partial<Surface>) {
  const family = s?.shader ?? 'standard'
  const old = controls.get(m)
  if (!old && family === 'standard' && !s?.wet) return
  const params = old?.params ?? new T.Vector3()
  params.set(s?.detail ?? 0.8, s?.repeat ?? 1, s?.wet ?? 0)
  if (old?.family === family) return
  controls.set(m, { family, params })
  m.customProgramCacheKey = () => 'pz-pbr-1-' + family
  m.onBeforeCompile = (program) => {
    program.uniforms.pzControls = { value: params }
    program.vertexShader =
      'varying vec3 pzPoint;\n' +
      program.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n pzPoint=position;',
      )
    program.fragmentShader =
      common +
      '\n' +
      program.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
    #include <normal_fragment_maps>
    vec3 pos=pzPoint*pzControls.y;
    float weight=pzControls.x;
    ${
      family === 'standard'
        ? ''
        : patterns[family] +
          `
    float filterWidth=max(length(dFdx(pos)),length(dFdy(pos)));
    float closeDetail=1.-smoothstep(.009,.065,filterWidth);
    diffuseColor.rgb*=mix(vec3(1.),tint,weight);
    roughnessFactor+=grainRough*weight;
    vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
    vec3 u=cross(dy,normal),v=cross(normal,dx);
    float det=dot(dx,u);
    vec3 slope=(u*dFdx(relief)+v*dFdy(relief))*sign(det);
    normal=normalize(normal-slope*.0028*weight*closeDetail/max(abs(det),1.e-9));
    `
    }
    diffuseColor.rgb*=1.-pzControls.z*.39;
    roughnessFactor=mix(clamp(roughnessFactor,.045,1.),.075,pzControls.z);
   `,
      )
  }
  m.needsUpdate = true
}
