import * as T from 'three'
import { hash } from './land.ts'

// Blades share a root clump and bend away from it. Indexed ribbons keep
// shaded gradients continuous along each blade, even at grazing angles.
export function meadow() {
  const pos: number[] = [],
    rgb: number[] = [],
    idx: number[] = []
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4,
      r = 0.26 * Math.sqrt(hash(i, 0, 503)),
      c = Math.cos(a),
      s = Math.sin(a)
    const h = 0.18 + 0.33 * hash(i, 1, 503),
      bend = 0.07 + r * 0.6
    const tint = new T.Color('#496226').lerp(new T.Color('#b69e51'), hash(i, 2, 503) ** 3)
    const base = pos.length / 3
    for (const t of [0, 0.53, 1]) {
      const l = 0.29 + 1.38 * t,
        w = 0.026 * (1 - 0.94 * t)
      for (const side of [-1, 1]) {
        pos.push(
          c * (r + bend * t * t) + s * side * w,
          h * t - 0.056,
          s * (r + bend * t * t) - c * side * w,
        )
        rgb.push(tint.r * l, tint.g * l, tint.b * l)
      }
    }
    for (const j of [base, base + 2]) idx.push(j, j + 2, j + 1, j + 1, j + 2, j + 3)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
export function surfaceResponse(
  material: T.MeshStandardMaterial,
  kind: 'tree' | 'grass' | 'rock',
  wind: T.Vector3,
  cover: T.Vector2,
  grain: T.Texture,
) {
  material.customProgramCacheKey = () => 'understory-' + kind
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      gust: { value: wind },
      deposit: { value: cover },
      pebbles: { value: grain },
    })
    shader.vertexShader =
      'uniform vec3 gust; varying vec3 patchPos;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
 #include <begin_vertex>
 patchPos=(instanceMatrix*vec4(position,1.)).xyz;
 ${
   kind === 'rock'
     ? ''
     : `
 float phase=dot(instanceMatrix[3].xz,vec2(.39,.17))+gust.z*1.9;
 float flex=${kind === 'grass' ? 'max(0.,position.y)*.055' : 'pow(max(0.,position.y)*.18,2.)*.018'};
 vec2 displacement=gust.xy*flex*(.62+.32*sin(phase)+.17*sin(phase*2.46+position.y));
 transformed.xz+=displacement*mat2(instanceMatrix[0].xz,instanceMatrix[2].xz)/max(.1,length(instanceMatrix[0].xyz));
 `
 }
 `,
      )
    shader.fragmentShader =
      'uniform vec2 deposit; uniform sampler2D pebbles; varying vec3 patchPos;\n' +
      shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
 #include <normal_fragment_maps>
 float skySide=max(0.,inverseTransformDirection(normal,viewMatrix).y);
 ${
   kind === 'rock'
     ? `
 vec4 grit=texture2D(pebbles,patchPos.xz*.56+patchPos.y*vec2(.19,.63));
 float moss=smoothstep(.41,.66,grit.a)*smoothstep(.23,.91,skySide);
 diffuseColor.rgb=mix(diffuseColor.rgb*(.48+grit.b),vec3(.084,.112,.036)*(.36+grit.g),moss);
 normal=normalize(normal+vec3(dFdx(grit.b),dFdy(grit.b),0.)*.71);
 `
     : ''
 }
 diffuseColor.rgb*=1.-.28*deposit.x;
 roughnessFactor=mix(roughnessFactor,.32,deposit.x*.83);
 float frost=deposit.y*smoothstep(.08,.78,skySide+.16*sin(patchPos.y*14.));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.86,.97),frost*.68*clamp(.68+.32*sin(patchPos.z*5.+patchPos.y*7.),.38,1.));
 `,
      )
  }
}
