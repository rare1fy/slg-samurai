import type {Point} from './design.ts'
import type {State} from './game.ts'
import {current} from './landRoute.ts'

export const dojoDoor:Point=[0,3]
export const dojoRack:Point=[1.65,-.9]
export const dojoPads:Point[]=[[-1.65,-.9],[0,-3.1],[-4.75,-.9]]
export const dojoEntry:Point=[2.28,5.28]
export const dojoOpen=(s:State,i:number)=>i===0?!!s.land?.done.includes(112):
 !!s.land?.trained[i]||current(s)?.id===(i===1?306:307)

export function walkDojo(p:Point,dx:number,dz:number,s:State){
 const open=dojoOpen(s,0),rear=dojoOpen(s,1),west=dojoOpen(s,2)
 const can=(x:number,z:number)=>{
  if(z>=2.27)return x>=-3.75&&x<=4.5&&z<=5.42
  if(!open||z>1.42&&Math.abs(x)>1.16)return false
  if(x>3.5||x< -8.58||z< -7.24)return false
  if(!rear&&z< -3.37||!west&&x< -5.02)return false
  // Leave space for a guard at the long side of each bench and at the rack.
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
