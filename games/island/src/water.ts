import { Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'

// Colours in this unlit water shader are specified directly in display space.
export function createWater() {
  const material = new ShaderMaterial({
    uniforms: { time: { value: 0 }, tint: { value: new Vector3(1, 1, 1) } },
    vertexShader: `
      varying vec2 point;
      void main() {
        vec4 world = modelMatrix * vec4(position,1.);
        point = world.xz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      varying vec2 point;
      uniform float time;
      uniform vec3 tint;
      float hash(vec2 uv) {return fract(sin(dot(mod(uv,256.),vec2(41.32,19.51))) * 4312.5);}
      float facet(vec2 p) {
        vec2 b=floor(p);
        return hash(b+step(1.,fract(p.x)+fract(p.y))*.5);
      }
      void main(){
        vec2 q = point*vec2(.89,1.05);
        float d=length(q);
        float f=facet(q*1.25)*.6+facet(q*2.5)*.4;
        float r=d+.17*sin(q.x*2.+time)+.13*sin(q.y*3.)+.29*f;
        vec3 col=mix(vec3(.12,.78,.79),vec3(.32,.80,.91),smoothstep(4.1,6.,r));
        col=mix(col,vec3(.82,.94,.98),smoothstep(5.4,11.7,r));
        col+= (f-.5)*.13*(1.-smoothstep(6.,11.,d));
        float pulse=sin(r*10.-time*1.8+sin(point.x));
        col+=.15*smoothstep(.78,.98,pulse)*(1.-smoothstep(4.5,5.7,d));
        col+=.17*(1.-smoothstep(4.1,4.79,r));
        col-=.22*(1.-smoothstep(3.7,4.21,d));
        gl_FragColor=vec4(col*tint,1.);
      }`,
  })
  const mesh = new Mesh(new PlaneGeometry(240, 240), material)
  mesh.rotation.x = -Math.PI / 2
  return mesh
}
