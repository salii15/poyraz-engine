import * as T from 'three'
import { noise, type atmosphere } from './sky.ts'
export function ocean(
  uniforms: ReturnType<typeof atmosphere>['uniforms'],
  swell: number,
  segments = 200,
) {
  const g = new T.PlaneGeometry(640, 640, segments, segments).rotateX(-Math.PI / 2)
  const water = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: { ...uniforms, swell: { value: swell } },
      vertexShader: `varying vec3 v; uniform float time,swell;
   void main(){
    v=(modelMatrix*vec4(position,1.)).xyz;
    v.y+=-2.+swell*(.18*sin(.5*v.x+time)+.09*cos(.8*v.x+.6*v.z-time*1.4));
    gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
   }`,
      fragmentShader: `varying vec3 v;uniform float time,density,swell;
    uniform vec3 haze,glow,sun,zenith;
    ${noise}
    float wave(vec2 p){
      return fbm(p*vec2(.7,1.4)+time*vec2(.27,.2))+.33*noise2d(4.*p-time*.45);
    }
    void main(){
      vec3 eye=normalize(cameraPosition-v);
      float dist=distance(v,cameraPosition);
      vec2 p=v.xz*.65;
      float a=wave(p);
      vec2 slope=(a-vec2(wave(p+vec2(.04,0.)),wave(p+vec2(0.,.04))))*swell;
      vec3 n=normalize(vec3(slope.x*1.3+.06*swell*cos(.5*v.x+time),1.,slope.y));
      vec3 r=reflect(-eye,n);
      float f=pow(1.-max(dot(n,eye),0.),4.);
      vec3 water=mix(vec3(.006,.08,.14),vec3(.015,.49,.44),exp(-abs(v.x+14.)*.1))*haze;
      vec3 col=mix(water,mix(haze,zenith,smoothstep(0.,.55,r.y)),.1+.86*f);
      float shine=max(dot(r,sun),0.);
      col+=glow*(.56*pow(shine,38.)+8.*pow(shine,670.));
      col+=smoothstep(.91,1.13,a)*exp(-.12*abs(v.x+14.))*haze;
      col=mix(haze,col,exp(-density*density*dist*dist));
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  )
  return water
}
