import * as T from 'three'
import {group,box,put,torus} from '../kit'
import {Carpenter,beam,cedar,ink,wood,red,blue,pi,gold,paper,sides,clamp} from './joinery'
import type {Actor,Cast,Shot} from './stage'
import {deck,lip,run,rampTilt,transfer,worldStep} from '../custody'
export type Key = [time:number,x:number,z:number,...values:number[]]
export function path(keys:Key[],t:number,smooth=true){
 let i=0
 while(i<keys.length-2&&keys[i+1][0]<t)i++
 const a=keys[i],b=keys[i+1]
 const u=clamp((t-a[0])/(b[0]-a[0])),v=smooth?u*u*(3-2*u):u
 return a.slice(1).map((x,j)=>x+(b[j+1]-x)*v)
}
export function readShot(name:string,keys:Key[],t:number,smooth=true):Shot{
 const [x,z,distance,pitch,yaw]=path(keys,t,smooth),fov=37.84922
 return {name,at:[x,0,z],pitch,yaw,distance,fov,width:2*distance*Math.tan(fov*pi/360)*9/16,time:t}
}
export function walk(g:T.Group,keys:Key[],t:number,y=.077,facing=0){
 const [x,z]=path(keys,t,false),[u,v]=path(keys,t+.04,false)
 const speed=Math.hypot(u-x,v-z)*25
 g.position.set(x,y,z)
 g.rotation.y=speed>.05?Math.atan2(u-x,v-z):facing
 g.userData.motion=speed>2.2?'run':speed>.05?'walk':'idle'
 g.userData.rate=speed>2.2?Math.min(1.67,speed/2.525):speed>.05?speed/1.018:1
 return speed
}
// Track the detainee from the clear side of the ramp. Interpolate around
// the shortest arc instead of snapping to the idle heading at a path key.
export function watchPrisoner(guard:T.Group,prisoner:T.Group,weight:number){
 const yaw=Math.atan2(prisoner.position.x-guard.position.x,prisoner.position.z-guard.position.z)
 const diff=yaw-guard.rotation.y
 guard.rotation.y+=weight*Math.atan2(Math.sin(diff),Math.cos(diff))
}
export function wheel(g:T.Group,x:number,y:number,z:number,r:number){
 const a=group(g,x,y,z,pi/2)
 torus(a,ink,0,0,0,r,.062)
 torus(a,cedar,0,0,0,r-.064,.049)
 for(let i=0;i<6;i++)box(a,wood,0,0,0,.072,2*r-.132,.077,0).rotation.z=i*pi/6
 box(a,gold,0,0,0,.21,.21,.29,.024)
 return a
}
export function cart(root:T.Group,cage=true){
 const body=group(root),b=new Carpenter(189)
 body.userData.noCut=true
 b.box(beam,0,.717,0,1.84,.246,3.48)
 b.box(wood,0,.871,0,1.97,.12,3.57)
 for(const s of sides){
  b.box(cedar,s*.635,.691,2.48,.087,.102,1.81)
  b.box(red,s*.896,1.106,0,.115,.344,3.52)
  for(const d of sides)b.box(beam,s*.856,cage?1.755:1.465,d*1.61,.126,cage?1.84:1.26,.141)
  if(cage){
   for(let j=-6;j<=6;j++)b.box(beam,s*.837,1.80,j*.241,.073,1.67,.075)
   if(s>0)for(let j=-3;j<=3;j++)b.box(beam,j*.221,1.80,s*1.597,.079,1.67,.075)
   b.box(cedar,s*.848,2.43,0,.1,.09,3.51)
  }else{
   b.box(ink,s*.877,1.476,0,.116,.41,3.51)
   // Leave the front of the cart clear for the driver.
   for(let j=-2;j<=0;j++)b.tub(s*.392,.934,j*.64,.318)
   b.box(wood,0,1.015,1.18,1.54,.159,.353)
   b.banner(s*.81,-1.31,0,red,.72)
  }
  b.box(gold,s*.88,1.091,1.72,.131,.157,.131)
 }
 if(cage){
  b.box(ink,0,2.602,0,2.17,.17,3.77)
  b.box(blue,0,2.713,0,1.92,.094,3.51)
  for(let i=-5;i<=5;i++)b.box(0x567da3,i*.181,2.761,0,.057,.07,3.51)
  b.box(blue,0,1.81,1.666,.72,.76,.072);b.crest(0,1.81,1.715,.287)
 }
 b.flush(body,cage?'竹笼押车':'赤鬼众火药车')
 const hatch=group(body,-.804,.919,-1.627)
 const ramp=group(body,0,deck,-lip)
 ramp.rotation.x=-rampTilt
 ramp.visible=false
 if(cage){
  for(let j=-3;j<=3;j++)b.box(beam,.804+j*.221,.85,0,.079,1.67,.075)
  for(const h of [.105,1.47])b.box(cedar,.804,h,0,1.51,.118,.106)
  b.box(gold,1.47,.84,-.095,.218,.188,.093)
  b.flush(hatch,'押车后扉')
  const length=run/Math.cos(rampTilt)
  for(let i=-2;i<=2;i++)b.box(i%2?wood:cedar,i*.222,-.051,-length*.5,.217,.102,length)
  for(let i=1;i<=7;i++)b.box(beam,0,.005,-length*i/8,1.09,.012,.048)
  b.flush(ramp,'伸缩踏板')
 }
 const wheels=sides.flatMap(s=>sides.map(d=>wheel(body,1.016*s,.665,d*1.065,.595)))
 function passage(u:number,enter:boolean){
  const step=transfer(u,enter)
  hatch.rotation.y=1.82*step.open
  ramp.visible=step.ramp>.001
  ramp.scale.z=step.ramp
  const [x,z]=worldStep(body.position.x,body.position.z,body.rotation.y,0,step.z)
  return {x,z,y:body.position.y+step.y,yaw:body.rotation.y+step.yaw,step}
 }
 return {body,hatch,ramp,passage,move(keys:Key[],t:number,angle=0){
  walk(body,keys,t,.015,angle)
  let travel=0
  for(let i=1;i<keys.length;i++){
   const [a,x,z]=keys[i-1],[b,u,v]=keys[i]
   travel+=Math.hypot(u-x,v-z)*clamp((t-a)/(b-a))
  }
  for(const w of wheels)w.rotation.x=travel/.598
 }}
}

// A compact post horse with four two-link legs, saddle cloth and bridle.
export function mount(root:T.Group,actor:Actor,role?:Cast,light=false){
 const body=group(root),trunk=group(body),b=new Carpenter(9)
 body.userData.noCut=true
 const hide=light?0xd39a5a:0x8f4427,mane=light?0x65382a:0x351e23
 b.box(hide,0,.993,-.077,.562,.489,1.255)
 for(const s of sides)b.ball(hide,0,.968,s*.506-.061,.326,.349,.311,true)
 b.box(mane,0,1.271,.47,.28,.758,.32,0,0,.31)
 b.box(hide,0,1.267,.598,.36,.776,.366,0,0,.39)
 b.box(hide,0,1.555,.807,.355,.325,.502,0,0,.2)
 b.box(0x533331,0,1.454,1.035,.332,.234,.187,0,0,.2)
 b.box(paper,0,1.644,.863,.077,.077,.37,0,0,.2)
 b.box(red,0,1.473,.941,.366,.279,.065,0,0,.19)
 b.box(blue,0,1.159,-.126,.626,.211,.693)
 b.box(beam,0,1.257,-.128,.528,.107,.53)
 for(const s of sides){
  b.box(gold,.309*s,1.06,-.13,.034,.039,.721)
  b.box(mane,s*.134,1.729,.689,.082,.192,.095,0,-s*.13,-.22)
  b.box(ink,s*.18,1.566,.825,.034,.061,.063)
  b.bar(red,[s*.19,1.47,.99],[s*.24,1.49,.167],.024)
  b.ball(gold,s*.19,1.476,.955,.041)
 }
 b.bar(mane,[0,1.147,-.746],[0,.55,-.986],.167,true)
 b.flush(trunk,'驿马')
 const legs=sides.flatMap(s=>sides.map(d=>{
  const hip=group(body,s*.202,.924,d*.499-.062),shin=group(hip,0,-.456,0)
  box(hip,hide,0,-.208,0,.183,.512,.202,.027)
  box(shin,hide,0,-.17,0,.117,.396,.135,.013)
  box(shin,paper,0,-.303,0,.127,.074,.14,.012)
  box(shin,ink,0,-.397,.022,.151,.109,.206,.021)
  return {s,d,hip,shin}
 }))
 const rider=role?actor(trunk,role,0,.543,-.144):undefined
 if(rider)rider.userData.motion='ride'
 function move(keys:Key[],t:number,angle=0){
  const speed=walk(body,keys,t,.026,angle),gait=clamp(speed*.44),phase=t*13
  trunk.position.y=gait*.053*Math.sin(phase*2)
  trunk.rotation.x=.032*gait*Math.cos(phase)
  for(const {s,d,hip,shin} of legs){
   const f=phase+(s*d<0?pi:0)+d*.21
   const knee=.773*gait*Math.max(0,Math.cos(f))
   hip.rotation.x=gait*Math.sin(f)*.58-d*knee*.52
   shin.rotation.x=d*knee
  }
 }
 return {body,rider,move,legs,trunk}
}
export function trail(root:T.Group,count:number,color:number){
 const dust=Array.from({length:count},(_,i)=>box(root,i%3?color:0xffdda1,0,0,0,.1,.1,.1,0))
 return (x:number,z:number,t:number,size:number)=>{
  dust.forEach((o,i)=>{
   const f=(t*1.9+i*.133)%1
   o.visible=size>.001
   o.position.set(x+size*Math.sin(i*56)*f,.11+size*f*.68,z+f*size*1.5)
   o.rotation.set(f*6,i,f*2.1);o.scale.setScalar(size*(1-f)*2.9)
  })
 }
}
