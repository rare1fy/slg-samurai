import {deck,lip,road,wait,worldStep,type Transfer} from '../custody'
import {landingProgress} from './opening-clock'
import * as T from 'three'
import {Person} from '../people'
import {escortActing,leadLine} from './escort-acting'
import {clamp,ease,pi} from './joinery'
import type {cart} from './procession'

// Bound hands can't catch a fall. Shuffle to the lip, hesitate, drop under
// gravity once the trailing sole is clear, and absorb the landing at the knees.
const push=.52,land=landingProgress
export function disembark(van:ReturnType<typeof cart>,progress:number){
 // Turn while unfolding the knees. Finish facing the hatch before approaching the lip.
 const u=clamp(progress),turn=ease(.005,.28,u)
 const shuffle=ease(.16,.49,u),drop=clamp((u-push)/(land-push))
 const z=-.09-(lip-.17-.09)*shuffle-.91*drop-(wait-lip-.74)*ease(land,.99,u)
 const y=deck-(deck-road)*drop*drop
 const step:Transfer={z,y,yaw:pi*turn,crouch:1-ease(push,.77,u),sit:1-ease(.17,.36,u),
  open:ease(0,.17,u)-ease(.84,1,u),ramp:0,
  stride:ease(.15,.26,u)-ease(.42,.51,u),travel:-.09-z}
 van.ramp.visible=false
 van.hatch.rotation.y=1.82*step.open
 const p=van.body.position,yaw=van.body.rotation.y
 const [x,depth]=worldStep(p.x,p.z,yaw,0,z)
 return {x,y:p.y+y,z:depth,yaw:yaw+step.yaw,step}
}

export function stepDown(man:Person,progress:number){
 if(progress<.43)return
 const u=clamp(progress),leap=ease(.43,.55,u),impact=ease(.64,.73,u)-ease(.73,.86,u)
 const run=ease(.75,.81,u)-ease(.93,1,u),swing=run*Math.sin((u-.75)*pi*8)
 const stretch=leap-ease(.7,.81,u)
 man.plant(.14*stretch+.16*swing,-.13*stretch-.16*swing,
  .56+.14*leap-.185*impact,.014,.035,
  .072*stretch*(1-ease(.58,.66,u))+.105*Math.max(0,swing),
  .172*(ease(.53,.6,u)-ease(.66,.735,u))+.105*Math.max(0,-swing))
 man.nodes.Torso.rotation.x+=.28*impact+.11*stretch
 man.head.rotation.x+=.21*impact
}

// The receiving guard works the hinge, reaches for the knot as the
// detainee passes him, then follows him up the stairs with a short lead.
export function receive(body:T.Group,n:Person['nodes']){
 const open=escortActing.guard(body,n),draw=leadLine(body,n,0)
 const knot=body.parent!.getObjectByName('押绳')!
 const hand=new T.Vector3(),goal=new T.Vector3()
 return (t:number)=>{
  const grip=5.45+(t-40.59)*(8.79-5.45)/(44.01-40.59)
  if(grip>5.13&&grip<9.17)open(grip)
  if(t>43.89){
   const take=ease(43.89,44.15,t),lead=ease(44.13,44.55,t)
   n.Torso.worldToLocal(knot.localToWorld(goal.set(0,.16,-.235)))
   goal.lerp(hand.set(-.29,.02,.41),lead)
   n.Torso.worldToLocal(n.Hand_R.localToWorld(hand.set(-.006,-.084,.005)))
   Person.poseArm(n,'R',hand.lerp(goal,take),n.Torso)
  }
  draw(knot,44.12-t)
 }
}
