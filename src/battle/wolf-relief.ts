import type {Challenge,Unit} from './combat.ts'

export const arakiId=137
export const wolfRoad=(o:Challenge)=>!!o.road&&o.stage===12&&!o.drill
export const rideIn=7.85,challengeAt=9,breakLine=9.54,takeWolf=10.1
export const araki={
 role:'137',name:'荒木甚内',hp:2460,attack:1840,period:1,front:true
} as const

// Coordinates are in the same logical lanes as the other units. Pass
// between the rear archers, cut the centre, then brake beside the captain.
export function ride(u:Unit,t:number){
 const arriving=u.prevX===undefined
 u.prevX=u.x;u.prevZ=u.z
 if(t<=challengeAt){
  const f=(t-rideIn)/(challengeAt-rideIn)
  u.x=-1.56;u.z=11.65-5.85*f
 }else{
  const f=Math.min(1,(t-challengeAt)/(takeWolf-challengeAt))
  const k=f*(1.39-.39*f)
  u.x=-1.56+3.24*k*k;u.z=5.8-11.6*k
 }
 if(arriving){u.prevX=u.x;u.prevZ=u.z}
 u.angle=Math.atan2(u.x-u.prevX,u.z-u.prevZ)
 u.walking=true
}
