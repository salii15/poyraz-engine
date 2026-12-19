import { mirrorUniforms, mirrorShader, planar } from './mirror.ts'
import * as T from 'three'
import { noise, type atmosphere } from './sky.ts'
export function ocean(
  uniforms: ReturnType<typeof atmosphere>['uniforms'],
  swell: number,
  segments = 200,
  extent = 640,
) {
  const g = new T.PlaneGeometry(extent, extent, segments, segments).rotateX(-Math.PI / 2)
  // Keep close hull contacts well sampled and spend fewer vertices at the horizon.
  if (segments !== 200) {
    const p = g.getAttribute('position')
    const warp = (v: number) => v * (0.22 + (0.78 * Math.abs(v)) / (extent / 2))
    for (let i = 0; i < p.count; i++) {
      p.setX(i, warp(p.getX(i)))
      p.setZ(i, warp(p.getZ(i)))
    }
  }
  g.setAttribute(
    'bed',
    new T.BufferAttribute(new Float32Array(g.getAttribute('position').count), 1),
  )
  const water = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: {
        ...uniforms,
        ...mirrorUniforms(),
        basin: { value: false },
        travel: { value: 0 },
        largeWake: { value: false },
        seaState: { value: 1 },
        coastline: { value: new T.Vector2(1, 6) },
        spectrum: { value: Array.from({ length: 4 }, () => new T.Vector4()) },
        swell: { value: swell },
      },
      vertexShader: `attribute float bed;uniform bool basin;uniform vec4 spectrum[4];uniform float seaState,travel;
 varying float waterDepth,crestHeight;varying vec2 waveSlope;varying vec3 v; uniform float time,swell;
   void main(){
    v=(modelMatrix*vec4(position,1.)).xyz;
    waveSlope=vec2(0.);waterDepth=bed;crestHeight=0.;
    if(basin){float strength=clamp(bed*.29,.08,1.)*seaState*swell;for(int i=0;i<4;i++){vec4 band=spectrum[i];float angle=dot(band.xy,v.xz+vec2(0.,travel))-time*band.z;crestHeight+=band.w*sin(angle);waveSlope+=band.xy*band.w*cos(angle)*strength;}v.y+=-2.+strength*crestHeight;waterDepth+=strength*crestHeight;}else v.y+=-2.+swell*(.18*sin(.5*v.x+time)+.09*cos(.8*v.x+.6*v.z-time*1.4));
    gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
   }`,
      fragmentShader: `varying vec3 v;uniform float time,density,swell;
    uniform vec3 haze,glow,sun,zenith; uniform vec4 wake; uniform bool basin; uniform vec2 coastline; uniform float seaState,visibilityRange,travel;uniform bool largeWake;
    varying float waterDepth,crestHeight;varying vec2 waveSlope;
    ${segments <= 64 ? noise.replace('i<5', 'i<3') : noise}
    ${mirrorShader}
    float wave(vec2 p){
      return fbm(p*vec2(.7,1.4)+time*vec2(.27,.2))+.33*noise2d(4.*p-time*.45);
    }
    void main(){
      vec3 eye=normalize(cameraPosition-v);
      float dist=distance(v,cameraPosition);
      vec2 p=(v.xz+vec2(0.,travel))*.65;
      float a=wave(p);
      vec2 slope=(a-vec2(wave(p+vec2(.04,0.)),wave(p+vec2(0.,.04))))*swell;
      vec3 n=normalize(vec3(slope.x*1.3+.06*swell*cos(.5*v.x+time),1.,slope.y));
      if(basin)n=normalize(vec3(slope.x*1.25-waveSlope.x,1.,slope.y*1.25-waveSlope.y));
      vec3 r=reflect(-eye,n);
      float f=pow(1.-max(dot(n,eye),0.),4.);
      vec3 water=mix(vec3(.006,.08,.14),vec3(.015,.49,.44),exp(-abs(v.x+14.)*.1))*haze;
      if(basin){
        float d=max(waterDepth,0.);
        float shallow=exp(-d*2.7/coastline.y);
        water=mix(vec3(.003,.048,.099),vec3(.026,.48,.44),shallow)*haze;
        water=mix(water,vec3(.48,.52,.335)*haze,exp(-d*1.75)*.84);
      }
      vec3 env=mix(haze,zenith,smoothstep(0.,.55,r.y));
      vec3 reflectedLight=mirrorAt(vec3(v.x,v.y,v.z),n.xz*.064,env);
      vec3 col=mix(water,reflectedLight,.095+.88*f);
      float shine=max(dot(r,sun),0.);
      col+=glow*(.56*pow(shine,38.)+8.*pow(shine,670.));
      if(basin){
        float froth=1.-smoothstep(.06,.44+.9*a,waterDepth);
        float breaker=(1.-smoothstep(0.,3.,waterDepth))*smoothstep(.45,.84,a+.14*sin(waterDepth*8.-time*1.8));
        float whitecap=smoothstep(.54,1.2,crestHeight*seaState*swell)*smoothstep(.45,.83,a);
        if(largeWake){
          whitecap*=smoothstep(.54,.98,a)*.48;
          float bow=smoothstep(-155.,-90.,v.z);
          float side=abs(v.x);
          float width=24.*smoothstep(-157.,-95.,v.z)+max(0.,v.z-95.)*.24;
          float wash=1.-smoothstep(.0,8.+a*11.,abs(side-width+5.*(a-.45)));
          float churn=(1.-smoothstep(12.,38.,side))*smoothstep(129.,157.,v.z);
          float eddies=fbm(vec2(v.x*.12,(v.z+travel)*.048)+a);
          whitecap+=bow*(wash+churn)*(1.-smoothstep(145.,446.,v.z))*smoothstep(.35,.87,eddies+a*.28);
        }
        col=mix(col,haze*1.45,clamp(coastline.x*(froth*.7+breaker+whitecap),0.,1.));
      }else col+=smoothstep(.91,1.13,a)*exp(-.12*abs(v.x+14.))*haze;
      if(dot(wake.zw,wake.zw)>.003){
        vec2 offset=v.xz-wake.xy;
        vec2 aft=normalize(wake.zw);
        float behind=dot(offset,aft);
        float span=abs(dot(offset,vec2(-aft.y,aft.x)));
        float trail=smoothstep(-1.,3.,behind)*(1.-smoothstep(4.,21.,behind));
        float crest=abs(span-(.83+behind*.29+.48*(a-.5)));
        float foam=(1.-smoothstep(.01,.97,crest))+.64*(1.-smoothstep(.35,2.,span));
        col=mix(col,haze*1.5,clamp(foam*trail*length(wake.zw)*smoothstep(.26,.82,a),0.,1.));
      }
      col=mix(haze,col,exp(-density*density*dist*dist));
      if(basin)col=mix(col,haze,smoothstep(visibilityRange*.6,visibilityRange,dist));
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  )
  if (segments > 64 && segments !== 200) planar(water, -2, 512, 85)
  return water
}
