import * as T from 'three'

// An open tapered plume in jet-local space, lit from the nozzle to the cooler tail.
export function exhaust(low: boolean) {
  const u = { time: { value: 0 }, thrust: { value: 0 } }
  const geo = new T.CylinderGeometry(0.105, 0.469, 1, low ? 10 : 24, low ? 5 : 18, true)
    .translate(0, 0.5, 0)
    .rotateX(Math.PI / 2)
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    uniforms: u,
    vertexShader: `
 varying vec2 st;uniform float time,thrust;
 void main(){
  vec3 p=position;
  st=vec2(uv.x,p.z);
  float ripple=sin(p.z*31.-time*17.+uv.x*12.566)*.043;
  p.xy*=1.+ripple+.11*sin(p.z*26.);
  p.xy+=vec2(sin(time*12.+p.z*13.),cos(time*17.+p.z*9.))*.082*p.z*p.z;
  p.z*=.14+thrust*thrust*5.4;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `
 varying vec2 st;uniform float time,thrust;
 void main(){
 float x=st.y;
 float cells=pow(abs(cos(13.*x)),6.);
 float flow=sin(st.x*37.699+sin(time*13.-32.*x)+time*2.)*.12+.85;
 float intensity=(.33+.67*cells)*flow*(1.-smoothstep(.08,1.,x));
 vec3 hot=mix(vec3(1.,.42,.095),vec3(.28,.48,1.),smoothstep(0.,.43,x));
 gl_FragColor=vec4(hot*1.85,intensity*thrust);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
  mat.forceSinglePass = true
  const root = new T.Group()
  for (const sign of [-1, 1]) {
    const flame = new T.Mesh(geo, mat)
    flame.position.set(sign * 0.93, 2.22, 7.87)
    flame.frustumCulled = false
    root.add(flame)
  }
  const spill = new T.PointLight(0xff7422, 0, 10, 2)
  spill.position.set(0, 2.6, 9.4)
  if (!low) root.add(spill)
  return {
    root,
    update(t: number, power: number, gain: number) {
      const heat = gain * (0.15 + 0.85 * power) * (0.965 + 0.035 * Math.sin(t * 39))
      u.time.value = t
      u.thrust.value = heat
      spill.intensity = 25 * heat * heat
      root.visible = gain > 0.001
      return heat
    },
  }
}

// Desktop refracts a copy of the main framebuffer. The mobile path needs no screen copy.
export function wetGlass(camera: T.Camera, low: boolean) {
  const dims = new T.Vector2()
  const u = {
    viewSize: { value: new T.Vector2(1, 1) },
    clock: { value: 0 },
    rainfall: { value: 0 },
    velocity: { value: 0 },
    image: { value: null as T.FramebufferTexture | null },
  }
  const mat = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
    vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
 varying vec2 st;uniform vec2 viewSize;uniform float clock,rainfall,velocity;
 uniform sampler2D image;
 float rnd(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}
 vec3 beads(vec2 p,float sz,float seed){
   vec2 grid=p*sz+seed;
   float stream=rnd(vec2(floor(grid.x),seed));
   grid.y+=clock*(.17+.76*stream-velocity*1.9)*(.72+.36*sin(stream*19.));
   vec2 id=floor(grid);
   float a=rnd(id);
   vec2 d=fract(grid)-vec2(.25+.5*rnd(id+7.1),.25+.5*rnd(id+1.7));
   d.x+=.02*sin(d.y*6.+a*41.);
   d.y*=.82-.25*velocity;
   float r=(.047+.146*a)*(.74+.26*rainfall);
   float edge=length(d)/r;
   float mask=(1.-smoothstep(.84,1.,edge))*step(rnd(id+12.7),.16+rainfall*.6);
   return vec3(d/r*mask,mask);
 }
 void main(){
   vec2 p=(st-.5)*vec2(viewSize.x/viewSize.y,1.);
   float area=1.-smoothstep(.94,1.,length((p+vec2(0.,.22))/vec2(.84,.61)));
   area*=smoothstep(.235,.36,st.y);
   if(area<.005)discard;
   p.x+=.18*velocity*(st.y-.5);
   vec3 d=beads(p,18.,4.);
   ${low ? '' : 'd+=beads(p,42.,17.);'}
   float mask=clamp(d.z,0.,1.)*area*smoothstep(0.,.18,rainfall);
   if(mask<.01)discard;
   float lit=pow(max(0.,1.-length(d.xy-vec2(-.33,.43))),4.);
   float rim=smoothstep(.49,.96,length(d.xy));
   vec3 sheen=vec3(.78,.91,1.)*(1.48*lit+.23*rim);
   ${low ? 'gl_FragColor=vec4(sheen+.09,mask*.57);' : 'vec3 back=texture2D(image,st-d.xy*.013).rgb;gl_FragColor=vec4(back*(.87-.36*rim)+sheen,mask);'}
 }`,
  })
  const screen = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
  screen.frustumCulled = false
  screen.renderOrder = 1200
  screen.layers.set(6)
  camera.layers.enable(6)
  camera.add(screen)
  screen.onBeforeRender = (renderer, _, cam) => {
    if (cam !== camera) return
    renderer.getDrawingBufferSize(dims)
    if (!dims.equals(u.viewSize.value)) {
      u.viewSize.value.copy(dims)
      if (!low) {
        u.image.value?.dispose()
        u.image.value = new T.FramebufferTexture(dims.x, dims.y)
        u.image.value.minFilter = u.image.value.magFilter = T.LinearFilter
      }
    }
    if (u.image.value) renderer.copyFramebufferToTexture(u.image.value)
  }
  mat.addEventListener('dispose', () => u.image.value?.dispose())
  return (t: number, rain: number, speed: number, inside: boolean) => {
    screen.visible = inside && rain > 0.001
    u.rainfall.value = rain
    u.clock.value = t
    u.velocity.value = Math.min(1, speed / 110)
  }
}
