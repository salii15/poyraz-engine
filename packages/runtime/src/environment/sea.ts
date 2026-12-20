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
 varying float waterDepth,crestHeight,crestSteep;varying vec2 waveSlope;varying vec3 v; uniform float time,swell;
   void main(){
    v=(modelMatrix*vec4(position,1.)).xyz;
    waveSlope=vec2(0.);waterDepth=bed;crestHeight=0.;crestSteep=0.;
    if(basin){
      float strength=clamp(bed*.29,.08,1.)*seaState*swell;
      vec2 horiz=vec2(0.);
      for(int i=0;i<4;i++){
        vec4 band=spectrum[i];
        float k=max(length(band.xy),.001);
        vec2 dir=band.xy/k;
        float angle=dot(band.xy,v.xz+vec2(0.,travel))-time*band.z;
        float s=sin(angle),c=cos(angle);
        // Trochoidal Gerstner displacement: sharpens crests and widens troughs
        float amp=band.w*strength;
        float chop=clamp(amp*k*.42,0.,.28);
        horiz-=dir*(chop/k)*c;
        crestHeight+=band.w*s;
        crestSteep+=chop*max(s,0.);
        waveSlope+=band.xy*amp*c;
      }
      v.xz+=horiz;
      v.y+=-2.+strength*crestHeight;
      waterDepth+=strength*crestHeight;
    }else{
      float p1=.5*v.x+time;
      float p2=.8*v.x+.6*v.z-time*1.4;
      float p3=.35*v.x-.48*v.z+time*.85;
      float h=.18*sin(p1)+.09*cos(p2)+.045*sin(p3);
      v.xz-=swell*vec2(.06*cos(p1)-.03*sin(p2),.025*cos(p3));
      v.y+=-2.+swell*h;
      crestHeight=h;
      crestSteep=max(0.,h)*swell;
      waveSlope=swell*vec2(.09*cos(p1)-.072*sin(p2)+.016*cos(p3),-.054*sin(p2)-.022*cos(p3));
    }
    gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
   }`,
      fragmentShader: `varying vec3 v;uniform float time,density,swell;
    uniform vec3 haze,glow,sun,zenith; uniform vec4 wake; uniform bool basin; uniform vec2 coastline; uniform float seaState,visibilityRange,travel;uniform bool largeWake;
    varying float waterDepth,crestHeight,crestSteep;varying vec2 waveSlope;
    ${segments <= 64 ? noise.replace('i<5', 'i<3') : noise}
    ${mirrorShader}
    float wave(vec2 p){
      // Counter-propagating dual-scale capillary ripples for realistic wind chop
      vec2 pA=p*vec2(.72,1.38)+time*vec2(.26,.19);
      vec2 pB=p*vec2(1.45,-1.18)-time*vec2(.18,.31);
      float macro=fbm(pA)*.68+fbm(pB)*.32;
      float micro=.28*noise2d(4.4*p-time*vec2(.48,.34))+.14*noise2d(9.2*p+time*vec2(.62,-.55));
      return macro+micro;
    }
    void main(){
      vec3 eye=normalize(cameraPosition-v);
      float dist=distance(v,cameraPosition);
      // Attenuate micro-normal ripples with distance to prevent horizon aliasing
      float detailFade=exp(-dist*.0045);
      vec2 p=(v.xz+vec2(0.,travel))*.62;
      float a=wave(p);
      float eps=mix(.09,.035,detailFade);
      vec2 slope=(a-vec2(wave(p+vec2(eps,0.)),wave(p+vec2(0.,eps))))*swell*(.45+.55*detailFade);
      vec3 n=normalize(vec3(slope.x*1.22-waveSlope.x,1.,slope.y*1.22-waveSlope.y));
      vec3 r=reflect(-eye,n);
      float ndotv=max(dot(n,eye),0.);
      // Physically-based Schlick Fresnel for water (IOR 1.333 -> F0 = 0.02)
      float fresnel=.02+.98*pow(1.-ndotv,5.);
      // Beer-Lambert depth absorption: abyssal indigo-navy transitioning to sunlit turquoise
      vec3 deepCol=vec3(.004,.042,.088);
      vec3 shallowCol=vec3(.022,.46,.44);
      vec3 water=mix(deepCol,shallowCol,exp(-abs(v.x+14.)*.095))*haze;
      if(basin){
        float d=max(waterDepth,0.);
        float shallow=exp(-d*2.4/max(coastline.y,1.));
        water=mix(vec3(.002,.038,.082),vec3(.028,.49,.45),shallow)*haze;
        water=mix(water,vec3(.46,.50,.32)*haze,exp(-d*1.85)*.82);
      }
      // Subsurface scattering (SSS): translucent emerald-jade glow through backlit wave crests
      vec3 lightDir=normalize(sun);
      vec3 sssDir=normalize(lightDir+n*.48);
      float sssView=pow(clamp(dot(eye,-sssDir),0.,1.),4.);
      float sssMask=smoothstep(-.05,.85,crestHeight*swell+crestSteep*.8)*max(0.,lightDir.y+.25);
      water+=vec3(.03,.34,.31)*glow*(sssView*.72+.18*max(0.,dot(n,lightDir)))*sssMask;

      vec3 env=mix(haze,zenith,smoothstep(-.05,.62,r.y));
      vec3 reflectedLight=mirrorAt(vec3(v.x,v.y,v.z),n.xz*.068,env);
      vec3 col=mix(water,reflectedLight,clamp(.06+.92*fresnel,0.,1.));

      // Dual-lobe solar glint: broad warm sun sheen + crisp GGX-like glitter sparkle
      vec3 halfVec=normalize(lightDir+eye);
      float ndoth=max(dot(n,halfVec),0.);
      float rdots=max(dot(r,lightDir),0.);
      float glitter=pow(ndoth,520.)*6.5+pow(rdots,42.)*.52;
      col+=glow*glitter*(.45+.55*detailFade);

      if(basin){
        float froth=1.-smoothstep(.05,.46+.85*a,waterDepth);
        float breaker=(1.-smoothstep(0.,3.2,waterDepth))*smoothstep(.42,.82,a+.15*sin(waterDepth*8.-time*2.0));
        float whitecap=smoothstep(.42,1.12,crestHeight*seaState*swell+crestSteep*.55)*smoothstep(.44,.82,a);
        if(largeWake){
          whitecap*=smoothstep(.52,.96,a)*.5;
          float bow=smoothstep(-155.,-90.,v.z);
          float side=abs(v.x);
          float width=24.*smoothstep(-157.,-95.,v.z)+max(0.,v.z-95.)*.24;
          float wash=1.-smoothstep(.0,8.+a*11.,abs(side-width+5.*(a-.45)));
          float churn=(1.-smoothstep(12.,38.,side))*smoothstep(129.,157.,v.z);
          float eddies=fbm(vec2(v.x*.12,(v.z+travel)*.048)+a);
          whitecap+=bow*(wash+churn)*(1.-smoothstep(145.,446.,v.z))*smoothstep(.34,.86,eddies+a*.28);
        }
        float foamMask=clamp(coastline.x*(froth*.75+breaker+whitecap),0.,1.);
        vec3 foamCol=mix(vec3(.78,.89,.92),vec3(1.),smoothstep(.35,.85,foamMask))*haze*1.42;
        col=mix(col,foamCol,foamMask);
      }else{
        float shoreFoam=smoothstep(.86,1.12,a+crestSteep*.22)*exp(-.11*abs(v.x+14.));
        col=mix(col,haze*1.42,clamp(shoreFoam,0.,1.));
      }
      if(dot(wake.zw,wake.zw)>.003){
        vec2 offset=v.xz-wake.xy;
        vec2 aft=normalize(wake.zw);
        float behind=dot(offset,aft);
        float span=abs(dot(offset,vec2(-aft.y,aft.x)));
        float trail=smoothstep(-1.,3.,behind)*(1.-smoothstep(4.,23.,behind));
        float crest=abs(span-(.83+behind*.29+.48*(a-.5)));
        float foam=(1.-smoothstep(.01,.97,crest))+.68*(1.-smoothstep(.35,2.1,span));
        float wakeMask=clamp(foam*trail*length(wake.zw)*smoothstep(.25,.8,a),0.,1.);
        col=mix(col,haze*1.52,wakeMask);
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
