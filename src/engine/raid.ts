import * as T from 'three'
import {raidCue} from '../raid-cues'
import {aperture} from '../articulation'
import {speakFace} from '../../art/edo-cast/face.js'
import {group} from './kit'
import {Person,type Role} from './people'
import {raid as longStreet} from './edo-scenes/street'
import {ease} from './edo-scenes/joinery'
import type {Actor} from './edo-scenes/stage'

// Vendors from the stalls on the south road. No later recruits in this shot.
const crowd:Role[]=['102','109','113','107','120','117','106','112']
const rad=Math.PI/180

// Retain the live game's actor rig and rendering context. The long-street
// director owns camera keys, crowd paths, vehicles and the seven impacts.
export function raid(root:T.Group,slide:(open:number)=>void){
 let extra=0
 let speech:ReturnType<typeof raidCue>,opening:number|undefined
 const actors:((t:number)=>void)[]=[]
 const actor:Actor=(parent,role,x,y,z,yaw=0)=>{
  const civilian=parent===root&&role!=='hero'&&role!=='elder'
  // 'elder' is the generic messenger slot in the shared street director.
  const speaker=civilian?'':role==='hero'?'lord':role==='elder'?'spokesman':role==='captain'?'gang':''
  const id:Role=civilian?crowd[extra++]:role==='hero'?'141':role==='elder'?'130':
   role==='captain'?'cart-leader':role==='bandit'?'162':'172'
  const body=group(parent,x,y,z,yaw)
  const man=new Person(body,id,1,extra*.277)
  body.name=role
  body.userData.actorId=id
  const hand=man.grip.R
  body.userData.hand=hand
  const n=man.nodes
  const draw=(t:number)=>{
   const {motion,release}=body.userData
   const running=motion==='run'||!civilian&&parent===root&&motion==='walk'
   const talk=speech?.speaker===speaker
   body.userData.speaking=talk
   man.pose(0,0,0,t,running?1:motion==='walk'?.56:0,0,0,talk?'talk':civilian?'hurt':'battle',body.userData.travel)
   if(talk)speakFace(man.head,speaker==='spokesman'?'alarmed':speaker==='lord'?'command':'angry',t,opening)
   if(civilian){
    const shelter=body.userData.shelter
    if(shelter){
     man.plant(.18*shelter,-.18*shelter,.75-.28*shelter,-.08*shelter,.083*shelter)
     n.Torso.rotation.x+=.61*shelter
     n.Arm_L.rotation.x-=1.96*shelter
     n.Forearm_L.rotation.x-=.92*shelter
    }
    if(motion==='run'||motion==='walk'){
     n.Head.rotation.y=.72*Math.sin(4*t)
     n.Arm_L.rotation.x=-1.63
     n.Forearm_L.rotation.x=-.89
    }
    return
   }
   if(motion==='ride'){
    n.Hips.position.y=.76
    for(const side of ['L','R']){
     n['Leg_'+side].rotation.set(-.85,0,side==='L'?.51:-.51)
     n['Shin_'+side].rotation.x=1.09
     n['Arm_'+side].rotation.x=-.67
     n['Forearm_'+side].rotation.x=-.55
    }
    n.Torso.rotation.x=.24+.06*Math.sin(t*13)
   }
   if(role==='captain'){
    const wind=ease(6.79,7.41,t),follow=ease(7.63,7.96,t)
    n.Head.rotation.y=-.51*wind+.37*follow
    n.Torso.rotation.y=-.59*wind+.86*follow
    n.Leg_L.rotation.z=.3
    n.Leg_R.rotation.z=-.31
   }
   if(release!==undefined){
    const dt=t-release
    const lift=ease(-.5,-.14,dt),snap=ease(-.13,.06,dt),drop=ease(.06,.31,dt)
    n.Arm_R.rotation.x=-.57-2.02*lift+.91*snap+1.01*drop
    n.Arm_R.rotation.z=-.38+.26*snap
    n.Forearm_R.rotation.x=-.6+.56*snap-.48*drop
    n.Torso.rotation.x+=.16*snap-.08*drop
   }
   if(role==='captain'){
    // Put the lit fuse above the gunner's shoulder, clear of the barrels.
    man.steady('R')
   }
   if(parent===root){
    const crouch=ease(8.13,8.72,t)*(1-ease(9.74,10.91,t))
    if(crouch)man.plant(.19*crouch,-.19*crouch,.75-.32*crouch,-.1*crouch,.1*crouch)
    n.Torso.rotation.x+=.75*crouch
    n.Head.rotation.y+=.22*Math.sin(t*5)
    if(role==='elder'&&speech?.id==='street_4'){
     n.Arm_R.rotation.x=-1.51
     n.Arm_R.rotation.z=-.89
     n.Forearm_R.rotation.x=-.046
    }
   }
  }
  actors.push(draw)
  body.userData.perform=draw
  return body
 }
 const stage=longStreet(root,actor,slide)
 const target=new T.Vector3()
 return (t:number,camera:T.PerspectiveCamera,captionTime=t,readTake?:typeof import('../voice').voiceClock)=>{
  speech=raidCue(captionTime)
  opening=speech?aperture(speech.id,readTake?.(speech.id,'incident')??{playing:true,time:t-speech.at}):undefined
  const shot=stage.frame?.(t)||stage.shots[0]
  actors.forEach(draw=>draw(t))
  // Actor tracks use metres from the live magistrate's gate.
  const unit=root.scale.x,distance=shot.distance!*unit
  const refAspect=9/16
  camera.fov=camera.aspect<refAspect?2*Math.atan(Math.tan(shot.fov!*rad/2)*refAspect/camera.aspect)/rad:shot.fov!
  camera.near=.1*unit
  camera.far=340*unit
  camera.rotation.set(-shot.pitch*rad,shot.yaw*rad,0,'YXZ')
  root.localToWorld(target.fromArray(shot.at))
  camera.position.set(0,0,distance).applyQuaternion(camera.quaternion).add(target)
  camera.userData.aim=target.toArray()
  camera.userData.focusDistance=distance
  camera.userData.fogNear=distance+12*unit
  camera.userData.fogFar=distance+138*unit
  camera.userData.shot=shot.name
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
 }
}
