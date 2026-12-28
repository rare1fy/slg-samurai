import {distance,type Point} from './design.ts'
import type {State} from './game.ts'

const ease=(t:number)=>t*t*(3-2*t)
const position=(s:State)=>s.scene==='prison'?s.pos:s.wingPos

// A task press previews one waypoint, without moving the character or
// affecting payment and interaction timers. Both points are in world space.
export function questPan(s:State,focus:Point,at:Point){
 const {scene,step,leg}=s,cursor=s.land?.cursor
 const home:Point=[...position(s)],from:Point=[...focus],target:Point=[...at]
 let time=0
 return (state:State,dt:number,follow:Point):Point|undefined=>{
  if(s!==state||s.scene!==scene||s.step!==step||s.leg!==leg||s.land?.cursor!==cursor||
   s.dialogue||s.incident||s.office||distance(position(s),home)>.04)return
  time+=dt
  const travel=.45,hold=.85
  if(time>=travel*2+hold)return
  const incoming=time<travel
  const base=incoming?from:follow
  const weight=incoming?ease(time/travel):1-ease(Math.max(0,(time-travel-hold)/travel))
  return [base[0]+(target[0]-base[0])*weight,base[1]+(target[1]-base[1])*weight]
 }
}
