import { cloudField, cumulus } from './clouds.ts'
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
    field: { value: cloudField() },
    sun: { value: sun },
    haze: { value: haze },
    time: { value: 0 },
    cover: { value: 0 },
    nightLight: { value: night ? 1 : 0 },
    visibilityRange: { value: 158 },
    daylight: { value: night ? 0 : 1 },
    moon: { value: 1 },
    cloudCost: { value: 0 },
    squall: { value: 0 },
    bolt: { value: new T.Vector3() },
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
  uniform vec3 bolt;
 uniform float time,cover,nightLight,daylight,moon,cloudCost,squall;uniform vec2 flow;
  ${noise}
  ${cumulus}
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
    float cirrus=noise2d(uv*vec2(2.,7.)-flow*.45);
    col=mix(col,haze*1.14,smoothstep(.52,.95,cirrus)*.13*daylight*h);

    float solarHalo=exp(-disk*4.)*.22+exp(-disk*24.)*1.2;
    float diskMask=1.-smoothstep(.018,.021,disk);
    col+=glow*daylight*(solarHalo+diskMask*8.)*(1.-cover*.98);
    if(daylight<.99&&disk<.16){
      vec3 east=normalize(cross(sun,vec3(0.,1.,0.)));
      vec2 local=vec2(dot(d,east),dot(d,cross(east,sun)))/.026;
      float sphere=sqrt(max(0.,1.-dot(local,local)));
      float phase=moon*3.14159265;
      float terminator=smoothstep(-.04,.04,local.x*sin(phase)-sphere*cos(phase));
      float albedo=.64+.34*noise2d(local*8.);
      vec3 lunar=vec3(.62,.8,1.)*((terminator*albedo*1.3+.025)*(1.-smoothstep(.95,1.,length(local)))+.31*moon*exp(-disk*33.));
      col+=lunar*(1.-daylight);
    }
    float edge=smoothstep(.52,.79,cloud+cover*.45)*smoothstep(.01,.24,h);
    float shade=1.32-.81*cloud-.31*squall;
    float rim=exp(-disk*4.)*(1.-edge)*daylight;
    if(cloudCost>.5&&d.y>-.005)col=banks(d,col,disk);
    else col=mix(col,haze*max(.16,shade)+glow*(.21*exp(-disk)+rim*.77),edge);
    if(bolt.y>.005&&d.z<-.2&&h>.002){
      float sx=d.x/-d.z-bolt.x;
      float height=d.y/-d.z;
      float kink=.11*(noise2d(vec2(height*14.,bolt.z))-.5)+.025*(noise2d(vec2(height*94.,bolt.z))-.5);
      float path=abs(sx+kink+.22*height);
      float fork=abs(sx+kink-.1*height+.071);
      if(height<.22&&height>.085)path=min(path,fork*1.8);
      float arc=exp(-path*280.)*4.+exp(-path*31.)*.65;
      col+=vec3(.65,.76,1.)*bolt.y*(arc*(1.-smoothstep(.23,.49,height))+.22*exp(-abs(sx)*4.));
    }
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
    }),
  )
  sky.material.addEventListener('dispose', () => uniforms.field.value.dispose())
  sky.frustumCulled = false
  sky.renderOrder = -100
  return { sky, uniforms }
}
