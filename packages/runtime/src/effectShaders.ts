export const screenVertex = `
varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`

// Store additive radiance and transmitted light separately for full-resolution compositing.
export const lighting = `
varying vec2 vUv;
uniform sampler2D beauty,zBuffer;
uniform mat4 invProj,proj,world;
uniform vec2 pixel;
uniform int samples,steps,fogSteps;
uniform bool ortho;
uniform vec3 mist,sun;
uniform float radius,strength,reach,reflectionPower,height,density,turbulence,clock;
float hash3(vec3 p){
  p=fract(p*.1031);
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float noise3(vec3 p){
  vec3 a=floor(p), t=fract(p);
  t=t*t*(3.-2.*t);
  vec3 x=vec3(1,0,0), y=x.yxz,z=x.yzx;
  return mix(mix(mix(hash3(a),hash3(a+x),t.x),mix(hash3(a+y),hash3(a+x+y),t.x),t.y),
             mix(mix(hash3(a+z),hash3(a+x+z),t.x),mix(hash3(a+y+z),hash3(a+1.),t.x),t.y),t.z);
}
vec3 positionAt(vec2 uv){
  uv=(floor(uv/pixel)+.5)*pixel;
  vec4 h=invProj*vec4(2.*uv-1.,2.*texture2D(zBuffer,uv).r-1.,1.);
  return h.xyz/h.w;
}
vec3 tangentAt(vec3 p,vec2 stepUV){
  vec3 a=positionAt(vUv+stepUV)-p,b=p-positionAt(vUv-stepUV);
  return abs(a.z)<abs(b.z)?a:b;
}
float visibility(vec3 p,vec3 n,float jitter){
  vec2 spread=.5*radius*vec2(proj[0][0],proj[1][1])/(ortho?1.:max(.1,-p.z));
  float occlusion=0.;
  for(int i=0;i<16;i++){
    if(i>=samples)break;
    float a=float(i)*2.399963+jitter*6.283;
    vec2 uv=vUv+vec2(cos(a),sin(a))*spread*((float(i)+.5)/float(samples));
    vec3 delta=positionAt(uv)-p;
    float d=max(length(delta),.001);
    occlusion+=max(dot(n,delta)/d-.08,0.)*(1.-smoothstep(0.,radius,d));
  }
  return 1.-min(.86,occlusion*3.5*strength/float(samples));
}
vec4 trace(vec3 p,vec3 ray,vec3 n,float gloss){
  vec3 r=reflect(ray,n);
  float fresnel=pow(1.-clamp(dot(-ray,n),0.,1.),3.);
  vec3 start=p+n*.045;
  float last=.035;
  for(int i=1;i<=36;i++){
    if(i>steps) break;
    float s=float(i)/float(steps),t=.05+reach*s*s;
    vec3 q=start+r*t;
    vec4 clip=proj*vec4(q,1.);
    if(clip.w<=0.||abs(clip.z)>clip.w) break;
    vec2 uv=.5+.5*clip.xy/clip.w;
    vec2 edge=min(uv,1.-uv);
    if(min(edge.x,edge.y)<0.)break;
    float gap=positionAt(uv).z-q.z;
    if(gap>0. && gap<.12+abs(r.z)*(t-last)){
      for(int j=0;j<4;j++){
        float mid=(last+t)*.5;
        vec3 probe=start+r*mid;
        vec4 h=proj*vec4(probe,1.);
        vec2 at=.5+.5*h.xy/h.w;
        if(positionAt(at).z>probe.z){t=mid;uv=at;}else last=mid;
      }
      float fade=smoothstep(0.,.09,min(edge.x,edge.y))*(1.-s*s);
      return vec4(texture2D(beauty,uv).rgb,fade*reflectionPower*gloss*(.32+.68*fresnel));
    }
    last=t;
  }
  return vec4(0.);
}
void main(){
  vec3 p=positionAt(vUv);
  vec3 ray=ortho?vec3(0.,0.,-1.):normalize(p);
  float jitter=hash3(vec3(gl_FragCoord.xy,3.));
  vec4 fx=vec4(0.,0.,0.,1.);
  if((samples>0||steps>0)&&texture2D(zBuffer,vUv).r<1.){
    vec3 normal=cross(tangentAt(p,vec2(pixel.x,0.)),tangentAt(p,vec2(0.,pixel.y)));
    if(dot(normal,normal)>1.e-16){
      normal=normalize(normal);
      if(samples>0)fx.a=visibility(p,normal,jitter);
      float gloss=1.-texture2D(beauty,vUv).a;
      if(steps>0&&gloss>.08){
        vec4 hit=trace(p,ray,normal,gloss);
        fx.rgb=hit.rgb*hit.a;
        fx.a*=1.-hit.a;
      }
    }
  }
  if(fogSteps>0){
    vec3 origin=(world*vec4(ortho?vec3(p.xy,0.):vec3(0.),1.)).xyz;
    vec3 dir=mat3(world)*ray;
    float ds=min(ortho?-p.z:length(p),115.)/float(fogSteps);
    float trans=1.;
    for(int i=0;i<14;i++){
      if(i>=fogSteps)break;
      vec3 point=origin+dir*(float(i)+jitter)*ds;
      float layer=exp(-max(0.,point.y)/height);
      float w=noise3(point*.078+vec3(clock*.045,0.,0.));
      trans*=exp(-ds*density*layer*(1.+turbulence*(2.*w-1.)));
    }
    vec3 scatter=mist*(.72+1.35*pow(max(dot(dir,sun),0.),10.));
    fx*=trans;
    fx.rgb+=scatter*(1.-trans);
  }
  gl_FragColor=fx;
}`
export const glow = `
varying vec2 vUv;
uniform sampler2D source;
uniform vec2 axis;
uniform float threshold;
vec3 bright(vec2 at){
  vec3 c=texture2D(source,at).rgb;
  float peak=max(c.r,max(c.g,c.b));
  return c*max(0.,peak-threshold)/max(peak,.001);
}
void main(){
  vec3 col=bright(vUv)*.227027;
  vec2 a=axis*1.384615,b=axis*3.230769;
  col+=(bright(vUv+a)+bright(vUv-a))*.316216;
  col+=(bright(vUv+b)+bright(vUv-b))*.070270;
  gl_FragColor=vec4(col,1.);
}`
export const composite = `
varying vec2 vUv;
uniform sampler2D beauty,overlay,halo;
uniform bool hasLighting,smoothing;
uniform vec2 pixel;
uniform float bloomPower,contrast,saturation,warmth,vignette,grain,clock;
float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
void main(){
  vec3 c=texture2D(beauty,vUv).rgb;
  if(smoothing){
    vec2 a=pixel*vec2(.5,.5),b=pixel*vec2(.5,-.5);
    float nw=luma(texture2D(beauty,vUv-a).rgb),se=luma(texture2D(beauty,vUv+a).rgb);
    float sw=luma(texture2D(beauty,vUv-b).rgb),ne=luma(texture2D(beauty,vUv+b).rgb);
    vec2 dir=vec2(sw+se-nw-ne,nw+sw-ne-se);
    float scale=min(abs(dir.x),abs(dir.y))+max(.008,(nw+se+sw+ne)*.03125);
    dir=clamp(dir/scale,-6.,6.)*pixel;
    vec3 aa=.5*(texture2D(beauty,vUv+dir*.2).rgb+texture2D(beauty,vUv-dir*.2).rgb);
    c=mix(c,aa,smoothstep(.04,.2,length(dir/pixel)));
  }
  if(hasLighting){
    vec4 fx=texture2D(overlay,vUv);
    c=c*fx.a+fx.rgb;
  }
  if(bloomPower>0.)c+=texture2D(halo,vUv).rgb*bloomPower;
  c*=vec3(1.+.2*warmth,1.,1.-.2*warmth);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  c=gl_FragColor.rgb;
  c=mix(vec3(luma(c)),c,saturation);
  c=.18*pow(max(vec3(0.),c/.18),vec3(contrast));
  c*=1.-vignette*smoothstep(.08,.51,dot(vUv-.5,vUv-.5));
  gl_FragColor.rgb=max(c,vec3(0.));
  #include <colorspace_fragment>
  gl_FragColor.rgb+=grain*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))+clock))-.5);
}`
