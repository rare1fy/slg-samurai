import * as T from 'three'
import {bake,box,cyl,group,pi,torus} from '../engine/kit'
import {Person} from '../engine/people'
import {beam,ink,wood} from '../engine/edo-scenes/joinery'
import type {Unit} from './combat'

export const hunter=153
const ease=T.MathUtils.smoothstep
const x=-5.18,z=0,yaw=.89
const restX=x+.51*Math.sin(yaw),restZ=z+.51*Math.cos(yaw)
const knotAt=2.37

// Replace the west fence upright, keeping the hostage out of the movement
// lanes. All knots, hand poses and dropped rope are sampled from victory age.
export function hunterPost(root:T.Group){
 const owner=new Person(root,'153',1.13,.63)
 owner.root.name='山砦 · 山冈甚六'
 const anchor=group(root,x,0,z,yaw),stake=group(anchor)
 anchor.name='山砦缚桩'
 cyl(stake,beam,0,1.12,0,.214,2.24,.25,9)
 cyl(stake,0xce9650,0,2.25,0,.202,.058,.22,9)
 cyl(stake,0x885132,0,2.281,0,.113,.012,.113,9)
 for(const h of [.15,1.86]){
  cyl(stake,ink,0,h,0,h<1?.269:.24,.147,undefined,9)
  for(const d of [-.48,.48])box(stake,0xd69454,.156*Math.sin(d),h,.225,.048,.052,.048)
 }
 for(const h of [1.64,1.72])torus(stake,0xe3b25b,0,h,0,.226,.043).rotation.x=pi/2
 // Cracked branding iron, abandoned in the dirt beside the post.
 const brand=group(stake,-.73,.11,.64,-.6)
 cyl(brand,ink,0,0,0,.036,1.33).rotation.x=pi/2
 cyl(brand,wood,0,0,-.61,.078,.55).rotation.x=pi/2
 torus(brand,0x61261a,0,.016,.72,.194,.043).rotation.x=pi/2
 for(const d of [-1,1])box(brand,0x8c3720,d*.054,.018,.69,.052,.054,.24).rotation.y=d*.46
 bake(stake)
 const coil=group(anchor),rope=group(coil)
 coil.name='甚六 · 麻绳'
 for(const y of [-.11,0,.11]){
  const loop=torus(rope,y===0?0xa2622b:0xedb95e,0,y,0,.44,.055)
  loop.rotation.x=pi/2+.29*y;loop.scale.y=1.47
 }
 torus(rope,0xc78d48,0,0,.69,.081,.04)
 cyl(rope,0xd89947,.069,-.155,.70,.038,.34).rotation.z=.28
 bake(rope)
 const hand=new T.Vector3()
 function draw(t:number,age:number,voice:number,voiceAt:number,opening?:number){
  const loose=ease(age,knotAt-.17,knotAt+.16)
  const fall=ease(age,knotAt-.02,knotAt+.48)
  const stand=ease(age,knotAt+.26,knotAt+1.36)
  coil.position.set(-.12*fall,1.11-.886*fall,.284-.113*fall)
  coil.scale.set(1+.42*loose,1-.42*fall,1+.18*loose-.39*fall)
  coil.rotation.z=.13*loose-.07*fall
  coil.rotation.x=.06-.11*fall
  owner.pose(restX-.05*stand,restZ+.73*stand,yaw+.71*stand,t,stand>0&&stand<1?.52:0,0,.057,'hurt',.74*stand)
  if(age<knotAt){
   owner.bound()
   owner.nodes.Torso.rotation.x=.19+.051*Math.sin(t*4.5)
   owner.head.rotation.set(-.12+.142*Math.sin(5*t),.24*Math.sin(2.37*t),.16)
   if(!age)owner.face('talk',t)
  }else{
   owner.nodes.Torso.rotation.x+=.24+.051*Math.sin(3.7*t)
   owner.head.rotation.x-=.19
   owner.reach('L',hand.set(-.15,.216,.228))
   owner.reach('R',hand.set(-.186,-.13,.255))
  }
  if(voice===hunter){
   if(age<knotAt)owner.reply(t-voiceAt,opening)
   else {
    owner.face('talk',t-voiceAt,opening)
    owner.head.rotation.x+=.09*Math.sin((t-voiceAt)*6)
   }
  }
 }
 // Only the surviving speaker goes to the stake. The other allies keep
 // their victory animation and turn to watch him cut the hunter loose.
 function assist(actor:Person,u:Unit,age:number,t:number){
  const toX=restX+1.02,toZ=restZ+.66
  const pos=actor.root.position,dx=toX-pos.x,dz=toZ-pos.z
  const distance=Math.hypot(dx,dz)
  const walk=ease(age,.62,1.94),cut=ease(age,1.82,knotAt)*(1-ease(age,knotAt+.15,knotAt+.59))
  if(!walk)return false
  const a=actor.root.rotation.y,dir=Math.atan2(dx,dz)
  const face=Math.atan2(owner.root.position.x-toX,owner.root.position.z-toZ)
  const angle=a+Math.atan2(Math.sin(dir-a),Math.cos(dir-a))*ease(age,.62,.93)
  const heading=angle+Math.atan2(Math.sin(face-angle),Math.cos(face-angle))*ease(age,1.61,2.07)
  actor.pose(pos.x+dx*walk,pos.z+dz*walk,heading,t,walk<1?(distance>4?1:.73):0,0,.045,'idle',distance*walk)
  actor.nodes.Torso.rotation.x+=.26*cut
  actor.head.rotation.x+=.27*cut
  const arm=u.front?'L':'R',sign=arm==='L'?1:-1
  actor.reach(arm,hand.set(sign*(.28-.18*cut),.055+.115*cut,.198+.373*cut))
  return true
 }
 return {owner,draw,assist}
}
