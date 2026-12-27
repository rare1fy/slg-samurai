import {fx,type FxName} from './foley.ts'
import {dojoHits,dojoDrillTime} from './dojo.ts'
import type {Lot,Post} from './design.ts'
import type {State} from './game.ts'
import type {WingTask} from './wings.ts'

const material={coin:'coins',food:'grain',wood:'plank',iron:'iron'} as const
export function transfer(item:keyof typeof material,incoming=false){
 if(incoming)fx(item==='coin'?'collect':material[item],.31)
 else fx(material[item],item==='food'?.13:.17,155)
}

// Markers use actual progress. Walking away, pausing or switching scenes
// leaves no timers behind. A late frame plays only the most recent milestone.
type Mark=readonly [number,FxName]
function crossing(before:number,after:number,marks:readonly Mark[]){
 for(let i=marks.length-1;i>=0;i--){
  const [at,name]=marks[i]
  if(before<at&&after>=at){fx(name,.235);return}
 }
}
const build:Record<Lot,Mark[]>={
 mill:[[0,'saw'],[.4,'plank'],[.59,'hammer'],[.77,'hammer']],
 farm:[[0,'stone'],[.4,'water'],[.74,'grain']],
 castle:[[0,'stone'],[.35,'plank'],[.56,'hammer'],[.69,'hammer'],[.84,'iron']],
 prison:[[0,'plank'],[.36,'saw'],[.64,'hammer'],[.78,'bolt']],
 house:[[0,'saw'],[.4,'plank'],[.59,'hammer'],[.77,'hammer']]
}
export function breakGround(lot:Lot){
 // A long first frame can span several milestones. Play the first tool
 // immediately on accepting the order, even on a slow device.
 fx(build[lot][0][1])
}
export function construction(s:State,order:NonNullable<State['order']>,before:number){
 if(s.scene!=='city'||s.dialogue||s.incident||before===order.left)return
 crossing(1-before/order.time,1-order.left/order.time,build[order.lot])
}
export function postWork(p:Post,step:number,from:number,to:number){
 if(step===15)crossing(from,to,[[.05,'water'],[.62,'hammer']])
 else if(p==='record')crossing(from,to,[[.06,'cloth'],[.33,'splash'],[.72,'brush']])
 else if(p==='exit'||p.startsWith('court'))crossing(from,to,[[.08,'page'],[.52,'brush']])
 else if(p==='lever')crossing(from,to,[[.26,'crank']])
}
const serve={
 clinic:['cloth','heal'],dojo:['slash','block'],range:['bow','arrowHit'],stable:['rope','plank']
} as const
export function wingWork(q:WingTask,from:number,to:number){
 if(q.kind==='build')crossing(from,to,[[.15,'plank'],[.46,'hammer'],[.71,'hammer']])
 else if(q.kind==='serve')crossing(from,to,[[q.wing==='range'?.8:.4,serve[q.wing][0]]])
}
export function wingDone(q:WingTask){
 const end={build:'buildDone',hire:'recruit',promote:'seal',inspect:'page',chase:'rope',
  redeem:'chest',serve:serve[q.wing][1],battle:'battleStart'} as const
 fx(end[q.kind])
}
const takeStraw:Mark[]=[[.09,'cloth'],[.59,'grain']]
const cutStraw:Mark[]=[[.063,'plank'],...dojoHits.map((hit):Mark=>[(hit-.055)/dojoDrillTime,'slash'])]
export function roomWork(hall:string,from:number,to:number,collectingStraw=false){
 if(hall==='clinic')crossing(from,to,[[.2,'cloth']])
 if(hall==='dojo')crossing(from,to,collectingStraw?takeStraw:cutStraw)
 if(hall==='office')crossing(from,to,[[.12,'page'],[.36,'brush'],[.68,'brush']])
}
