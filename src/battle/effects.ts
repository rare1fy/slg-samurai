import * as T from 'three'
import {attackType,step,type Arrow,type Event,type Impact,type Unit} from './combat'
import type {Person} from '../engine/people'

const {sin,cos,PI:pi}=Math
const clamp=(t:number)=>Math.max(0,Math.min(1,t))
const ease=(t:number,a:number,b:number)=>T.MathUtils.smoothstep(t,a,b)
const color=(hex:number)=>new T.Color(hex)
const ink=color(0x291f30),smoke=color(0x64433e),dust=color(0xd58c59),sand=color(0xffe8b6)
const scarlet=color(0xb12e1a),flame=color(0xff5d1a),gold=color(0xffbd3f),light=color(0xffffe6)
const indigo=color(0x1d4d82),water=color(0x65e4ff),pine=color(0x087059),leaf=color(0xa5ffac)
const pink=color(0xf79b98),blossom=color(0xffe8db)
const dynamic=(data:Float32Array|Uint16Array,size:number)=>new T.BufferAttribute(data,size).setUsage(T.DynamicDrawUsage)

// A single vertex-colour pass for all strokes. Each strip has a crisp ridge,
// a saturated shoulder and a washed-out edge. Submit only the live prefix.
class Strokes {
 private limit=16384
 private xyz=dynamic(new Float32Array(this.limit*3),3)
 private rgba=dynamic(new Float32Array(this.limit*4),4)
 private idx=dynamic(new Uint16Array(this.limit*6),1)
 private count=0
 private indices=0
 private geo=new T.BufferGeometry()
 private mat=new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,side:T.DoubleSide,alphaTest:.015})
 constructor(parent:T.Object3D){
  this.geo.setAttribute('position',this.xyz)
  this.geo.setAttribute('color',this.rgba)
  this.geo.setIndex(this.idx)
  this.geo.setDrawRange(0,0)
  this.mat.forceSinglePass=true
  const mesh=new T.Mesh(this.geo,this.mat)
  mesh.name='Battle strokes'
  mesh.frustumCulled=false
  mesh.renderOrder=2
  parent.add(mesh)
 }
 clear(){this.count=0;this.indices=0}
 dispose(){this.geo.dispose();this.mat.dispose()}
 flush(){
  for(const buffer of [this.xyz,this.rgba,this.idx]){
   buffer.clearUpdateRanges()
   buffer.addUpdateRange(0,buffer===this.idx?this.indices:this.count*buffer.itemSize)
   buffer.needsUpdate=true
  }
  this.geo.setDrawRange(0,this.indices)
 }
 private vertex(x:number,y:number,z:number,c:T.Color,a:number){
  const i=this.count++
  this.xyz.setXYZ(i,x,y,z)
  this.rgba.setXYZW(i,c.r,c.g,c.b,a)
  return i
 }
 private triangle(a:number,b:number,c:number){
  const ix=this.idx.array
  ix[this.indices++]=a;ix[this.indices++]=b;ix[this.indices++]=c
 }
 section(start:boolean,x:number,y:number,z:number,dx:number,dy:number,dz:number,edge:T.Color,core:T.Color,a:number){
  if(this.count+3>this.limit)return
  const i=this.vertex(x-dx,y-dy,z-dz,edge,.05*a)
  this.vertex(x+.43*dx,y+.43*dy,z+.43*dz,core,a)
  this.vertex(x+dx,y+dy,z+dz,edge,.72*a)
  if(start)return
  this.triangle(i-3,i-2,i);this.triangle(i-2,i,i+1)
  this.triangle(i-2,i-1,i+1);this.triangle(i-1,i+1,i+2)
 }
 // Irregular, tapered brush arc. Lift turns a ground sweep into a spiral.
 curl(x:number,y:number,z:number,r:number,angle:number,span:number,width:number,lift:number,edge:T.Color,core:T.Color,a:number){
  const count=Math.ceil(Math.abs(span)*5)+3
  for(let i=0;i<=count;i++){
   const t=i/count,h=sin(t*pi),s=angle+span*t,dx=sin(s),dz=cos(s)
   const w=width*Math.sqrt(h)*(.9+.12*sin(7*s+t*5))
   const radius=r+w*.23*sin(3*s)
   this.section(i===0,x+dx*radius,y+t*lift,z+dz*radius,w*dx,w*(lift?.63:0),w*dz,edge,core,a*(.42+.58*h))
  }
 }
 // Brush-shaped flakes in the battle camera's plane. The two shoulders are
 // staggered to break the silhouette of repeated diamonds and starbursts.
 flake(x:number,y:number,z:number,angle:number,length:number,width:number,edge:T.Color,core:T.Color,a:number){
  if(a<.02||this.count+4>this.limit)return
  const c=cos(angle),s=sin(angle),l=c*length,h=s*length
  const i=this.vertex(x-l*.49,y-h*.3,z+h*.39,edge,.21*a)
  this.vertex(x-s*width,y+c*width*.616,z-c*width*.788,edge,a)
  this.vertex(x+l*.51,y+h*.314,z-h*.402,core,a)
  this.vertex(x+s*width*.64-l*.09,y-c*width*.4,z+c*width*.5,core,a)
  this.triangle(i,i+1,i+3);this.triangle(i+1,i+2,i+3)
 }
 // A scalloped cloud with a dry edge, drawn directly as a tight fan.
 cloud(x:number,y:number,z:number,size:number,seed:number,c:T.Color,rim:T.Color,a:number){
  if(a<.02||this.count+20>this.limit)return
  const center=this.vertex(x,y,z,c,a)
  for(let i=0;i<=18;i++){
   const s=seed+i*pi/9,r=size*(.96+.116*cos(s*3+seed)+.066*sin(s*5))
   this.vertex(x+r*cos(s),y+r*.49*sin(s),z-r*.63*sin(s),rim,(.137+.105*cos(s*2))*a)
   if(i)this.triangle(center,center+i,center+i+1)
  }
 }
 plume(x:number,y:number,z:number,length:number,lean:number,age:number){
  // A broad curling foot resolves to a thin, windblown tongue. The pale
  // centre breaks up first as the orange outer edge turns to cinders.
  if(length<.04||this.count+60>this.limit)return
  const a=1-ease(age,.095,.34)
  for(let layer=0;layer<3;layer++){
   const scale=1-.29*layer
   const tint=layer===0?scarlet:layer===1?flame:gold
   const rim=layer===0?flame:layer===1?gold:light
   for(let i=0;i<=9;i++){
    const t=i/9,h=sin(pi*t),r=length*t*scale
    const dx=lean*.54*r+.123*length*sin(7*t*scale+lean+age*11)
    const w=length*(.312+.086*lean)*scale*Math.sqrt(h)*(1-.74*t)
    const l=this.vertex(x+dx-w,y+r*.617,z-r*.788,tint,a*(layer?.78:.58))
    this.vertex(x+dx+w,y+r*.617,z-r*.788,rim,a*.92)
    if(i){this.triangle(l-2,l-1,l);this.triangle(l-1,l,l+1)}
   }
  }
 }
}

type StepDust={x:number,z:number,at:number,size:number}
type StrokePath={tip:T.CatmullRomCurve3,inside:T.CatmullRomCurve3,last:number}
const vec=()=>new T.Vector3()
// The shaft starts at the nock. Both the last point of the flight and the
// impact use the surface facing the shooter, including the elevated driver.
const targetHeight=(unit:Unit,driver?:Unit)=>unit===driver?2.09:unit.boss?1.55:1.16
// Simulation resolves the arrow on the first tick at or after a.end. Keep
// the tip visible right up to that tick without changing combat timestamps.
export function flightEnd(a:Arrow){
 if(attackType(a.from)!=='arrow')return a.end
 const n=Math.round(a.end/step),tick=n*step
 return tick>=a.end?tick:(n+1)*step
}
function arrowContact(point:T.Vector3,x:number,z:number,angle:number,blocked:boolean,height:number){
 const reach=blocked?.59:.264
 return point.set(x+sin(angle)*reach,blocked?Math.max(height,1.28):height,z+cos(angle)*reach)
}
export class BattleEffects {
 private paint:Strokes
 private time=0
 private impacts=new Map<Impact,number>()
 private footprints:StepDust[]=[]
 private airborne=new Map<Unit,number>()
 private paths=new Map<Unit,StrokePath>()
 private point=vec()
 private inside=vec()
 constructor(root:T.Object3D,private camera?:T.Camera){this.paint=new Strokes(root)}
 reset(){
  this.paths.clear();this.airborne.clear()
  this.footprints=[];this.impacts.clear()
 }
 dispose(){this.paint.dispose()}
 begin(time:number,events:Event[],driver?:Unit){
  if(time<this.time)this.reset()
  this.time=time
  this.paint.clear()
  // Preserve simultaneous impacts on one victim, including delayed volleys.
  for(const e of events)if(e.impact&&time-e.impact.at<.8)this.impacts.set(e.impact,targetHeight(e.unit,driver))
 }
 private flash(x:number,y:number,z:number,angle:number,size:number,c:T.Color,a:number){
  if(a<.02)return
  this.paint.flake(x,y,z,angle,1.28*size,.138*size,ink,c,.78*a)
  this.paint.flake(x,y,z,angle+.13,1.46*size,.065*size,c,light,a)
  this.paint.flake(x,y,z,angle+1.61,.72*size,.059*size,c,light,a)
 }
 private sweep(u:Unit,weapon:T.Group,age:number,strong:boolean){
  const spear=u.hero===1,tip=this.point,q=this.inside
  if(age<-.18||age>.247)return
  const edge=u.ally?indigo:scarlet,hot=strong?gold:u.ally?water:flame
  const a=ease(age,-.11,-.028)*(1-ease(age,.082,.247))
  weapon.localToWorld(tip.set(0,spear?1.428:1.147,0))
  if(age<0)this.flash(tip.x,tip.y,tip.z,.42, strong?.69:.42,hot,sin(pi*clamp((age+.18)/.18)))
  if(spear){
   // Axial thrust. Run two tapered glints down opposite sides of the blade.
   if(a<=0)return
   for(const side of [-1,1]){
    for(let i=0;i<=13;i++){
     const t=i/13,h=sin(pi*t),w=(strong?.183:.119)*h
     weapon.localToWorld(tip.set(side*h*(.14+.027*sin(t*7)),.31+1.24*t,h*side*.061))
     this.paint.section(!i,tip.x,tip.y,tip.z,side*w*cos(u.angle),w*.42,-side*w*sin(u.angle),edge,i>8?light:hot,a)
    }
   }
   return
  }
  let path=this.paths.get(u)
  if(!path){
   path={tip:new T.CatmullRomCurve3(),inside:new T.CatmullRomCurve3(),last:-1}
   this.paths.set(u,path)
  }
  const {tip:rim,inside}=path
  if(this.time-path.last>.35)rim.points.length=inside.points.length=0
  // The actual weapon sockets drive the arc, including turn and recoil.
  // Interpolate between samples to avoid a straight chord at 2x playback.
  if(age<.142&&this.time-path.last>.009){
   path.last=this.time
   const p=rim.points.length<18?vec():rim.points.shift()!
   const b=inside.points.length<18?vec():inside.points.shift()!
   rim.points.push(p.copy(tip))
   inside.points.push(weapon.localToWorld(b.set(0,.547,0)))
  }
  if(rim.points.length<2||a<=0)return
  const fade=ease(age,.083,.246)
  for(let layer=0;layer<3;layer++){
   const length=layer===0?1:layer===1?.92:.69
   for(let i=0;i<=22;i++){
    const t=i/22,v=1-length*(1-t)*(1-.84*fade),h=sin(pi*t)
    rim.getPoint(v,tip);inside.getPoint(v,q)
    q.sub(tip)
    const width=(layer===0?.42:layer===1?.145:.038)*Math.sqrt(h)*(.6+.7*t)*(1-.7*fade)
    tip.addScaledVector(q,layer===0?.37:layer===1?.076:-.109)
    q.multiplyScalar(-width)
    this.paint.section(!i,tip.x,tip.y,tip.z,q.x,q.y,q.z,layer===0?edge:hot,layer===0?hot:light,a*(layer===0?.55:.96)*(.21+.79*h))
   }
  }
 }
 actor(u:Unit,actor:Person,weapon:T.Group,muzzle:T.Group,age:number,strong:boolean,preview:boolean){
  if(!u.hp){
   const fall=this.time-u.death-.425
   if(fall>=0&&fall<.46)this.settle(u.x-.31*sin(u.angle),u.z-.31*cos(u.angle),fall,1.42)
   return
  }
  const {x,z}=actor.root.position,t=this.time,team=u.ally?indigo:scarlet
  const facing=actor.root.rotation.y
  // Open gaps at the heel; retain team colour under the feet without
  // covering the sandals with a hard opaque selection ring.
  this.paint.curl(x,.046,z,.628,facing-2.39,4.94,preview?.071:.055,0,team,team,.98)
  this.paint.curl(x,.046,z,.661,facing+2.22,1.42,.033,0,team,preview?gold:team,.87)
  if(preview)return
  if(u.front)this.sweep(u,weapon,age,strong)
  else if(strong&&age<0){
   muzzle.getWorldPosition(this.point)
   const {x,y,z}=this.point
   this.flash(x,y,z,.36,.67,attackType(u)==='spirit'?leaf:gold,ease(age,-.22,-.04))
  }
  if(u.guard>0){
   const a=ease(u.guard,0,.2)
   for(let i=0;i<2;i++){
    const angle=t*2.61+i*pi
    this.paint.curl(x,.17,z,.819,angle,2.62,.104,.735,indigo,water,.72*a)
    this.paint.curl(x,.224,z,.842,angle+.46,2.09,.022,.62,water,light,.91*a)
   }
  }
  const healed=t-(u.mended??-2)
  if(healed<.83){
   const a=1-ease(healed,.246,.83)
   for(let i=0;i<3;i++){
    const s=t*3.6+i*2*pi/3
    this.paint.curl(x,.07+healed*.48,z,.694,s,1.96,.117,healed*1.35+.35,pine,leaf,a)
    for(let j=0;j<2;j++){
     const rise=(healed+j*.46+i*.29)%1
     this.paint.flake(x+.62*sin(s+j),.25+rise*1.73,z+.59*cos(s+j),s+j,.31,.077,pine,leaf,a*sin(rise*pi))
    }
   }
   this.flash(x,.78+healed,z+.37,0,.86,leaf,a)
  }
  let feet=this.airborne.get(u)??0
  for(const side of ['L','R'] as const){
   const bit=side==='L'?1:2
   const p=actor.nodes['Foot_'+side].getWorldPosition(this.point)
   if(p.y>.203)feet|=bit
   if(p.y<.15&&(feet&bit)){
    feet&=~bit
    this.footprints.push({x:p.x,z:p.z,at:t,size:u.walking?.7:1})
   }
  }
  this.airborne.set(u,feet)
 }
 projectile(root:T.Group,a:Arrow,origin:T.Vector3,from:Unit,to:Unit,driver:Unit|undefined,
            f:number,kind:string,tip:number){
  const peak=kind==='bomb'?1.52:kind==='arrow'?.31:.68
  const height=targetHeight(a.to,driver)
  const d=this.point
  root.scale.setScalar(a.special?1.33:1.08)
  if(kind==='arrow'){
   const angle=Math.atan2(from.x-to.x,from.z-to.z)
   // Guard counts down in whole ticks. A draw just before the guard
   // expires must still aim where the next damage tick will land.
   const ticks=Math.max(0,Math.ceil((flightEnd(a)-this.time)/step-1e-7))
   arrowContact(d,to.x,to.z,angle,to.guard>ticks*step,height).sub(origin)
   // The path derivative at landing is d - (0,4*peak,0). Shorten the
   // nock's path along that tangent so that the tip, not the tail, arrives.
   this.inside.copy(d).y-=4*peak
   d.addScaledVector(this.inside.normalize(),-tip*root.scale.z)
  }else d.set(to.x-origin.x,height-origin.y,to.z-origin.z)
  root.position.copy(origin).addScaledVector(d,f)
  root.position.y+=4*peak*f*(1-f)
  root.rotation.set(-Math.atan2(d.y+4*peak*(1-2*f),Math.hypot(d.x,d.z)),Math.atan2(d.x,d.z),0,'YXZ')
  this.flight(a,origin,f,peak,d.y,d.x,d.z)
 }
 flight(a:Arrow,origin:T.Vector3,f:number,peak:number,y:number,dx=a.to.x-origin.x,dz=a.to.z-origin.z){
  const kind=attackType(a.from)
  const bomb=kind==='bomb',arrow=kind==='arrow',fire=kind==='fire'||bomb
  const edge=fire?scarlet:a.from.ally?indigo:smoke,hot=fire?flame:a.special?gold:a.from.ally?water:sand
  const length=Math.min(f,(bomb?.082:arrow?.055:.084)/(flightEnd(a)-a.start))
  const r=Math.max(.01,Math.hypot(dx,dz))
  for(let i=0;i<=10;i++){
   const t=i/10,k=f-length*(1-t),wave=sin(12*k+this.time*23)
   const x=origin.x+k*dx,z=origin.z+k*dz,h=origin.y+y*k+4*peak*k*(1-k)
   const width=(arrow?.092:.165)*(a.special?1.35:1)*Math.pow(t,.78)
   if(bomb){
    if(i%3===0)this.paint.cloud(x,h+.08*wave,z,.09+.076*(1-t),i,ink,smoke,t*.68)
    if(i%2)this.paint.flake(x+.116*wave,h+.132,z,2.4*i,.13,.031,flame,gold,t)
   }else{
    const offset=arrow?0:.087*wave
    this.paint.section(!i,x,h+offset,z,width*dz/r,width*.26,-width*dx/r,edge,i<8?hot:light,t*.94)
    if(!arrow&&i===10)this.flash(x,h,z,.88,.49,hot,1)
   }
  }
 }
 private settle(x:number,z:number,t:number,size:number){
  const speed=1-Math.exp(-7*t),a=1-ease(t,.046,.452)
  for(let i=0;i<4;i++){
   const angle=i*2.41+x+z,r=(.062+.36*speed)*size
   this.paint.cloud(x+sin(angle)*r,.097+t*.47,z+cos(angle)*r,(.112+speed*.135)*size,i,dust,sand,.52*a)
  }
 }
 private hit(e:Impact,height:number){
  const t=this.time-e.at,dx=sin(e.angle),dz=cos(e.angle)
  const {attack,blocked,heavy}=e
  const burn=attack==='bomb'||attack==='fire',arrow=attack==='arrow'
  const melee=attack==='spear'||attack==='sword'
  const r=blocked?.59:melee?.18:.264
  const {x,y,z}=arrow?arrowContact(this.point,e.x,e.z,e.angle,blocked,height):
   this.point.set(e.x+dx*r,blocked?1.28:1.145,e.z+dz*r)
  const size=(heavy?1.29:1)*(arrow?.84:1)
  const edge=blocked?indigo:burn?scarlet:smoke,hot=blocked||attack==='spirit'?water:burn?flame:gold
  const drag=1-Math.exp(-10*t),fade=1-ease(t,.045,.33)
  if(blocked&&fade>0)this.paint.curl(e.x,.549,e.z,.844,e.angle-1.1,2.17,.142,.762,indigo,water,fade)
  if(burn&&!blocked){
   const scale=size*(attack==='bomb'?1:.79)
   const radius=.133+.53*drag
   for(let i=0;i<6;i++){
    const angle=i*2.399+e.angle
    const h=x+cos(angle)*radius*scale,v=z+sin(angle)*radius*scale
    const ash=1-ease(t,.127+i*.023,.57+i*.036)
    this.paint.cloud(h,y-.18+t*(.7+i*.14),v,scale*(.271+.37*drag),angle+t,ink,smoke,.68*ash)
   }
   for(let i=0;t<.345&&i<5;i++){
    const angle=i*2.399+e.angle
    const h=x+cos(angle)*radius*scale,v=z+sin(angle)*radius*scale
    const length=(1-ease(t,.083,.363))*scale
    this.paint.plume(h,y-.091+t*1.34,v+.31,length*(.84+.36*cos(angle)),sin(angle),t)
   }
   this.paint.curl(x,.055,z,.37+drag*.84,e.angle,5.65,.132,0,dust,sand,fade)
  }
  if(t>.42)return
  // Chips fan out from contact in the plane of the hit, then bend down
  // under gravity. A block reflects them back to the attacker.
  const count=burn?11:heavy?8:arrow?4:6
  for(let i=0;i<count;i++){
   const v=sin(i*17.31+x*3+z),spread=arrow?.52:burn?2.78:1.58
   const angle=e.angle+(blocked?0:pi)+(i%2?-1:1)*spread*(.16+.81*Math.abs(v))
   const dist=(.205+drag*(.94+.34*v))*size
   const lift=(.112+drag*(.31+.54*cos(i*4.2))-t*t*3.2)*size
   const direction=Math.atan2((.44+v*.32-t*1.65)-.8*cos(angle),sin(angle))
   this.paint.flake(x+sin(angle)*dist,y+lift+.167,z+cos(angle)*dist+.13,direction,(.41+.22*v)*size*(1-.67*drag),.061*size,edge,i%2?light:hot,1-ease(t,.03,.29+.12*v))
  }
  const flash=1-ease(t,.033,.162)
  const angle=Math.atan2(-dz*.79,dx)+(attack==='sword'?.85:.18)
  // Bias the short contact flash toward the fixed camera. The sparks and
  // smoke remain depth tested and can pass behind armour and weapons.
  const scale=(burn?1.64:blocked?.87:1.13)*size*(.74+.26*drag)
  if(arrow){
   // A fixed world-space offset pulls the flash away from the arrow tip
   // during the deployment camera blend. Move it along the view ray only.
   if(this.camera)this.point.addScaledVector(this.inside.subVectors(this.camera.position,this.point).normalize(),.56)
   this.flash(this.point.x,this.point.y,this.point.z,angle,scale,hot,flash)
  }else this.flash(x,y+(melee?.18:.43),z+(melee?.135:.34),angle,scale,hot,flash)
 }
 end(clock:number){
  for(const [e,height] of this.impacts){
   if(this.time-e.at>.8)this.impacts.delete(e)
   else this.hit(e,height)
  }
  for(let i=this.footprints.length-1;i>=0;i--){
   const d=this.footprints[i],age=this.time-d.at
   if(age>.46)this.footprints.splice(i,1)
   else this.settle(d.x,d.z,age,d.size)
  }
  for(let i=0;i<18;i++){
   const t=clock+i*5.74
   const x=((i*3.37+clock*.53)%13)-6.5+.24*sin(t*2.32)
   this.paint.flake(x,4-(clock*.72+i*.79)%4,sin(t*.64)*.66+i%16-8,t*1.74,.174,.064*(.34+.65*Math.abs(sin(t*2))),pink,blossom,.85)
  }
  this.paint.flush()
 }
}
