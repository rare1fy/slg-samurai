import * as T from 'three'
import type {Vec} from './stage'
import {rng} from '../kit'
import {grove,foliage} from './grove'

export const pi=Math.PI, ink=0x26303b, beam=0x463330, wood=0x825645, bark=0x503d34,
 cedar=0x9c7859, red=0x952c21, gold=0xc89c57, paper=0xe3dbca, pine=0x374d47, blue=0x253949
const cube=new T.BoxGeometry(), round=new T.CylinderGeometry(1,1,1,10),
 taper=new T.CylinderGeometry(.68,1,1,9), leaf=new T.IcosahedronGeometry(1,0),
 orb=new T.DodecahedronGeometry(1,0), mat=new T.MeshLambertMaterial({vertexColors:false})
const up=new T.Vector3(0,1,0),v=new T.Vector3(),q=new T.Quaternion()
const shapes=new Map<number,T.BufferGeometry>()
const slateMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
const palettes=[[0x233244,0x3b5067,0x64788b],[0x29454c,0x466367,0x6d8683],[0x4f3a35,0x795348,0xa6745a],[0x2f333e,0x4b535d,0x76797f]]
export const sides=[-1,1]
export function point(a:Vec,b:Vec,u:number):Vec{return a.map((x,i)=>x+(b[i]-x)*u) as Vec}
export const clamp=(x:number)=>Math.max(0,Math.min(1,x))
export function ease(a:number,b:number,t:number){const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}

// Swept irimoya eaves. Each horizontal course has a darker underside.
// The roof corners and tile seams follow the same surface as the ridge caps.
function roofPoint(x:number,z:number,t:number):Vec{
 return [x*(.5-.246*t),t*(.45+.55*t)+.113*(1-t)**2*(x*z)**6,z*.5*(1-t)]
}
function roofShape(n:number){
 if(shapes.has(n))return shapes.get(n)!
 const g=new T.BufferGeometry(),xyz:number[]=[],rgb:number[]=[]
 for(let k=0;k<6;k++)for(const d of sides)for(const side of [false,true]){
  const col=new T.Color(palettes[n][1]).multiplyScalar(.8+.065*k)
  const p=(i:number,t:number)=>side?roofPoint(d,i/6,t):roofPoint(i/6,d,t)
  for(let i=-6;i<6;i++){
   const a=p(i,k/6),b=p(i+1,k/6),c=p(i+1,(k+1)/6),e=p(i,(k+1)/6)
   xyz.push(...a,...b,...c,...a,...c,...e)
   for(const f of [.89,.89,1.05,.89,1.05,1.05])rgb.push(col.r*f,col.g*f,col.b*f)
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();shapes.set(n,g)
 return g
}

// Per-block instancing keeps decorative details cheap, and lets the renderer
// cull distant neighbourhoods. All dimensions below are in metres.
export class Carpenter {
 rnd:()=>number
 private pose=new T.Matrix4()
 private sets=new Map<T.BufferGeometry,{matrix:T.Matrix4,color:number}[]>()
 constructor(seed=183){this.rnd=rng(seed)}
 pick<T>(a:T[]){return a[Math.floor(this.rnd()*a.length)]}
 at(x:number,y:number,z:number,yaw:number,build:()=>void,s=1){
  const old=this.pose
  this.pose=old.clone().multiply(new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z).scale(v.setScalar(s)))
  build();this.pose=old
 }
 put(g:T.BufferGeometry,color:number,x:number,y:number,z:number,w:number,h:number,d:number,rot?:T.Quaternion){
  if(!this.sets.has(g))this.sets.set(g,[])
  const m=new T.Matrix4()
  if(rot)m.makeRotationFromQuaternion(rot)
  m.scale(v.set(w,h,d)).setPosition(x,y,z).premultiply(this.pose)
  this.sets.get(g)!.push({matrix:m,color})
 }
 box(c:number,x:number,y:number,z:number,w:number,h:number,d:number,ry=0,rz=0,rx=0){
  this.put(cube,c,x,y,z,w,h,d,ry||rz||rx?q.setFromEuler(new T.Euler(rx,ry,rz,'YXZ')):undefined)
 }
 rod(c:number,x:number,y:number,z:number,r:number,h:number,thin=false){
  this.put(thin?taper:round,c,x,y,z,r,h,r)
 }
 ball(c:number,x:number,y:number,z:number,w:number,h=w,d=w,fine=false){
  this.put(fine?orb:leaf,c,x,y,z,w,h,d,q.setFromAxisAngle(up,this.rnd()*6))
 }
 bar(c:number,a:Vec,b:Vec,r:number,square=false){
  const mid=point(a,b,.5)
  v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
  const len=v.length()
  this.put(square?cube:round,c,...mid,r,len,r,q.setFromUnitVectors(up,v.normalize()))
 }
 flush(root:T.Group,name:string){
  const set=new T.Group();set.name=name;root.add(set)
  for(const [geom,parts] of this.sets){
   const mesh=new T.InstancedMesh(geom,geom.userData.grove?foliage:geom.attributes.color?slateMat:mat,parts.length)
   parts.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color))})
   mesh.castShadow=mesh.receiveShadow=true;set.add(mesh)
  }
  this.sets.clear()
  return set
 }
 roof(w:number,d:number,y:number,h:number,n=0,fine=false){
  const [dark,,cap]=palettes[n]
  const lip=Math.min(.28,w*.043)
  this.box(beam,0,y-lip,0,w-.45,lip,d-.45)
  this.box(paper,0,y-lip*.61,0,w-.23,lip*.4,d-.23)
  this.box(dark,0,y-lip*.2,0,w,lip*.68,d)
  this.put(roofShape(n),0xffffff,0,y,0,w,h,d)
  this.box(dark,0,y+h,0,w*.58,lip,.36)
  this.box(cap,0,y+h+lip*.49,0,w*.596,.074,.39)
  const p=(x:number,z:number,t:number):Vec=>{
   const [i,j,k]=roofPoint(x,z,t)
   return [i*w,y+j*h,k*d]
  }
  for(const s of sides){
   this.box(dark,w*.29*s,y+h+.13,0,.25,.46,.42,0,s*.19)
   this.rod(gold,w*.29*s,y+h+.36,0,.116,.13)
   for(const r of sides)for(let k=0;k<4;k++)this.bar(cap,p(s,r,k/4),p(s,r,(k+1)/4),lip*.54)
   for(let k=-6;k<6;k++){
    this.bar(dark,p(k/6,s,0),p((k+1)/6,s,0),lip*.54)
    this.bar(dark,p(s,k/6,0),p(s,(k+1)/6,0),lip*.54)
   }
   const count=Math.floor(w*(fine?1.65:.76))
   for(let i=1-count;i<count;i++){
    const f=i/count
    for(let k=0;k<3;k++)this.bar(cap,p(f,s,k/3),p(f,s,(k+1)/3),fine?.034:.042,true)
    if(fine)this.bar(cap,p(f,s,0),point(p(f,s,0),p(f,s,.33),.11),.062)
   }
   if(fine)for(let i=-8;i<=8;i++)for(let k=0;k<3;k++)this.bar(cap,p(s,i/9,k/3),p(s,i/9,(k+1)/3),.036,true)
  }
 }
 // A five-petalled plum crest for the magistrate. Faces local +Z.
 crest(x:number,y:number,z:number,r:number,c=paper){
  for(let i=0;i<5;i++)this.ball(c,x+r*.54*Math.sin(i*1.257),y+r*.54*Math.cos(i*1.257),z,r*.4,r*.4,.025,true)
  this.ball(gold,x,y,z+.015,r*.21,r*.21,.025,true)
 }
 lantern(x:number,y:number,z:number,r=.23,c=0xc7472b){
  this.rod(beam,x,y+r*1.6,z,.028,r)
  this.ball(c,x,y,z,r,r*1.43,r,true)
  for(const s of sides){
   this.rod(ink,x,y+s*r*1.24,z,r*.62,r*.26)
   this.rod(gold,x,y+s*r*.85,z,r*.84,r*.094)
  }
  this.rod(gold,x,y-r*1.65,z,r*.12,r*.7)
  this.crest(x,y,z+r*.95,r*.57)
 }
 banner(x:number,z:number,yaw:number,color=red,size=1){
  this.at(x,0,z,yaw,()=>{
   this.box(0x817474,0,.13,0,.48,.26,.48)
   this.rod(beam,0,2,0,.054,4.13)
   this.bar(cedar,[-.14,3.91,0],[1.02,3.91,0],.046)
   this.box(color,.52,2.57,0,.88,2.57,.05)
   for(const h of [1.49,3.67])this.box(paper,.52,h,0,.89,.045,.061)
   for(const s of sides)this.at(.52,3.02,s*.04,s<0?pi:0,()=>this.crest(0,0,0,.339))
   for(let i=0;i<3;i++)this.box(gold,.2+i*.31,3.88,0,.11,.21,.073)
   this.box(gold,.52,2.04,0,.082,.54,.063)
  },size)
 }
 // Recessed shop, stepped sill, overhanging floor, paper screens and a split noren.
 house(w:number,d:number,h:number,n:number,cloth:number,fine=false,open=true){
  const z=d/2
  this.box(0x6c615b,0,.145,0,w+.25,.29,d+.25)
  this.box(wood,0,.36,0,w+.34,.16,d+.34)
  this.box(beam,0,h*.51,0,w-.12,h-.41,d-.17)
  const bays=Math.max(3,Math.floor(w/3)*2+1)
  for(let s=0;s<4;s++){
   const L=s%2?d:w,B=s%2?w:d
   this.at(0,0,0,s*pi/2,()=>{
    const count=s%2?3:bays
    for(let i=0;i<count;i++){
     const b=L/count,u=(i+.5-count/2)*b,a=B/2,door=!s&&i===Math.floor(count/2)&&open
     this.box(door?0x39262a:paper,u,h*.56,a,b-.062,h*.78,.116)
     this.box(wood,u,h*.27,a+.074,b-.11,h*.26,.081)
     this.box(beam,u,h*.41,a+.128,b,.108,.102)
     this.box(beam,u,h*.8,a+.093,b,.13,.12)
     if(door){
      this.box(0x35242a,u,h*.45,a+.149,b-.08,h*.68,.079)
      for(const j of sides)this.box(cedar,u+j*b*.47,h*.485,a+.16,.072,h*.65,.11)
     }else{
      for(let k=-1;k<=1;k++)this.box(wood,u+b*.23*k,h*.61,a+.087,.048,h*.4,.068)
      if(fine){
       for(let k=-1;k<=1;k++)this.box(wood,u,h*(.61+.105*k),a+.094,b,.035,.066)
       for(let k=-2;k<=2;k++)this.box(cedar,u+b*.16*k,h*.265,a+.126,.023,h*.23,.02)
      }
     }
     this.box(beam,u-b/2,h/2,a,.176,h,.221)
    }
    this.box(wood,0,h*.897,B/2,L+.23,.2,.3)
   })
  }
  if(open){
   this.box(cedar,0,.27,z+.46,w+.33,.2,.82)
   this.box(beam,0,.13,z+.768,w,.18,.12)
   this.box(cedar,0,.12,z+1.07,w*.46,.24,.4)
   for(const s of sides)this.box(wood,s*(w*.5-.16),h*.49,z+.68,.157,h*.98,.157)
   const L=Math.min(w*.62,4.7),a=L/5
   this.box(beam,0,h*.85,z+.61,w+.28,.149,.22)
   for(let i=-2;i<=2;i++){
    this.box(cloth,i*a,h*.72,z+.686,a-.029,h*.26,.052)
    this.box(gold,i*a,h*.614,z+.687,a-.04,.038,.061)
    if(i%2===0)this.crest(i*a,h*.735,z+.725,Math.min(.235,a*.4))
   }
   this.lantern(w*.41,h*.685,z+.97,Math.min(w*.043,.34))
   this.lantern(-w*.41,h*.685,z+.97,Math.min(w*.043,.34))
  }
  this.roof(w+1.49,d+1.85,h,Math.min(d*.31,h*.56),n,fine)
 }
 tree(x:number,z:number,size:number,kind=0,y=0){
  // Preserve the seeded parcel stream when changing tree geometry.
  const yaw=this.rnd()*pi*2,shape=this.rnd(),height=this.rnd(),breadth=this.rnd(),color=this.rnd()
  for(let i=5;i<(kind===3?14:24);i++)this.rnd()
  const variant=kind<=1?Math.floor(shape*2):0
  const w=size*(.708+.201*breadth),h=size*(.89+.18*height)
  const tint=new T.Color(0xffffff).multiplyScalar(.749+.244*color)
  this.put(grove(kind,variant),tint.getHex(),x,y,z,w,h,w*(.897+.152*shape),q.setFromAxisAngle(up,yaw))
 }
 rice(x:number,z:number,w:number,h:number,y:number,stubble=false){
  this.put(grove(6,stubble?1:0),0xffffff,x,y,z,w,h,w,q.setFromAxisAngle(up,x*.79+z*1.1))
 }
 scrub(x:number,z:number,w:number,h:number,y=0,tint=0xffffff){
  this.put(grove(5,0),tint,x,y,z,w,h,w,q.setFromAxisAngle(up,x*2.93+z*1.73))
 }
 tub(x:number,y:number,z:number,r=.38){
  this.rod(cedar,x,y+r,z,r,2*r)
  for(const h of [.3,1.65])this.rod(beam,x,y+r*h,z,r*1.02,r*.151)
  this.rod(wood,x,y+r*2,z,r*.81,.026)
 }
 fence(a:Vec,b:Vec,count:number,h=1.13,c=wood){
  for(let i=0;i<=count;i++){
   const [x,y,z]=point(a,b,i/count)
   this.box(c,x,y+h*.5,z,.17,h,.17)
   this.box(ink,x,y+h,z,.22,.18,.22)
   this.box(gold,x,y+h+.105,z,.169,.058,.169)
  }
  for(const k of [.32,.8])this.bar(c,[a[0],a[1]+k*h,a[2]],[b[0],b[1]+k*h,b[2]],.121,true)
 }
}
