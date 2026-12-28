import * as T from 'three'
import {Person} from '../people'
import {bake,box,cyl,group,torus} from '../kit'
import {deck,road,worldStep,type Transfer} from '../custody'
import {ease,pi} from './joinery'
import type {cart} from './procession'

type Bones=Record<string,T.Object3D>
type Van=ReturnType<typeof cart>
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const hemp=0xffc467

// The thin wrist ties in Person.bound are obscured in the rear view.
// Wrap a second figure-eight around the coat and tie the lead at the back.
export function bindings(man:Person){
 const rig=group(man.nodes.Torso)
 rig.name='押绳'
 for(const sign of [-1,1]){
  const cross=torus(rig,hemp,0,.183,0,.326,.029)
  cross.scale.y=.64
  cross.rotation.set(pi/2,0,sign*.54,'ZXY')
  const wrap=torus(rig,sign<0?0xaa5223:hemp,0,.072+sign*.027,0,.302,.029)
  wrap.scale.y=.72;wrap.rotation.x=pi/2
  cyl(rig,hemp,.041*sign,.043,-.245,.023,.203,.019,8).rotation.z=.29*sign
 }
 torus(rig,0xb35c2a,0,.157,-.224,.066,.036)
 torus(rig,hemp,0,.16,-.24,.046,.029).rotation.y=pi/2
 bake(rig)
 return rig
}

// The landing point and the seated mark share one track in wagon space.
const deckTravel=(t:number)=>2.017*ease(7.4,8.29,t)+.132*ease(8.29,8.57,t)
const landing=deckTravel(7.85),seat=deckTravel(8.57)

// Both the opening and the later warrants play this beat in wagon space.
// The road and the bed are the only load-bearing surfaces. Flex the legs,
// lift the feet clear of the rear sill, then step forward on the deck.
export function boarding(van:Van){
 const handle=group(van.hatch,.142,.35,-.095)
 handle.name='后扉握柄'
 cyl(handle,0xe1a043,0,0,0,.045,.29)
 const latch=group(van.hatch,1.24,.41,-.132)
 latch.name='押车门闩'
 box(latch,0x3b3031,0,0,0,.62,.117,.121,.022)
 box(latch,hemp,.02,0,-.09,.104,.197,.092,.016)
 for(const x of [1.03,1.432])box(van.hatch,0xbb6732,x,.41,-.107,.071,.24,.209,.014)
 return (t:number)=>{
  const open=ease(5.47,6.11,t)-ease(8.32,8.78,t)
  van.hatch.rotation.y=1.82*open
  latch.position.x=1.24+.21*ease(8.79,8.98,t)
  const brace=ease(6.62,7.07,t),rise=ease(7.12,7.52,t)
  const arc=ease(7.32,7.58,t)-ease(7.58,7.85,t)
  const advance=ease(5.98,6.48,t)
  const z=-2.46-1.28*(1-advance)-.091*brace+.312*rise+deckTravel(t)
  const y=road+(deck-road)*rise+.136*arc
  const step:Transfer={z,y,yaw:0,open,ramp:0,crouch:rise,sit:ease(7.72,8.36,t),
   travel:1.28*advance,stride:Math.sin(pi*advance)}
  const [x,w]=worldStep(van.body.position.x,van.body.position.z,van.body.rotation.y,0,z)
  return {x,z:w,y:y+van.body.position.y,yaw:van.body.rotation.y,step}
 }
}

function prisoner(body:T.Group,man:Person){
 const warrant=body===man.root
 bindings(man)
 return (t:number)=>{
  if(t<6.48){
   // The warrant scene starts directly behind the door. Wait until the
   // hatch swings aside, then take two short steps on level ground.
   if(!warrant)return
   man.plant(.156,-.119,.72,0,.032)
   if(t>5.42)man.ground(t)
   return
  }
  if(t>=8.57)return
  const n=man.nodes,brace=ease(6.53,6.96,t)-ease(7.1,7.35,t)
  const lift=ease(7.13,7.46,t),tuck=ease(7.12,7.37,t)-ease(7.55,7.85,t)
  const land=ease(7.63,7.86,t)-ease(7.86,8.5,t),settle=ease(7.76,8.52,t)
  const foot=.23*ease(7.43,7.82,t)
  const hip=.723-.118*brace-.239*lift-.087*settle-.058*land+.066*ease(7.65,7.83,t)*(1-settle)
  const lead=.12*ease(7.66,7.84,t)
  if(t<7.85){
   man.plant(.156*(1-lift)+foot,-.119*(1-lift)+foot+lead,hip,-.062*brace,.042*(1-lift),.137*tuck,.052*tuck)
   if(t<=7.12)man.ground(t)
  }else{
   // Four short shuffles under the low cage roof. The support ankle
   // stays ahead of the hips so a folded shin can't cut through the deck.
   const scale=man.root.scale.z*n.Hips.parent!.scale.z
   const distance=(deckTravel(t)-landing)/scale,length=(seat-landing)/scale
   const step=length/4,beats=distance/step,i=Math.min(3,Math.floor(beats)),u=beats-i
   const mark=(beat:number)=>beat<0?.23+(beat===-1?lead:0):beat>=2?length+.23:(beat+2)*step+.094
   const support=mark(i-1)-distance
   const move=mark(i-2)+(mark(i)-mark(i-2))*u*u*(3-2*u)-distance
   const rise=.094*Math.sin(u*pi)
   man.plant(i%2?support:move,i%2?move:support,hip,0,0,i%2?0:rise,i%2?rise:0)
  }
  n.Torso.rotation.set(.22-.59*brace+.61*lift+.19*land-.37*settle,.56*brace,-.108*land)
  n.Head.rotation.x+=-.298*brace+.173*tuck+.17*land
  n.Head.rotation.y+=.91*brace
 }
}

export function leadLine(body:T.Group,n:Bones,visibleUntil=7.16,offset=v(0,.16,-.235)){
 const lead=group(body)
 lead.name='牵押绳'
 lead.visible=false
 const spans=Array.from({length:8},(_,i)=>cyl(lead,i%2?hemp:0xe7a64b,0,0,0,.032,1,.032,7))
 const a=v(),b=v(),last=v(),end=v(),up=v(0,1,0)
 return (knot:T.Object3D,t:number)=>{
  lead.visible=t<visibleUntil
  if(!lead.visible)return
  body.worldToLocal(n.Hand_R.localToWorld(a.set(-.006,-.084,.005)))
  body.worldToLocal(knot.localToWorld(b.copy(offset)))
  const sag=Math.min(.157,a.distanceTo(b)*.19)
  last.copy(a)
  spans.forEach((o,i)=>{
   const u=(i+1)/spans.length
   end.copy(a).lerp(b,u);end.y-=4*sag*u*(1-u)
   o.position.copy(end).lerp(last,.5)
   o.scale.y=last.distanceTo(end)+.01
   o.quaternion.setFromUnitVectors(up,last.sub(end).normalize())
   last.copy(end)
  })
 }
}

function hero(body:T.Group,n:Bones){
 const drawLead=leadLine(body,n)
 const knot=body.parent!.getObjectByName('押绳')!
 const bolt=body.parent!.getObjectByName('押车门闩')!
 return (t:number)=>{
  const brace=ease(6.49,7.09,t)-ease(7.09,7.47,t)
  const push=ease(7.05,7.46,t)-ease(7.58,7.99,t)
  const lock=ease(8.55,8.79,t)-ease(9.03,9.26,t)
  n.Torso.rotation.x+=.26*brace+.39*push+.32*lock
  n.Head.rotation.x+=.129*brace-.156*push-.17*lock
  if(t<7.9){
   const release=ease(7.62,7.9,t),hold=ease(6.27,6.68,t)*(1-release)
   const sling=v(-.33,.034-.315*release,.432-.34*release)
   const lift=n.Torso.worldToLocal(knot.localToWorld(v(-.145,.12-.155*push,-.22)))
   Person.poseArm(n,'R',sling.lerp(lift,hold),n.Torso)
   if(hold)Person.poseArm(n,'L',v(.32,-.29,.096).lerp(
    n.Torso.worldToLocal(knot.localToWorld(v(.177,.204-.199*push,-.175))),hold),n.Torso)
  }
  if(lock)Person.poseArm(n,'R',v(-.31,-.27,.18).lerp(n.Torso.worldToLocal(bolt.localToWorld(v(.02,0,-.09))),lock),n.Torso)
  drawLead(knot,t)
 }
}

function guard(body:T.Group,n:Bones){
 const handle=body.parent!.getObjectByName('后扉握柄')!
 return (t:number)=>{
  const reach=ease(5.13,5.45,t)-ease(8.79,9.17,t)
  if(!reach)return
  n.Torso.rotation.x+=.156*reach
  n.Head.rotation.y+=.625*(ease(6.14,6.67,t)-ease(8.01,8.38,t))
  const grip=n.Torso.worldToLocal(handle.getWorldPosition(v()))
  Person.poseArm(n,'R',v(-.32,-.25,.08).lerp(grip,reach),n.Torso)
 }
}

export const escortActing={hero,guard,prisoner}
