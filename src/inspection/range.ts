import * as T from 'three'
import {Person} from '../engine/people'
import {box,cyl,group,shade} from '../engine/kit'
import {Carpenter,beam,wood,red,gold,paper,pi,ease,sides} from '../engine/edo-scenes/joinery'
import {mount,type Key} from '../engine/edo-scenes/procession'
import {fx} from '../foley'
import type {Activity,Stage} from './types'

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const track=(time:number)=>(time-2.4)*2.85
const release=[1,2.4,3.8],flight=.29

// The camera follows the horse. Each arrow leaves its rider's local space
// on release and stays embedded in its own stationary target.
export function range({root,scene,camera,hint,progress,finish}:Stage):Activity{
 scene.background=new T.Color(0xf6dfa9)
 scene.fog=new T.Fog(0xf3dbaf,10,27)
 const b=new Carpenter(170)
 b.box(0x96a05a,0,-.15,0,56,.3,60)
 b.box(0xe6b473,0,0,0,2.82,.016,47)
 for(const s of sides){
  b.box(0xc79659,s*.23,.01,0,.26,.012,47)
  for(let j=-10;j<=10;j++){
   const x=5.3*s
   b.box(beam,x,.53,2*j,.136,1.09,.136)
   for(const y of [.4,.94])b.box(wood,x,y,2*j,.119,.13,2.07)
   if(j%3===0)b.banner(x,2*j,-s*pi/2,red,.75)
   b.tree(s*(8+b.rnd()*3),j*2,.98+b.rnd()*.45,j%4===0?1:0)
   if(j%2===0)b.tree(j*2,-12,.91+b.rnd(),0)
  }
 }
 b.flush(root,'驯马场')
 const horse=mount(root,parent=>group(parent))
 const rider=new Person(horse.trunk,'170')
 shade(horse.body,0,0,1.43,2.64,.009,.54)
 const keys:Key[]=[[0,0,track(0)],[6,0,track(6)]]
 const bow=group(horse.trunk)
 for(let i=-5;i<=5;i++){
  const u=i/5
  box(bow,i===0?gold:Math.abs(i)===4?red:beam,0,.77*u,-.19*u*u,.053,.175,.048,.008).rotation.x=-Math.atan(.494*u)
 }
 const strings=sides.map(()=>box(bow,0xffedba,0,0,0,.018,1,.018,0))
 const targets=release.map(at=>{
  const x=3.26,y=1.86,z=track(at)+.51
  const stand=group(root,x,y,z,-pi/2)
  for(const s of sides)box(stand,wood,s*.34,-1,-.1,.109,2.07,.118).rotation.z=s*.177
  const board=group(stand)
  for(const [i,r] of [.67,.592,.45,.33,.225,.117].entries()){
   cyl(board,[wood,paper,red,paper,red,gold][i],0,0,.014*i,r,.09,r,32).rotation.x=pi/2
  }
  const arrow=group(root)
  cyl(arrow,0xffc560,0,0,-.52,.022,.94).rotation.x=pi/2
  cyl(arrow,0xfafff2,0,0,-.083,0,.166,.061,5).rotation.x=pi/2
  for(const a of [0,pi/2])box(arrow,0xe24229,0,0,-.924,.033,.114,.193,.008).rotation.z=a
  return {at,arrow,board,end:v(x-.079,y,z),from:v(),loose:false,hit:false}
 })
 let hits=0
 progress(0,3);hint('关口绫策马入场，连过三靶')
 return {
  pointer(){},
  frame(_dt,t){
   horse.move(keys,t)
   rider.pose(0,-.144,0,t,0,0,.543,'battle')
   const n=rider.nodes
   n.Hips.position.y=.76
   for(const side of ['L','R']){
    n['Leg_'+side].rotation.set(-.84,0,side==='L'?.56:-.56,'ZXY')
    n['Shin_'+side].rotation.set(1.09,0,0)
   }
   const active=targets.find(o=>o.at+.39>t)||targets[2]
   const age=t-active.at
   const draw=ease(-.62,-.12,age)-ease(0,.08,age)
   const lift=ease(-.84,-.42,age)-ease(.14,.38,age)
   n.Torso.rotation.set(.13,.51*lift,0)
   n.Head.rotation.set(.03,.83*lift+.13,0)
   bow.position.set(.55,1.67+.275*lift,-.07+.14*lift)
   bow.lookAt(active.end)
   bow.rotateZ((1-lift)*.93+.11)
   rider.reach('L',v(),bow)
   rider.reach('R',v(-.046,0,-.19-.37*draw),bow)
   strings.forEach((o,i)=>{
    o.position.set(0,sides[i]*.385,-.19-.185*draw)
    o.scale.y=Math.hypot(.77,.37*draw)
    o.rotation.x=sides[i]*Math.atan2(.37*draw,.77)
   })
   for(const target of targets){
    const {arrow,at,board,from,end}=target
    const dt=t-at
    arrow.visible=dt>-.65
    if(!arrow.visible)continue
    if(!target.loose){
     from.copy(bow.localToWorld(v(0,0,.79-.37*draw)))
     arrow.position.copy(from);arrow.lookAt(end)
     if(dt>=0){target.loose=true;fx('bow')}
    }
    if(dt>=0){
     const u=Math.min(1,dt/flight)
     arrow.position.lerpVectors(from,end,u)
     arrow.position.y+=.5*9.81*flight*flight*u*(1-u)
    }
    if(dt>=flight){
     board.rotation.x=.093*Math.sin((dt-flight)*31)*Math.exp(-8*(dt-flight))
     if(!target.hit){
      target.hit=true;fx('arrowHit');progress(++hits,3)
      if(hits===3)finish('三箭全中靶心！')
      else hint(hits===1?'第一箭，正中红心！':'第二箭，又中了！')
     }
    }
   }
   const z=horse.body.position.z
   camera.fov=T.MathUtils.radToDeg(2*Math.atan(2.72/(Math.min(.62,camera.aspect)*7.1)))
   camera.updateProjectionMatrix()
   camera.position.set(-3.32,2.68,z+6.34)
   camera.lookAt(1.45,1.38,z+.12)
  }
 }
}
