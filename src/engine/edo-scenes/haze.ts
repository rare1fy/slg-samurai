import * as T from 'three'
import {rng} from '../kit'

// Tileable density and flow fields. These are generated locally, with no image files.
function makeField(){
 const n=32,total=n**3,data=new Uint8Array(4*total),random=rng(3456)
 for(let k=0;k<4;k++){
  const m=[4,7,12,5][k],g=Float32Array.from({length:m**3},()=>random())
  const get=(x:number,y:number,z:number)=>g[x%m+m*(y%m+m*(z%m))]
  const w=(t:number)=>t*t*(3-2*t)
  const mix=(a:number,b:number,t:number)=>a+(b-a)*t
  for(let i=0;i<total;i++){
   const x=(i%n)*m/n,y=(Math.floor(i/n)%n)*m/n,z=Math.floor(i/(n*n))*m/n
   const a=x|0,b=y|0,c=z|0,u=w(x-a),v=w(y-b)
   const line=(b:number,c:number)=>mix(get(a,b,c),get(a+1,b,c),u)
   const plane=(c:number)=>mix(line(b,c),line(b+1,c),v)
   data[4*i+k]=Math.round(255*mix(plane(c),plane(c+1),w(z-c)))
  }
 }
 const field=new T.Data3DTexture(data,n,n,n)
 field.minFilter=field.magFilter=T.LinearFilter
 field.wrapS=field.wrapT=field.wrapR=T.RepeatWrapping
 field.needsUpdate=true
 return field
}
export const air={edoDensity:{value:makeField()},edoSite:{value:0}}
export const site:Record<string,number>={city:1,frontier:2,chase:3,escort:3,arrival:4,raid:5,battle:6,interior:0}
// Integrate only the last, ground-hugging part of the camera ray.
// The ray terminates at the visible fragment, so a branch or wall blocks fog behind it.
export const airShader=`
 uniform highp sampler3D edoDensity;
 uniform float edoSite;
 float lowFog(vec3 hit){
  if(edoSite<.5||hit.y>8.0) return 0.;
  vec2 p=hit.xz;
  float wet=0.,thickness=2.15;
  if(edoSite<1.5){
   float outside=smoothstep(65.,87.,max(abs(p.x+4.),abs(p.y-2.)));
   float inner=1.-smoothstep(1.,6.2,abs(p.y-34.81));
   float moat=1.-smoothstep(5.,14.,abs(p.y-96.));
   wet=.207*outside+.165*moat+.104*inner;
   thickness+=outside*5.6;
  }else if(edoSite<2.5){
   wet=.118*(1.-smoothstep(1.3,5.3,abs(p.y-103.493)));
  }else if(edoSite<3.5){
   wet=.273*max(smoothstep(16.,26.,abs(p.x))*smoothstep(6.5,15.,abs(p.x-34.5)),smoothstep(14.,29.,-p.y)*(1.-smoothstep(10.,21.,abs(p.x))));
   wet*=smoothstep(4.,11.,abs(p.y+10.));
   wet=max(wet,.24*smoothstep(53.,63.,-p.y));
   thickness=6.1;
  }else if(edoSite<5.5){
   float farBank=smoothstep(12.,31.,abs(p.x));
   float north=smoothstep(5.,19.,-p.y-(edoSite>4.5?39.:3.));
   wet=.33*max(farBank,north);
   thickness=7.7;
  }else{
   wet=.127*(1.-smoothstep(-1.4,.20,hit.y));
   thickness=1.41;
  }
  if(wet<.001||hit.y>=thickness) return 0.;
  vec3 axis=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
  vec3 ray=isOrthographic?axis:normalize(cameraPosition-hit);
  float travel=min(36.,(thickness-hit.y)/max(.15,ray.y));
  float sum=0.;
  vec3 wind=vec3(.155,.012,-.052)*windTime;
  for(int i=0;i<6;i++){
   vec3 at=hit+ray*(travel*((float(i)+.5)/6.));
   float y=clamp(at.y/thickness,0.,1.);
   vec3 u=vec3(at.x*.62+at.z*.55,at.y*2.39,at.z-at.x)+wind;
   vec4 flow=texture(edoDensity,u*vec3(.011,.028,.032));
   vec4 t=texture(edoDensity,u*vec3(.018,.039,.047)+.136*(flow.agb-.5));
   float mist=smoothstep(.125,.88,.52*t.x+.23*t.y+.07*t.z+.18*flow.a);
   sum+=(.13+1.37*mist)*(1.-smoothstep(.04,.96,y));
  }
  float amount=wet*sum*travel/(5.5*thickness);
  return 1.-exp(-amount);
 }`
// The built-in colour space conversion has run by this point.
export const veilShader=`
 #ifdef USE_FOG
 if(edoSite>0.5){
  float alpha=lowFog(vEdoPos);
  vec3 mistColor=mix(fogColor,vec3(.84,.879,.865),.37);
  gl_FragColor.rgb=mix(gl_FragColor.rgb,mistColor,alpha);
 }
 #endif
 #include <fog_fragment>`

// A wind-sheared ribbon of smoke over each actual ruin. Density is continuous
// along the flow. Dissolve the free edge instead of stacking soft disks.
export function residue(root:T.Group,[x,y,z,scale]:[number,number,number,number],index:number){
 const geo=new T.PlaneGeometry(1,1,5,24)
 const time={value:0}
 const mat=new T.ShaderMaterial({
  side:T.DoubleSide,depthWrite:false,transparent:true,
  uniforms:{edoDensity:air.edoDensity,t:time,seed:{value:index*2.318}},
  vertexShader:`
   varying vec2 v;
   void main(){
    v=uv;
    float f=uv.y;
    float w=(uv.x-.5)*(1.48+16.83*f);
    vec3 loc=vec3(-f*(3.1+13.*f)+w*.86, f*(25.9-7.1*f),-f*(3.7+7.8*f)+w*.85);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(loc,1.);
   }`,
  fragmentShader:`
   varying vec2 v;
   uniform float t,seed;
   uniform highp sampler3D edoDensity;
   void main(){
    float f=v.y;
    vec3 uvw=vec3(v.x*.38,f*1.37-t*.125,seed+t*.024);
    vec4 n=texture(edoDensity,uvw);
    vec4 w=texture(edoDensity,uvw*1.86+n.abr*.094);
    float u=v.x-.5+.39*(n.r-.5)+.18*(w.a-.5);
    float outflow=(1.-smoothstep(.016,.367,abs(u)))*(1.-smoothstep(.26,.99,f));
    float a=smoothstep(0.,.096,f)*outflow*smoothstep(.152,.86,.56*n.g+.31*w.r+.13*w.b);
    vec3 gray=mix(vec3(.081,.077,.069),vec3(.402,.422,.447),smoothstep(.11,.63,f+.41*(n.r-.5)));
    gl_FragColor=vec4(gray,min(.59,.73*a));
    #include <colorspace_fragment>
   }`
 })
 const plume=new T.Mesh(geo,mat)
 plume.name='焦梁余烟';plume.position.set(x,y,z);plume.scale.setScalar(scale);plume.frustumCulled=false
 root.add(plume)
 return (t:number)=>time.value=t
}
// Living coals breathe through gaps in the broken roof. The flame tongues
// are short at this distance, with two depth-tested planes per firebox.
export function firebox(root:T.Group,x:number,z:number,scale:number,seed:number){
 const flicker={value:0}
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{edoDensity:air.edoDensity,flicker,seed:{value:seed}},
  vertexShader:`
   varying vec2 v;
   void main(){
    v=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 v;
   uniform highp sampler3D edoDensity;
   uniform float seed,flicker;
   void main(){
    vec4 n=texture(edoDensity,vec3(v.x*1.22,v.y*.74-flicker*.81,seed+.2*flicker));
    float lip=.51+.39*(n.g-.5)-.16*v.y;
    float bed=1.-smoothstep(.02,.56,abs(v.x-lip));
    float br=bed*(1.-smoothstep(.06,.95,v.y));
    float height=.29+.43*n.r+.19*(n.b-.5)+.171*sin(31.*v.x+flicker*7.+n.g*3.);
    float tip=(1.-smoothstep(height-.097,height,v.y))*br;
    float line=smoothstep(.087,.29,tip);
    float a=smoothstep(.0,.18,v.y)*(.26*br+.77*line);
    if(a<.009)discard;
    gl_FragColor=vec4(mix(vec3(1.,.064,.01),vec3(1.,.61,.081),pow(tip,2.)),a);
    #include <colorspace_fragment>
   }`
 })
 const g=new T.PlaneGeometry(3.81*scale,4.11*scale)
 for(let j=0;j<2;j++){
  const m=new T.Mesh(g,mat);m.position.set(x,.32+2.055*scale,z)
  m.rotation.y=-.49+j*1.57;m.name='断梁下的余火';root.add(m)
 }
 return (t:number)=>flicker.value=t
}
