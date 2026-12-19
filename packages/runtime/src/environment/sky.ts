import * as T from 'three'
import type { Level } from '../format'
export const noise = `
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise2d(vec2 uv){
 vec2 p=floor(uv),f=fract(uv); f=f*f*(3.-2.*f);
 return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+1.),f.x),f.y);
}
float fbm(vec2 p){
 float a=.53,b=0.;
 for(int i=0;i<5;i++){b+=a*noise2d(p);p=mat2(1.6,1.2,-1.2,1.6)*p+8.3;a*=.49;}
 return b;
}`
export function atmosphere(light: Level['light'], density: number) {
  const night = light === 'night',
    gold = light === 'sunset'
  const sun = new T.Vector3(-0.52, night ? 0.39 : gold ? 0.135 : 0.64, -1).normalize()
  const haze = new T.Color(night ? 0x455476 : gold ? 0xfec098 : 0xbfdcef)
  const uniforms = {
    sun: { value: sun },
    haze: { value: haze },
    time: { value: 0 },
    cover: { value: 0 },
    nightLight: { value: night ? 1 : 0 },
    wake: { value: new T.Vector4(0, 0, 0, 0) },
    flow: { value: new T.Vector2() },
    density: { value: density },
    zenith: { value: new T.Color(night ? 0x10142b : gold ? 0x315787 : 0x1263af) },
    glow: {
      value: new T.Color(night ? 0xb4eaff : gold ? 0xff993b : 0xfff4dc).multiplyScalar(
        night ? 0.32 : 1.35,
      ),
    },
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(480, 36, 18),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
      fragmentShader: `varying vec3 dir;
  uniform vec3 sun,zenith,glow,haze;
  uniform float time,cover,nightLight;uniform vec2 flow;
  ${noise}
  void main(){
    vec3 d=normalize(dir);
    float h=max(0.,d.y);
    float disk=length(sun-d);
    vec3 col=mix(haze,zenith,1.-exp(-3.8*h));
    vec2 uv=d.xz/(h+.09)*.78;
    uv.x+=time*.012;uv+=flow;
    if(nightLight>.01){
      vec2 cell=d.xz/max(.16,.8+d.y)*315.;
      float star=hash(floor(cell));
      float core=1.-smoothstep(.025,.28,length(fract(cell)-.5));
      col+=vec3(.66,.76,1.)*smoothstep(.981,1.,star)*core*nightLight*smoothstep(.04,.45,h);
    }
    float cloud=fbm(uv)+.13*noise2d(uv*15.);
    float edge=smoothstep(.52,.79,cloud+cover*.45)*smoothstep(.01,.24,h);
    col=mix(col,haze*(1.32-.81*cloud)+glow*.38*exp(-disk),edge);
    col+=glow*(.42*exp(-3.*disk)+1.4*exp(-17.*disk)+8.*(1.-smoothstep(.019,.022,disk)))*(1.-.88*edge);
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -100
  return { sky, uniforms }
}
