import * as T from 'three'
import {axis,bridgeZ,cityAt,cityUnit} from '../city-plan'
import {bridgeLift,partyOrigin} from './edo-scenes/street'
import {group,pi} from './kit'
import {Person} from './people'
import {BrushFX} from './brush-fx'

const mix=(a:number,b:number,u:number)=>a+(b-a)*u
const ramp=(t:number,start:number,end:number)=>Math.max(0,Math.min(1,(t-start)/(end-start)))
function ease(t:number,start:number,end:number){
 const u=ramp(t,start,end)
 return u*u*(3-2*u)
}
// The incident and the subsequent exchange both stand on the actual
// south road. Local +Z points back to the magistrate's gate.
const [cx,bridgeAtZ]=cityAt(axis,bridgeZ)
const height=(z:number)=>.065+bridgeLift(bridgeZ-partyOrigin[1]-z)

// A courier reaches the magistrate on the near bank. While he approaches,
// the patrol bars a returning soldier's way. The caller waits at t=5 until
// the player orders the intervention. Every pose is sampled by scene time.
export function bridge(city:T.Group){
 const root=group(city,cx,0,bridgeAtZ,pi)
 root.scale.setScalar(cityUnit)
 const elder=new Person(root,'elder',.94)
 const lord=new Person(root,'lord',1.05),courier=new Person(root,'124',.9)
 const soji=new Person(root,'147',.94),patrol=new Person(root,'147-patrol',.93)
 const veteran=new Person(root,'138',1.05)
 const scuff=new BrushFX(root,384)
 const left=new T.Vector3(),right=new T.Vector3()
 function draw(t:number,clock:number,camera?:T.PerspectiveCamera,who?:string,age=0){
  root.visible=true
  const approach=ramp(t,7.53,10.82)
  elder.root.visible=approach>0
  if(approach>0){
   const z=mix(9.93,2.57,approach)
   elder.pose(1.46,z,pi+.43*ease(t,10.32,10.88),clock,+(approach<1),0,height(z),'idle',9.93-z)
  }
  const arrived=ease(t,8.39,9.16)
  const stop=ease(t,8.77,9.22)-ease(t,9.97,10.77)
  const run=ramp(t,5.1,8.67)
  const rush=ramp(t,0,1),clear=ramp(t,1.72,3)
  const z=mix(9.84,2.24,run)
  lord.pose(-.52+.44*run,z,pi-.83*(1-ease(t,1.3,1.73)),clock,+(run>0&&run<1),0,height(z),'idle',9.84-z)
  if(t>=9&&camera)lord.reply(t-9)
  lord.nodes.Arm_L.rotation.x-=1.63*stop
  lord.nodes.Arm_L.rotation.z+=.58*stop
  const cz=mix(5.6,8.94,rush)
  courier.root.visible=clear<1
  courier.pose(.83+3.29*clear,cz,-.96*ease(t,.8,1.1)+2.5*ease(t,1.55,1.9),clock,+(rush<1||clear>0&&clear<1),0,height(cz),'idle',cz-5.6+3.29*clear)
  if(t>=1&&t<1.72){
   courier.reply(t-1)
   courier.bow(.75*Math.sin(pi*ramp(t,1,1.72)))
  }
  // Raise the shafts across the road. The soldier checks the weapons with
  // open hands. Nobody draws a blade and both patrolmen step clear on cue.
  const step=ease(t,2.15,3.15)
  const thrust=ease(t,5.55,6.29)-ease(t,6.4,6.93)
  const parry=ease(t,6.15,6.39)-ease(t,6.7,7.39)
  const recoil=Math.sin(pi*ramp(t,6.32,6.97))
  const blocked=ease(t,2.06,2.78)-ease(t,8.97,9.57)
  const vz=-4.19+3.29*step+.27*thrust+.32*parry+.55*arrived
  veteran.pose(0,vz,-.47+.78*ease(t,4.74,5.56)-.32*arrived,clock,+(step>0&&step<1),0,height(vz),parry?'battle':'idle',3.29*step)
  if(t>=3.38&&t<5)veteran.reply(t-3.38)
  if(t>=6.96&&t<8.84)veteran.reply(t-6.96)
  if(parry>0){
   veteran.plant(.24,-.18,.72-.13*parry,.038,.06)
   veteran.nodes.Torso.rotation.y-=.36*parry
   veteran.reach('R',right.set(-.345-.22*parry,.02+.21*parry,.22+.41*parry))
   veteran.reach('L',left.set(.345+.27*parry,.02+.15*parry,.2+.32*parry))
  }
  veteran.bow(.43*(ease(t,9.58,10.02)-ease(t,10.21,10.81)))
  for(const [actor,side] of [[soji,-1],[patrol,1]] as const){
   const x=side*(1.21-.46*step+.25*recoil+.66*arrived)
   const z=.99-.34*step-.36*thrust+.43*recoil+.34*arrived
   actor.pose(x,z,pi+side*(.58-.46*arrived)+side*2.27*arrived,clock,
     step>0&&step<1||arrived>0&&arrived<1?.63:0,0,height(z))
   if(t>=1.68&&t<3.31&&side<0)actor.reply(t-1.68)
   if(t>5&&t<6.64&&side>0)actor.reply(t-5)
   if(blocked>0&&actor.spear){
    actor.plant(.19,-.12,.73-.11*thrust,.068*thrust,.071)
    actor.nodes.Torso.rotation.x+=.28*thrust-.34*recoil
    actor.reach('L',left.set(.33-.17*blocked,.06+.12*blocked,.16+.3*blocked))
    actor.spear.rotation.set(.11+1.19*blocked-.56*recoil,0,side*(.64*blocked-.68*parry),'ZXY')
    actor.reach('R',right.set(0,-.447,0),actor.spear)
   }
  }
  lord.ground(clock);elder.ground(clock);courier.ground(clock)
  veteran.ground(clock);soji.ground(clock);patrol.ground(clock)
  scuff.begin()
  scuff.dust(0,height(-.9),-.9,t-3.1,.52)
  scuff.dust(-.75,height(.59),.59,t-6.36,.56,3)
  scuff.dust(.75,height(.59),.59,t-6.36,.62,2)
  scuff.dust(0,height(2.24),2.24,t-8.67,.47)
  scuff.end()
  if(!camera){
   const actor=who==='lord'?lord:who==='elder'?elder:who==='veteran'?veteran:who==='soji'?soji:undefined
   if(actor){actor.reply(age);return actor.head}
   return
  }
  const sweep=ease(t,1.46,2.92),close=ease(t,3.06,4.65),support=ease(t,5,6.04)
  const x=-.11+.11*sweep
  const targetZ=9.28-9.28*sweep+.49*support+.57*arrived
  const y=1.18+.56*sweep+.32*arrived
  const yaw=.08-.99*sweep+.26*support-.35*arrived
  const pitch=.44+.1*sweep-.09*close-.18*arrived
  const distance=10.68-2.69*close+2.46*support-2.66*arrived
  camera.fov=47
  camera.userData.focusDistance=distance*cityUnit
  camera.position.set(x+distance*Math.sin(yaw)*Math.cos(pitch),y+distance*Math.sin(pitch),targetZ+distance*Math.cos(yaw)*Math.cos(pitch))
  root.localToWorld(camera.position)
  camera.lookAt(cx-x*cityUnit,y*cityUnit,bridgeAtZ-targetZ*cityUnit)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 return {root,draw}
}
