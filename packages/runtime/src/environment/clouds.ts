import * as T from 'three'
// Adjacent slices are packed into RG so a single filtered fetch interpolates a 3D cell.
export function cloudField() {
  const data = new Uint8Array(256 * 256 * 2)
  let seed = 713
  for (let i = 0; i < data.length; i += 2) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    data[i] = seed >>> 24
  }
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++)
      data[2 * (256 * y + x) + 1] = data[2 * (256 * ((y + 17) & 255) + ((x + 37) & 255))]!
  const tex = new T.DataTexture(data, 256, 256, T.RGFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}
export const cumulus = `
 uniform sampler2D field;
 float volumeNoise(vec3 p){
  vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  vec2 s=texture2D(field,(i.xy+f.xy+i.z*vec2(37.,17.)+.5)/256.).rg;
  return mix(s.r,s.g,f.z);
 }
 float massAt(vec3 p){
   float n=volumeNoise(p)*.54+volumeNoise(p*2.11)*.27+volumeNoise(p*4.42)*.13+volumeNoise(p*9.3)*.06;
   return max(0.,n+.34*cover-.59-.21*pow(abs(p.y-3.55)*1.62,2.));
 }
 vec3 banks(vec3 ray,vec3 background,float disk){
   float y=max(.055,ray.y+.046);
   float through=1.;
   vec3 scattered=vec3(0.);
   float jitter=.24+.46*hash(gl_FragCoord.xy);
   vec3 shift=vec3(flow.x+time*.012+cameraPosition.x*.0006,0.,flow.y+cameraPosition.z*.0006);
   float silver=exp(-3.6*disk);
   for(int i=0;i<14;i++){
     float h=2.94+(float(i)+jitter)*.087;
     vec3 p=vec3(ray.x*h/y*.62,h,ray.z*h/y*.62)+shift;
     float m=massAt(p);
     if(m>.001){
       float light=exp(-6.*massAt(p+sun*.23)-3.*m);
       float opacity=1.-exp(-m*1.45/max(.35,y));
       vec3 c=haze*(.18+.23*(h-2.94)-.12*squall)+light*(haze*.56+glow*(.14+silver*1.4));
       scattered+=through*opacity*c;
       through*=1.-opacity;
       if(through<.015)break;
     }
   }
   return mix(background,scattered+background*through,smoothstep(-.005,.1,ray.y));
 }
`
