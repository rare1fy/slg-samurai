import * as T from 'three'
import {looseAt,hitAt,crashAt,splashAt} from './opening-clock'
import {bake,box,cyl,group,put,torus} from '../kit'
import {Person} from '../people'
import {beam,wood,gold,red,pi,ease,clamp} from './joinery'
import {path,type Key} from './procession'

// All times are on the natural 1.0x chase clock (natural pre-mount dialogue + realistic gallop).
export {looseAt,hitAt,crashAt,splashAt}
type Bones=Person['nodes']
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const forward=v(0,0,1),up=v(0,1,0)

function checkpoint(root:T.Group){
 const pivot=group(root,30.72,.46,-46.16)
 const frame=group(pivot),arm=group(pivot),angle=.72
 const hemp=0xcd9b5a,vermilion=0xe5351b
 arm.name='挡木'
 for(const z of [-.25,.25]){
  box(frame,beam,0,1.51,z,.27,3.93,.22)
  box(frame,0x4e5153,0,.03,z,.35,.79,.32)
  for(const y of [2.948,3.022,3.364])cyl(frame,hemp,0,y,z,.189,.065,.189,8)
 }
 box(frame,wood,1.1,3.19,0,3.18,.24,.42)
 box(frame,beam,.42,2.77,0,1.41,.17,.26).rotation.z=pi/4
 cyl(frame,wood,0,0,0,.122,.943).rotation.x=pi/2
 bake(frame)
 const timber=group(arm)
 cyl(timber,wood,1.78,0,0,.161,3.93,.184,10).rotation.z=-pi/2
 for(const [x,r] of [[-.1925,.184],[3.7525,.161]]){
  cyl(timber,0xd7a569,x,0,0,r,.015,r,10).rotation.z=pi/2
 }
 for(const x of [.075,.159,3.439,3.523])cyl(timber,hemp,x,0,0,.197,.075,.197,10).rotation.z=pi/2
 box(timber,beam,3.49,-.236,0,.41,.249,.387,.025)
 bake(timber)
 const catchPin=group(arm,2.79,.257,.219)
 catchPin.name='绳结'
 // The arrow anchors at the knot, above the three turns around the log.
 for(const x of [-.116,0,.116])cyl(catchPin,x?vermilion:0xb42412,x,-.257,-.219,.211,.111,.211,10).rotation.z=pi/2
 cyl(catchPin,vermilion,0,0,-.136,.152,.276,.152,8).rotation.x=pi/2
 torus(catchPin,0xff5327,0,0,-.019,.149,.059)
 for(const side of [-1,1])box(catchPin,vermilion,side*.164,-.143,-.019,.082,.301,.068,.015).rotation.z=side*.58
 bake(catchPin)
 arm.rotation.z=angle
 const target=catchPin.localToWorld(v())
 const cord=group(pivot,target.x-pivot.position.x,3.09,0)
 const len=3.09+pivot.position.y-target.y
 for(const x of [-.041,.041])cyl(cord,0xe3bc73,x,-len/2,0,.041,len,.041,6)
 bake(cord)
 const chips=Array.from({length:14},(_,i)=>box(root,i%3===0?red:0xffde7a,0,0,0,.066,.078,.21,0))
 const flash=group(root)
 flash.position.copy(target)
 const glow=new T.MeshBasicMaterial({color:0xffed9e}),ray=new T.ConeGeometry(.078,.69,4)
 for(let i=0;i<9;i++){
  const a=2*pi*i/9
  put(flash,new T.Mesh(ray,glow),-.456*Math.sin(a),.456*Math.cos(a),.21).rotation.z=a
 }
 const dirt=Array.from({length:16},(_,i)=>box(root,i%2?0x9d704d:0xd4ae72,0,0,0,.16,.11,.18,0))
 function drop(t:number){
  const fall=clamp((t-hitAt)/(crashAt-hitAt)),age=Math.max(0,t-crashAt)
  arm.rotation.z=angle*(1-fall*fall)+.105*Math.abs(Math.sin(age*21))*Math.exp(-age*9)
  cord.rotation.z=.76*Math.sin(13*(t-hitAt))*fall*Math.exp(-age*4)
  const burst=clamp((t-hitAt)/.405),dust=clamp(age/.415)
  flash.visible=burst>0&&burst<.66
  flash.scale.setScalar(Math.sin(pi*clamp(burst/.66))**.45)
  chips.forEach((o,i)=>{
   o.visible=burst>0&&burst<1
   const a=i*2.4,r=(.54+i%4*.18)*burst
   o.position.set(target.x+r*Math.cos(a),target.y+r*Math.sin(a)-1.18*burst*burst,target.z+burst*.52)
   o.rotation.set(0,pi/2,a,'ZXY');o.scale.setScalar(1-burst)
  })
  dirt.forEach((o,i)=>{
   o.visible=dust>0&&dust<1
   o.position.set(33+i%7*.217+dust*Math.sin(i*5),.125+dust*(1-dust)*(1+i%4*.57),pivot.position.z+dust*Math.cos(i*2))
   o.rotation.set(i,dust*5,dust*8);o.scale.setScalar(1-dust)
  })
 }
 return {target,catchPin,drop}
}

function archery(horse:T.Group,root:T.Group){
 const bow=group(horse),stave=group(bow)
 bow.name='长弓'
 for(let j=-6;j<=6;j++){
  const u=j/6
  box(stave,j%4===0?gold:Math.abs(j)===5?red:beam,0,.83*u,-.205*u*u,.079,.179,.082,.012).rotation.x=-Math.atan(.494*u)
 }
 bake(stave)
 const strings=[-1,1].map(()=>box(bow,0xffedba,0,0,0,.024,1,.024,0))
 const arrow=group(root)
 arrow.name='截路箭'
 cyl(arrow,0xffc055,0,0,-.61,.029,1,.029,6).rotation.x=pi/2
 cyl(arrow,0xfafff2,0,0,-.096,0,.192,.096,5).rotation.x=pi/2
 for(const a of [0,pi/2])box(arrow,0xe24229,0,0,-.964,.036,.156,.241,.01).rotation.z=a
 bake(arrow)
 const streak=put(root,new T.Mesh(new T.CylinderGeometry(.057,.006,1,6),
  new T.MeshBasicMaterial({color:0xffefac})))
 return {bow,strings,arrow,streak}
}

// Swing the outside boot across the saddle while blending arms smoothly between walk and reins.
function stirrup(n:Bones,side:'R'|'L',seat:number){
 const swing=Math.sin(pi*seat)
 n.Hips.position.y+=((.76)-n.Hips.position.y)*seat
 n.Torso.rotation.x+=.32*swing
 for(const leg of ['L','R']){
  const out=.53*seat+(leg===side?1.51:.21)*swing
  const l=n['Leg_'+leg],s=n['Shin_'+leg],a=n['Arm_'+leg],f=n['Forearm_'+leg]
  l.rotation.set(l.rotation.x+(-0.84-l.rotation.x)*seat,l.rotation.y*(1-seat),leg==='L'?out:-out,'ZXY')
  s.rotation.set(s.rotation.x+(1.09-s.rotation.x)*seat,0,0)
  a.rotation.x+=(-0.64-.18*swing-a.rotation.x)*seat
  f.rotation.x+=(-0.55-f.rotation.x)*seat
 }
}

export function roadShot(root:T.Group,hero:T.Group,thief:T.Group,horse:T.Group,horseKeys:Key[]){
 const {target,catchPin,drop}=checkpoint(root)
 const {bow,strings,arrow,streak}=archery(horse,root)
 // Compute the release pose once in scene space. The horse continues to
 // gallop underneath the flight and must never drag the arrow forwards.
 const [x,z]=path(horseKeys,looseAt,false),[x1,z1]=path(horseKeys,looseAt+.04,false)
 const high=v(.286,1.42,.647),low=v(.492,1.155,-.06)
 const start=high.clone().applyAxisAngle(up,Math.atan2(x1-x,z1-z)).add(v(x,.575,z))
 const direction=target.clone().sub(start).normalize()
 start.addScaledVector(direction,.592)
 const hand=v(),aim=new T.Quaternion()
 const raise=(t:number)=>ease(15.65,16.50,t)-ease(17.25,18.00,t)
 hero.userData.drawBow=(n:Bones,t:number)=>{
  if(t>=9.90&&t<10.35)return stirrup(n,'R',ease(9.90,10.35,t))
  if(t>=18.45&&t<19.00)return stirrup(n,'L',1-ease(18.45,19.00,t))
  const lift=raise(t)
  if(!lift)return
  const blend=ease(0,.35,lift)
  const release=ease(looseAt,looseAt+.10,t)*(1-ease(looseAt+.34,looseAt+.85,t))
  n.Torso.rotation.set(.093-.149*lift,-.81*lift+.145*release,.071*lift,'YXZ')
  n.Head.rotation.set(-.069,.833*lift,-.046*lift,'YXZ')
  const qL=n.Arm_L.quaternion.clone(),qfL=n.Forearm_L.quaternion.clone()
  const qR=n.Arm_R.quaternion.clone(),qfR=n.Forearm_R.quaternion.clone()
  Person.poseArm(n,'L',v(),bow)
  const ready=ease(15.75,16.42,t)-ease(17.38,17.95,t)
  hand.set(-.042-.288*release,.07*release,-.205-.313*ease(16.18,16.80,t)-.105*release)
  hero.worldToLocal(bow.localToWorld(hand))
  Person.poseArm(n,'R',hand.lerp(v(-.188,.944,.384),1-ready),hero)
  if(blend<1){
   const inv=1-blend
   n.Arm_L.quaternion.slerp(qL,inv)
   n.Forearm_L.quaternion.slerp(qfL,inv)
   n.Arm_R.quaternion.slerp(qR,inv)
   n.Forearm_R.quaternion.slerp(qfR,inv)
  }
 }
 thief.userData.flinch=(n:Bones,t:number)=>{
  const look=ease(hitAt,hitAt+.22,t)-ease(hitAt+.44,hitAt+.75,t)
  const recoil=ease(hitAt+.22,hitAt+.44,t)-ease(hitAt+.55,hitAt+.85,t)
  n.Head.rotation.y+=1.17*look
  n.Torso.rotation.y+=.39*look
  n.Torso.rotation.x-=.74*recoil
  n.Torso.rotation.z+=.47*recoil
  n.Arm_L.rotation.z+=1.13*recoil
  n.Arm_R.rotation.z-=1.45*recoil
  n.Arm_R.rotation.x-=.65*recoil
  const fall=thief.userData.fall
  n.Torso.rotation.x+=.45*fall
  n.Head.rotation.x-=.18*fall
  n.Arm_L.rotation.x-=.79*fall
  n.Arm_L.rotation.z+=.52*fall
  n.Arm_R.rotation.z-=.84*fall
  if(fall)for(const leg of ['L','R']){
   const bend=leg==='L'?1.06:.68
   n['Leg_'+leg].rotation.x+=(-bend-n['Leg_'+leg].rotation.x)*fall
   n['Shin_'+leg].rotation.x+=(2.54-n['Shin_'+leg].rotation.x)*fall
   n['Foot_'+leg].rotation.x=-.92*fall
  }
 }
 return (t:number)=>{
  drop(t)
  const lift=raise(t)
  const draw=ease(16.18,16.80,t)-ease(looseAt,looseAt+.08,t)
  bow.position.lerpVectors(low,high,lift)
  bow.position.y+=lift*(hero.position.y-horse.position.y)
  const bearing=horse.worldToLocal(target.clone()).sub(bow.position).normalize()
  aim.setFromUnitVectors(forward,bearing)
  bow.rotation.set(-1.38*(1-lift),0,1.02*lift)
  bow.quaternion.premultiply(aim.slerp(new T.Quaternion(),1-lift))
  strings.forEach((o,i)=>{
   const side=i?1:-1
   o.position.set(0,side*.415,-.205-.1565*draw)
   o.scale.y=Math.hypot(.83,.313*draw)
   o.rotation.x=side*Math.atan2(.313*draw,.83)
  })
  arrow.visible=t>=15.85
  streak.visible=t>looseAt&&t<hitAt
  if(!arrow.visible)return
  if(t<looseAt){
   arrow.position.copy(bow.localToWorld(v(0,0,.905-.313*draw)))
   arrow.quaternion.copy(horse.quaternion).multiply(bow.quaternion)
  }else if(t<hitAt){
   const u=(t-looseAt)/(hitAt-looseAt)
   arrow.position.lerpVectors(start,target,u)
   arrow.position.y+=.94*u*(1-u)
   const tangent=target.clone().sub(start)
   tangent.y+=.94*(1-2*u)
   tangent.normalize()
   arrow.quaternion.setFromUnitVectors(forward,tangent)
   streak.scale.y=Math.min(3.24,start.distanceTo(arrow.position))
   streak.position.copy(arrow.position).addScaledVector(tangent,-.29-streak.scale.y/2)
   streak.quaternion.setFromUnitVectors(up,tangent)
  }else{
   catchPin.getWorldPosition(arrow.position)
   arrow.quaternion.setFromUnitVectors(forward,direction)
   arrow.rotation.x+=.099*Math.sin(51*(t-hitAt))*Math.exp(-10*(t-hitAt))
  }
 }
}
