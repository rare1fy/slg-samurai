import {along,posts,type Point} from './design.ts'
import type {State} from './game.ts'

// The scene uses our own room dimensions. Stops sit either side of the
// writing desk so neither actor walks through it on the return leg.
const door=posts.office.gate,front=posts.office.at
const chair:Point=[13.453,21.939],side:Point=[14.94,19.46],around:Point=[14.94,21.26]
const sideCell:Point=[16.68,19.65],cellDoor:Point=[15.54,19.46]
const exit:Point=[13.58,16.12],pickup:Point=[14.88,19.46]
const officer:Point[]=[front,[11.92,19.46],[11.92,21.65],chair]
const handback:Point[]=[chair,around,side,front,door,exit]
const leadOut:Point[]=[sideCell,cellDoor,pickup,front,door]
const clamp=(t:number)=>Math.max(0,Math.min(1,t))
export const seatedAt=4.67,backAt=2.84
export function officePose(a:NonNullable<State['office']>){
 const t=a.time
 if(a.returning){
  const stand=clamp(t/.5)
  return {
   player:along(handback,clamp((t-.5)/(backAt-.5))),
   prisoner:along(leadOut,clamp((t-1.6)/(backAt-1.6))),
   seated:1-stand
  }
 }
 // Enter through the open lintel before turning toward the side cell.
 const route:Point[]=a.from[1]>16.83?[a.from,door,front]:[a.from,[door[0],a.from[1]],door,front]
 const tail:Point=a.from[1]>16.83?exit:[a.from[0]-1.5,a.from[1]]
 const prisoner=along([tail,...route,cellDoor,sideCell],clamp((t-.45)/2.95))
 const player=t<1.38?along(route,t/1.38):along(officer,clamp((t-1.38)/2.2))
 return {player,prisoner,seated:clamp((t-4.18)/.42)}
}
