import {Vector4} from 'three'

// Both the prologue and the live camp use the same layered air volume.
export const driftColumn=`
 #ifndef EDO_DRIFT_DEFINED
 #define EDO_DRIFT_DEFINED
 float driftColumn(vec3 p,float depth,float frontierTime){
   // Read the two air layers along the sight line. Long, low wisps flow
   // toward -X with the standards, stretched across the default map view.
   vec3 sight=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
   vec2 drift=sight.xz/max(.39,sight.y);
   vec2 wind=vec2(1.,.15)*frontierTime;
   mat2 across=mat2(.7071,-.7071,.7071,.7071);
   vec2 low=across*(p.xz+.43*drift+.52*wind);
   vec2 high=across*(p.xz+1.32*drift+.89*wind);
   float curl=.72*sin(.119*low.x+.182*low.y)+.41*sin(.237*low.x-.356*low.y);
   float strand=sin(.89*low.y+.082*low.x+curl);
   float fold=sin(1.59*low.y-.171*low.x+.8*curl);
   float wisp=sin(.497*high.y-.102*high.x+.62*sin(.174*high.x)+.27*curl);
   float h=max(0.,p.y);
   float lower=.62*exp(-.44*h)*(1.+.172*strand+.073*fold);
   float upper=.38*exp(-.247*h)*(1.+.237*wisp);
   float column=(lower+upper)*(1.-smoothstep(2.59,6.7,h));
   return 1.-exp(-depth*column);
 }
 #endif
`

// Live wards use the interactive map coordinate system. Sample the unopened
// footprint at the actual surface so mist follows walls and sloping banks.
export const bounds=[
 [-11,4,26,37],[-11,4,37,51],[-25,-11,37,51],[-25,-11,26,37],
 [-40,-25,26,34],[-40,-25,34,43],[-40,-25,43,51],
 [-40,-25,51,61],[-40,-25,61,73],[-25,-11,61,73],[-11,4,61,73]
]

const areas=bounds.map(([a,b,c,d])=>new Vector4((a+b)/2,(c+d)/2,(b-a)/2,(d-c)/2))
export const wardAir={
 wardMap:{value:false},wardArea:{value:areas},wardDensity:{value:new Float32Array(bounds.length)},wardPass:{value:0}
}
export const wardShader=driftColumn+`
 uniform bool wardMap;
 uniform float wardPass;
 uniform vec4 wardArea[${bounds.length}];
 uniform float wardDensity[${bounds.length}];
 float wardMist(vec3 p){
  // Keep the coarse cull outside the entire warped falloff of the eleven
  // footprints. In height, driftColumn reaches zero at 6.7 / 1.18.
  if(!wardMap||p.z<21.||p.z>78.||p.x < -45.||p.x>9.||p.y>=5.68)return 0.;
  // Trace the nearest *open* coast, so two veiled areas never draw a seam.
  // The time-dependent warp is shared across every section of the bank.
  float inside=-5.,clearance=8.;
  for(int i=0;i<${bounds.length};i++){
   vec2 delta=abs(p.xz-wardArea[i].xy)-wardArea[i].zw;
   float edge=length(max(delta,vec2(0.)))+min(max(delta.x,delta.y),0.);
   float open=1.-wardDensity[i];
   if(open>0.)clearance=min(clearance,edge+(1.-open)*9.);
   inside=max(inside,-edge-10.*open);
  }
  // A raised checkpoint reveals the road crew without opening the rest of
  // the neighbouring district or exposing its enemies.
  if(wardPass>0.)clearance=min(clearance,length((p.xz-vec2(-13.48,43.2))*vec2(.89,1.09))-5.48*wardPass);
  // Max warp is 2.205. The rim disappears below -1.24, with a further
  // 1.48 offset on the outer bank. Never discard a still-visible wisp.
  if(inside<= -5.||clearance<= -3.5)return 0.;
  vec3 st=vec3((p.x+p.z)*.036,p.y*.34+.014*windTime,(p.z-p.x)*.082)+vec3(.021,0.,-.026)*windTime;
  vec4 body=texture(edoDensity,st);
  vec4 strand=texture(edoDensity,st*vec3(1.4,.61,2.14)+.11*body.gbr);
  float warp=(body.r-.5)*2.79+(strand.g-.5)*1.16+.23*sin(p.z*2.2-p.x*.85);
  float boundary=min(clearance,inside+1.48);
  float rim=smoothstep(-1.24,1.89,boundary+warp);
  float haze=.81+.82*body.a+.64*strand.r+.39*strand.g;
  return driftColumn(p*1.18,haze*rim,windTime);
 }
 `
export const wardBlend=`
 if(wardMap){
  vec3 tint=linearToOutputTexel(vec4(.296,.366,.377,1.)).rgb;
  gl_FragColor.rgb=mix(gl_FragColor.rgb,tint,wardMist(vEdoPos));
 }
 `
