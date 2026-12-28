import {impacts} from './engine/raid-timing.ts'
import type {FxName} from './foley.ts'

type Stroke=readonly [at:number,sound:FxName,gain:number]
// A release and its contact belong to different frames. The last charge
// already has a long blast sample. Do not double that hit with another bomb.
const contacts=['bomb','impact','stone','bomb','plank','hammer'] as const
export const streetBlows=impacts.slice(0,-1).map<Stroke>(({burst},i)=>[burst,contacts[i],i===0?.42:.32]).sort((a,b)=>a[0]-b[0])
export const lastCharge=impacts[impacts.length-1]
export const crossingBlows:Stroke[]=[
 [1,'cloth',.25],[2.43,'spear',.31],[3.1,'plank',.26],
 [6.31,'block',.38],[8.67,'plank',.32],[9.19,'cloth',.22]
]
// engine/rescue.ts starts a new clock on the actual command, after any
// pending speech. The free lock falls separately from the passenger.
export const rescueBlows:Stroke[]=[[.246,'bolt',.43],[.64,'iron',.27],[1.13,'fall',.32]]
export function strokeBetween(marks:readonly Stroke[],before:number,now:number,play:(name:FxName,gain:number)=>void){
 for(const [at,key,volume] of marks)if(before<at&&at<=now)play(key,volume)
}

// The scaffold builder has phase 1 in districts.ts and presses down at
// .42 of the Person work cycle. The assigned miner uses trades.ts instead.
export function mineBlow(building:boolean,clock:number,dt:number){
 const phase=building?(clock+1)*1.08-.42:clock/1.35-.7
 return Math.floor(phase)>Math.floor(phase-(building?dt*1.08:dt/1.35))
}
