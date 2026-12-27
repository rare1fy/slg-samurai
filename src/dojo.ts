import type {Point} from './design.ts'
import type {State} from './game.ts'
import {current} from './landRoute.ts'

// The rack fills first. A short carrying animation follows. At the other
// end the practice circle only starts after the three targets are in place.
export const dojoRackFill=.9,dojoTakeTime=dojoRackFill+.62
export const dojoSetTime=.8,dojoPractice=8,dojoDrillTime=dojoSetTime+dojoPractice
export const dojoChangeTime=2.72
export const dojoChangeAge=(s:State)=>s.clock-(s.land?.dojoChangeAt??-Infinity)
// Pose keys are on the sword clip's local clock. Preserve the actual blade
// speed through contact, spending the remaining time on guard and recovery.
export const dojoCuts=[1.23,2.02,2.81] as const
export const dojoHits=dojoCuts.map((_,i)=>dojoSetTime+(i+.5)*dojoPractice/3)
export function bladeTime(work:number){
 if(work<=dojoSetTime)return work
 const half=dojoPractice/6
 const i=Math.min(2,Math.floor((work-dojoSetTime)/(2*half)))
 const age=Math.max(-half,Math.min(half,work-dojoHits[i]))
 if(age<-.22)return dojoCuts[i]-.22+(age+.22)*.175/(half-.22)
 if(age>.15)return dojoCuts[i]+.15+(age-.15)*.245/(half-.15)
 return dojoCuts[i]+age
}
export const dojoDoor:Point=[0,3]
export const dojoRack:Point=[1.65,-.9]
export const dojoPads:Point[]=[[-1.65,-.9],[0,-3.1],[-4.75,-.9]]
export const dojoEntry:Point=[14.603,24.67]
// Walk through the open entrance, along the two desks, then turn toward
// the north wall. Keep the route and collision bounds on the same aisle.
export const dojoAisle:Point=[5.04,4.54]
export const dojoOpen=(s:State,i:number)=>i===0?!!s.land?.done.includes(112):
 !!s.land?.trained[i]||current(s)?.id===(i===1?306:307)

export function walkDojo(p:Point,dx:number,dz:number,s:State){
 const open=dojoOpen(s,0),rear=dojoOpen(s,1),west=dojoOpen(s,2)
 const can=(x:number,z:number)=>{
  if(z>17.88)return false
  if(z>=15.72)return x>=1.45&&x<=8.18
  if(z>=13.32)return Math.abs(x-dojoAisle[0])<1.19
  if(z>5.54)return x>=4.67&&x<=8.18
  if(z>=2.27)return x>=-3.75&&x<=8.18
  if(!open||z>1.42&&Math.abs(x)>1.16)return false
  if(x>3.5||x< -8.58||z< -7.24)return false
  if(!rear&&z< -3.37||!west&&x< -5.02)return false
  // Leave space for a guard beside each cutting stand and at the rack.
  if(z< -1.64&&z> -3.18&&x>.34&&x<2.97)return false
  if(Math.abs(z+.9)<1.75&&(Math.abs(x+3.13)<1.13||Math.abs(x+6.45)<1.13))return false
  return !(z< -3.95&&Math.abs(x)<1.14)
 }
 // Earlier saves put the trainees at either end of a single long hall.
 if(!can(...p)){
  const at=!open?dojoDoor:p[0]<-5?dojoPads[0]:p[0]>4.5?dojoPads[2]:dojoRack
  p[0]=at[0];p[1]=at[1]
 }
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.06))
 for(let i=0;i<n;i++){
  if(can(p[0]+dx/n,p[1]))p[0]+=dx/n
  if(can(p[0],p[1]+dz/n))p[1]+=dz/n
 }
}
