import * as T from 'three'
import {bake,box,cyl,group,put} from '../kit'
import {Person} from '../people'
import {beam,wood,gold,red,pi,ease,clamp} from './joinery'
import {path,type Key} from './procession'

// All times are in the chase reel. The gate and arrow are sampled from
// the same clock as the rider, including after a pause or a skipped frame.
export const looseAt=10.72,hitAt=11.16,crashAt=11.55,splashAt=11.96
type Bones=Person['nodes']
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const forward=v(0,0,1),up=v(0,1,0)

function checkpoint(root:T.Group){
 const pivot=group(root,30.72,.46,-46.16)
 const frame=group(pivot),arm=group(pivot),angle=.72
 arm.name='挡木'
 for(const z of [-.25,.25]){
  box(frame,beam,0,1.51,z,.27,3.93,.22)
  box(frame,0x4e5153,0,.03,z,.35,.79,.32)
  box(frame,gold,0,2.98,z,.32,.12,.29)
 }
 box(frame,wood,1.1,3.19,0,3.18,.24,.42)
 box(frame,beam,.42,2.77,0,1.41,.17,.26).rotation.z=pi/4
 cyl(frame,gold,0,0,0,.122,.943).rotation.x=pi/2
 bake(frame)
 const timber=group(arm)
 box(timber,0xb0442b,1.78,0,0,3.96,.325,.31)
 for(const x of [.12,.61,1.47,2.34,2.79,3.69]){
  box(timber,beam,x,0,0,.143,.368,.36,.018)
  box(timber,gold,x,0,0,.064,.383,.372,.01)
 }
 box(timber,beam,3.49,-.236,0,.41,.249,.387,.025)
 bake(timber)
 const catchPin=group(arm,2.79,.257,.219)
 catchPin.name='绳结'
 cyl(catchPin,gold,0,0,-.14,.177,.26,.177,8).rotation.x=pi/2
 for(const x of [-.12,0,.12])cyl(catchPin,0xd83c24,x,0,-.166,.217,.112,.217,8).rotation.z=pi/2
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

// Swing the outside boot across the saddle while the rider's weight is up.
function stirrup(n:Bones,side:'R'|'L',seat:number){
 const swing=Math.sin(pi*seat)
 n.Hips.position.y=.76
 n.Torso.rotation.x=.32*swing
 for(const leg of ['L','R']){
  const out=.53*seat+(leg===side?1.51:.21)*swing
  n['Leg_'+leg].rotation.set(-.84*seat,0,leg==='L'?out:-out,'ZXY')
  n['Shin_'+leg].rotation.set(1.09*seat,0,0)
  n['Arm_'+leg].rotation.x=-.64-.18*swing
  n['Forearm_'+leg].rotation.x=-.55
 }
}

export function roadShot(root:T.Group,hero:T.Group,thief:T.Group,horse:T.Group,horseKeys:Key[]){
 const {target,catchPin,drop}=checkpoint(root)
 const {bow,strings,arrow,streak}=archery(horse,root)
 // Compute the release pose once in scene space. The horse continues to
 // gallop underneath the flight and must never drag the arrow forwards.
 const [x,z]=path(horseKeys,looseAt,false),[x1,z1]=path(horseKeys,looseAt+.04,false)
 const high=v(.286,1.42,.647),low=v(.492,1.155,-.06)
 const start=high.clone().applyAxisAngle(up,Math.atan2(x1-x,z1-z)).add(v(x,.563+.048*Math.sin(26*looseAt),z))
 const direction=target.clone().sub(start).normalize()
 start.addScaledVector(direction,.592)
 const hand=v(),aim=new T.Quaternion()
 const raise=(t:number)=>ease(9.47,10.3,t)-ease(10.99,11.69,t)
 hero.userData.drawBow=(n:Bones,t:number)=>{
  if(t>=4.94&&t<5.34)return stirrup(n,'R',ease(4.94,5.34,t))
  if(t>=12.04&&t<12.44)return stirrup(n,'L',1-ease(12.04,12.44,t))
  const lift=raise(t)
  if(!lift)return
  const release=ease(looseAt,10.81,t)*(1-ease(11.04,11.53,t))
  n.Torso.rotation.set(.093-.149*lift,-.81*lift+.145*release,.071*lift,'YXZ')
  n.Head.rotation.set(-.069,.833*lift,-.046*lift,'YXZ')
  Person.poseArm(n,'L',v(),bow)
  const ready=ease(9.57,10.22,t)-ease(11.12,11.64,t)
  hand.set(-.042-.288*release,.07*release,-.205-.313*ease(10.01,10.59,t)-.105*release)
  hero.worldToLocal(bow.localToWorld(hand))
  Person.poseArm(n,'R',hand.lerp(v(-.188,.944,.384),1-ready),hero)
 }
 thief.userData.flinch=(n:Bones,t:number)=>{
  const look=ease(hitAt,11.36,t)-ease(11.57,11.85,t)
  const recoil=ease(11.37,11.58,t)-ease(11.68,11.93,t)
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
  const draw=ease(10.01,10.59,t)-ease(looseAt,10.79,t)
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
  arrow.visible=t>=9.66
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
