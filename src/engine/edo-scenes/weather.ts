import {wardAir,wardShader,wardBlend} from './mist'
import * as T from 'three'
import {ashField,wornSurface} from './siege'
import {rng} from '../kit'
import {air,airShader,veilShader,site,residue,firebox} from './haze'
import type {Shot} from './stage'
import {Carpenter,ink,wood,pi,sides,red} from './joinery'

type Pt=[number,number,number,number]
const smoke:Record<string,Pt[]>={
 city:[[34.8,7.74,19.18,.41],[49.9,.52,57.67,.86],[-45.8,.41,-13.31,.91],[-23,.78,-14,1.35],[34,.53,50,1.67],[-40,.53,26,1.47],[-58,.52,51,.81],[17,.55,-33,1.15],[17,1.5,3,1.21]]
}
const standards:Record<string,Pt[]>={
 city:[[-12.23,4.11,-1.4,1.74],[4.1,4.11,-1.4,1.74],[-10,0,63,1.98],[2.19,0,63,1.98],[-10,0,8.67,1.51],[1.93,0,8.67,1.51],[40.4,0,-28.65,1.36]],
 chase:[[39.9,.08,-51.37,1.47],[30.06,.08,-51.37,1.24],[5.37,0,-4.43,1.26]],
 escort:[[5.37,0,-1.2,1.15]],frontier:[[-11.8,.08,73.9,1.79],[1.6,.08,73.9,1.79]],
 arrival:[[6.45,0,-.42,1.46]],raid:[[3.57,0,-34.35,1.93],[-12,0,-33,1.66]]
}
// A single front travels towards -X. All time is explicit for reverse scrubbing.
const windTime={value:0},ash={value:ashField()}
const patched=new WeakSet<T.Material>()
// The live town changes as it is rebuilt. Do not overlay the fixed smoke,
// scorch masks or flags at the coordinates of the opening panorama.
export function liveWeather(root:T.Group,id:'interior'|'frontier'|'raid'|'battle',time:number,wards=false){
 if(!root.userData.aged){
  cloudShadow(root)
  root.userData.aged=true
 }
 wardAir.wardMap.value=wards
 air.edoSite.value=site[id]
 windTime.value=time
}
function cloudShadow(root:T.Group){
 root.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  const m=o.material
  if(!(m instanceof T.MeshLambertMaterial)||patched.has(m))return
  patched.add(m)
  const before=m.onBeforeCompile.bind(m),suffix=m.customProgramCacheKey()
  m.onBeforeCompile=(s,renderer)=>{
   before(s,renderer)
   s.uniforms.windTime=windTime;s.uniforms.edoAsh=ash
   Object.assign(s.uniforms,air,wardAir)
   s.vertexShader='varying vec3 vEdoPos;\n'+s.vertexShader.replace('#include <project_vertex>',`
    vec4 worldEdo=vec4(transformed,1.0);
    #ifdef USE_INSTANCING
      worldEdo=instanceMatrix*worldEdo;
    #endif
    vEdoPos=(modelMatrix*worldEdo).xyz;
    #include <project_vertex>`)
   s.fragmentShader='varying vec3 vEdoPos; uniform float windTime;\n'+airShader+wornSurface+wardShader+'\n'+s.fragmentShader.replace('#include <fog_fragment>',veilShader+wardBlend).replace('#include <opaque_fragment>',`
    vec2 land=vEdoPos.xz*vec2(.071,.082)+vec2(.14,-.023)*windTime;
    float lightWindow=sin(land.x+.49*land.y+.76)+.73*sin(land.y-.71*land.x+1.93)+.22*sin(3.66*land.y+land.x)+.12*sin(4.7*land.x+land.y);
    float patchLight=smoothstep(-.92,1.09,lightWindow);
    if(edoSite>.5)outgoingLight*=mix(vec3(.59,.68,.82),vec3(1.18,1.11,1.01),patchLight);
    outgoingLight*=ageSurface(vEdoPos);
    #include <opaque_fragment>`)
  }
  m.customProgramCacheKey=()=> 'edo-wind-v2:'+suffix
  m.needsUpdate=true
 })
}
// Ragged free ends, stitched bars and a hollow sun disk, deformed in 3D.
function ensign(root:T.Group,b:Carpenter,[x,y,z,s]:Pt,i:number){
 const h=5.97*s
 b.rod(ink,x,y+h/2,z,.067*s,h)
 b.rod(0xa9915c,x,y+h+.09*s,z,.091*s,.29*s)
 const g=new T.PlaneGeometry(1,1,31,33),v=g.attributes.position,uv=g.attributes.uv
 const material=new T.MeshLambertMaterial({side:T.DoubleSide,color:i===3||i===5?0x24313b:0xad2017})
 material.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec2 vFlag;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vFlag=uv;')
  sh.fragmentShader='varying vec2 vFlag;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
    float r=length((vFlag-vec2(.59,.539))*vec2(.781,1.0));
    float edge=max(.002,min(.04,fwidth(r)));
    float mark=1.-smoothstep(.021-edge,.021+edge,abs(r-.171));
    mark=max(mark,1.-smoothstep(.063-edge,.063+edge,r));
    mark=max(mark,smoothstep(.469-edge,.469+edge,abs(vFlag.y-.5)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.813,.67,.436),mark);
  `)
 }
 material.customProgramCacheKey=()=> 'army-crest'
 patched.add(material)
 const m=new T.Mesh(g,material)
 m.frustumCulled=false;m.position.set(x,y+h-.12*s,z);root.add(m)
 return (t:number)=>{
  for(let k=0;k<v.count;k++){
   const u=1-uv.getX(k),f=1-uv.getY(k),a=u*8.1+f*.87-t*5+i*1.17
   const length=u*(1.84-Math.pow(u,6)*(.181+.079*Math.cos(f*42.5)+.325*Math.pow(Math.abs(Math.sin(13.8*f+i)),21)))
   v.setXYZ(k,-s*length,s*(-2.29*f-u*(.32+.15*Math.sin(1.64*t+i))+.113*u*Math.sin(a)),s*u*(.31+.261*Math.sin(a)))
  }
  v.needsUpdate=true;g.computeVertexNormals()
 }
}
function drift(root:T.Group,id:string){
 const rng0=rng(388),c=new T.Color(),o=new T.Object3D()
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({side:T.DoubleSide}),83)
 mesh.frustumCulled=false;root.add(mesh)
 const data=Array.from({length:mesh.count},(_,i)=>{
  mesh.setColorAt(i,c.setHex((id==='city'||id==='chase')&&i%3===0?0xad3219:i%4===1?0xe1bd6d:i%4===0?0x473833:0xded4b4))
  return [rng0(),rng0(),rng0(),rng0()]
 })
 return (t:number,shot:Shot)=>{
  const [x,,z]=shot.at,w=shot.width,k=Math.min(3.1,w*.062+.42)
  data.forEach(([a,h,u,r],i)=>{
   const f=(a+t*(.18+r*.065))%1
   o.position.set(x+w*(.9-1.8*f),.14+k*(h**2*3+.167+.74*(.51+.5*Math.sin(13*f+u*16))),z+w*(u*1.8-.99+f*.29))
   o.rotation.set(t*6+a*16,.245*Math.sin(11*f+i),.24*Math.cos(17*f+i))
   o.scale.set(.135+r*.237,.017,.043+h*.041).multiplyScalar(k*Math.sin(f*pi))
   o.updateMatrix();mesh.setMatrixAt(i,o.matrix)
  })
  mesh.instanceMatrix.needsUpdate=true
 }
}
// Clumps of susuki, with a fixed root and an increasingly flexible stalk.
// Each patch is a single geometry. Motion follows the same wind as the banners.
function miscanthus(root:T.Group,id:string){
 const land:Pt[]=id==='city'?[
  [-39,0,84,18],[26,0,83,21],[-39,0,109,27],[11,0,110,8],
  [-45,0,-57,12],[31,0,-43,3.94],[-41,0,-13,7],[51,0,53,6],
  [-54,0,40,9],[12,0,41,5],[33,0,41,6],[-23,0,28,6],[-52,0,28,10],
  [-8.98,0,27,2.1],[.82,0,22,2.2],[-16,0,-24.5,3.21],[5,0,-15,3]
 ]:[[29.14,.05,-43,2.35],[29.4,.05,-39.3,1.57],[40.3,0,-50,2.05],[39.84,0,-42,2.03],
  [29.2,.05,-51.2,1.51],[29,.05,-32,2.2],[40.3,.08,-27.6,2.06],[26.5,.09,-12,2.18],
  [10.81,.07,6.61,2.18],[-3.8,.08,8.09,1.54],[4.97,.04,13.71,1.88],[10,.08,-4,1.73]]
 const random=rng(3871),color=new T.Color(),tau={value:0}
 const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 material.onBeforeCompile=sh=>{
  sh.uniforms.windTime=tau
  sh.vertexShader='uniform float windTime; attribute float flex;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float pressure=.17*sin(1.64*windTime+.44*position.x+.68*position.z)+.062*sin(position.x*3.+windTime*4.1);
   transformed.x-=flex*pressure;
   transformed.y-=.37*flex*pressure;
  `)
 }
 material.customProgramCacheKey=()=> 'susuki'
 for(const [x,y,z,w] of land){
  const pos:number[]=[],rgb:number[]=[],flex:number[]=[]
  const push=(u:number,v:number,e:number,c:number,f:number)=>{
   pos.push(u,v,e);color.setHex(c);rgb.push(color.r,color.g,color.b);flex.push(f)
  }
  for(let i=0;i<Math.min(780,w*79);i++){
   const a=pi*2*random(),r=Math.sqrt(random()),u=x+Math.cos(a)*w*r,v=z+Math.sin(a)*r*Math.min(2,w)
   const h=(.64+random()*.93)*(id==='city'?1.62:.82)*(1-r*.38)
   const m=h*(.2+random()*.44),d=(random()-.5)*.45
   for(let k=0;k<3;k++){
    const t=k===0?1:random()*.68+.12,j=k?random()-.53:0,b=(k?.057:.024)*h,c=k?0x8e7d47:0xafa16c
    push(u-b,y,v,0x665b34,0);push(u+b,y,v+.036,c,0)
    push(u-t*m+j,y+h*t,v+d*t,k?0xbdb17d:0xb7ab74,t*t*h)
   }
   if(random()<.36)continue
   const c=random()<.3?0xe4d5b3:0xeeeae1
   const a1=u-m,b1=y+h,c1=v+d,f=h*1.23
   const quad=[[a1,b1,c1,h],[a1-.174*h,b1+.116*h,c1+.076*h,f],[a1-.398*h,b1+.296*h,c1+.136*h,f*1.21],[a1-.103*h,b1+.214*h,c1+.028*h,f]]
   for(const j of [0,1,2,0,2,3]){
    const [l,g,r,k]=quad[j];push(l,g,r,j?c:0xb3a374,k)
   }
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geom.setAttribute('flex',new T.Float32BufferAttribute(flex,1));geom.computeVertexNormals()
  const grass=new T.Mesh(geom,material);grass.name='秋芒';root.add(grass)
 }
 return (t:number)=>tau.value=t
}
export function weather(root:T.Group,id:string){
 wardAir.wardMap.value=false
 if(id==='interior'){cloudShadow(root);return ()=>{air.edoSite.value=0;windTime.value=0}}
 const b=new Carpenter(105),updates=[...(standards[id]||[]).map((p,i)=>ensign(root,b,p,i)),...(smoke[id]||[]).map((p,i)=>residue(root,p,i))]
 if(id==='city'){
  for(const [x,z,s] of [[-39.8,27.2,.9],[-23.1,-12.2,1.03],[32.7,50.3,1.46],[17,-31.7,1.19],[13.8,3,.91],[-58,52.6,.74],[48.4,57.8,.94]])updates.push(firebox(root,x,z,s,x*.14))
 }
 if(standards[id])b.flush(root,'阵中旗')
 const leaves=['city','chase','escort','frontier'].includes(id)?drift(root,id):undefined
 cloudShadow(root)
 const grass=['city','chase','escort'].includes(id)?miscanthus(root,id):undefined
 return (t:number,shot:Shot)=>{
  air.edoSite.value=site[id]||0
  windTime.value=t
  grass?.(t)
  for(const step of updates)step(t)
  leaves?.(t,shot)
 }
}
