import * as T from 'three'
import {clamp,ease} from './joinery'
import {path,type Key} from './procession'
import {durations,stride} from '../../../art/kagehisa-block/motion/motion.js'

export function shortestAngle(from:number,to:number){
 return Math.atan2(Math.sin(to-from),Math.cos(to-from))
}

export function lerpAngle(from:number,to:number,u:number){
 return from+shortestAngle(from,to)*clamp(u)
}

// Integrate gait cycles segment-by-segment along a polyline so a change in
// speed or walk<->run transition never rescales all elapsed scene time.
export function strideClock(keys:Key[],t:number,runThreshold=2.2){
 let cycles=0,travel=0
 for(let i=1;i<keys.length;i++){
  const [a,x,z]=keys[i-1],[b,u,v]=keys[i]
  if(b<=a||t<=a)continue
  const dist=Math.hypot(u-x,v-z)
  if(dist<=1e-5)continue
  const speed=dist/(b-a)
  if(speed<=.05)continue
  const step=dist*clamp((t-a)/(b-a))
  travel+=step
  cycles+=step/(speed>runThreshold?stride.run:stride.walk)
 }
 return {cycles,travel}
}

interface SegInfo{a:number,b:number,speed:number,yaw:number,moving:boolean}

function segments(keys:Key[]):SegInfo[]{
 const out:SegInfo[]=[]
 for(let i=1;i<keys.length;i++){
  const [a,x,z]=keys[i-1],[b,u,v]=keys[i]
  const dt=b-a,dist=Math.hypot(u-x,v-z)
  const speed=dt>1e-6?dist/dt:0
  out.push({a,b,speed,yaw:dist>1e-5?Math.atan2(u-x,v-z):0,moving:speed>.05})
 }
 return out
}

export function smoothHeading(keys:Key[],t:number,facing=0,window=.32){
 const firstT=keys[0][0],lastT=keys[keys.length-1][0]
 const a=Math.max(firstT,t-window*.5),b=Math.min(lastT,Math.max(a+.04,t+window*.5))
 if(b<=a+1e-4||t>=lastT)return facing
 const [x,z]=path(keys,a,false),[u,v]=path(keys,b,false)
 const dist=Math.hypot(u-x,v-z)
 if(dist/(b-a)<=.05)return facing
 const heading=Math.atan2(u-x,v-z)
 if(t>lastT-window*.5)return lerpAngle(heading,facing,ease(lastT-window*.5,lastT,t))
 return heading
}

// Evaluate position, smoothly blended heading, and distance-locked gait clock.
export function walkSmooth(
 g:T.Group,
 keys:Key[],
 t:number,
 y=.077,
 facing=0,
 opts?:{runThreshold?:number,turnWindow?:number,startFacing?:number}
){
 const runThreshold=opts?.runThreshold??2.2
 const turnWindow=opts?.turnWindow??.24
 const [x,z]=path(keys,t,false)
 g.position.set(x,y,z)

 const segs=segments(keys)
 const firstT=keys[0][0],lastT=keys[keys.length-1][0]
 let idx=0
 while(idx<segs.length-1&&segs[idx].b<=t)idx++
 const cur=segs[idx]
 const inRange=t>=firstT&&t<=lastT
 const speed=inRange&&cur?cur.speed:0
 const moving=speed>.05

 // Determine smoothly blended yaw across corners and start/stop boundaries.
 let yaw=facing
 if(!inRange){
  if(t<firstT){
   yaw=opts?.startFacing??facing
  }else{
   let lastMoving:SegInfo|undefined
   for(let k=segs.length-1;k>=0;k--)if(segs[k].moving){lastMoving=segs[k];break}
   yaw=lastMoving?lerpAngle(lastMoving.yaw,facing,ease(lastMoving.b,lastMoving.b+.3,t)):facing
  }
 }else if(moving){
  yaw=cur.yaw
  const half=turnWindow*.5
  const prev=segs[idx-1],next=segs[idx+1]
  // Blend out of previous heading across the start of this segment.
  if(t-cur.a<half){
   let hadPrevMove=false
   for(let k=idx-1;k>=0;k--)if(segs[k].moving){hadPrevMove=true;break}
   const fromYaw=prev?.moving?prev.yaw:(hadPrevMove?facing:(opts?.startFacing??cur.yaw))
   const u=clamp(.5+(t-cur.a)/turnWindow)
   yaw=lerpAngle(fromYaw,cur.yaw,u*u*(3-2*u))
  }
  // Blend toward next heading across the end of this segment.
  if(cur.b-t<half&&next){
   const toYaw=next.moving?next.yaw:facing
   const u=clamp(.5-(cur.b-t)/turnWindow)
   yaw=lerpAngle(yaw,toYaw,u*u*(3-2*u))
  }
 }else{
  // Stationary segment between waypoints: ease smoothly from previous heading into facing.
  let prevMoving:SegInfo|undefined
  for(let k=idx-1;k>=0;k--)if(segs[k].moving){prevMoving=segs[k];break}
  const segSpan=Math.max(.02,cur.b-cur.a)
  const settle=Math.min(turnWindow*.5,segSpan*.5)
  if(prevMoving){
   const u=clamp(.5+(t-prevMoving.b)/(2*settle))
   yaw=lerpAngle(prevMoving.yaw,facing,u*u*(3-2*u))
  }else{
   yaw=opts?.startFacing??facing
  }
  // Anticipate next moving segment just before stepping off so yaw(cur.b-) === yaw(cur.b+).
  const next=segs[idx+1]
  const lead=Math.min(turnWindow*.5,segSpan*.5)
  if(next?.moving&&cur.b-t<lead){
   const u=ease(cur.b-lead,cur.b,t)
   yaw=lerpAngle(yaw,next.yaw,u*.5)
  }
 }

 g.rotation.y=yaw
 const clip=speed>runThreshold?'run':moving?'walk':'idle'
 g.userData.motion=clip
 g.userData.rate=1
 // Ease out the arm swing during a short shuffle or a stop. The legs
 // still follow the entire trajectory, including the last few centimetres.
 g.userData.armSwing=clip==='walk'?ease(.08,1,speed)
  *(segs[idx-1]?.moving?1:ease(cur.a,cur.a+.16,t))
  *(segs[idx+1]?.moving?1:ease(0,.16,cur.b-t)):1
 const {cycles}=strideClock(keys,t,runThreshold)
 g.userData.clock=clip==='run'?cycles*durations.run:clip==='walk'?cycles*durations.walk:undefined
 // Keep Person.pose travel / stride[clip] equal to the continuous cycle count.
 g.userData.travel=clip==='run'?cycles*stride.run:clip==='walk'?cycles*stride.walk:undefined
 return speed
}
