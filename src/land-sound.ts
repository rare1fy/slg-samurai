import type {FxName} from './foley.ts'

// Each clock belongs to the visible beat. Player prompts have no continuous
// clock and cannot produce a lock, landing or stamp before the player acts.
type Cue=readonly [number,FxName,number?]
const marks:Record<string,readonly Cue[]>={
 warrant:[[.86,'page',.29]],
 board:[[.055,'bolt',.37],[1.12,'cloth',.34],[1.54,'plank',.37]],
 // The descent in disembark.ts reaches the ground at 69.7% of the shot.
 arrive:[[.08,'bolt',.37],[.697*2.48,'fall',.44],[2.42,'plank',.31]],
 lift:[[.16,'plank',.42]],
 free:[[.08,'bolt',.44],[2.75,'fall',.26]],
 hearing:[[.25,'page',.3]],
 testimony:[[.08,'page',.28]],
 sentence:[[.395,'stampHeavy',.46],[.93,'cloth',.29]],
 reveal:[[.56*3.21,'iron',.45]],
 flow:[[.2,'plank'],[.31,'splash']]
}
// The siege renderer already sounds individual attacks. Give it time to
// decode the next group before their first contact on a streamed build.
const preload:Record<string,readonly FxName[]>={
 alarm:['impact','iron','alert'],
 order:['iron','skillRush'],pursuit:['spear','slash','armorHit','block','impact','crit','bow','arrowHit'],
 halt:['alert'],rice:['fall','katana'],arrest:['assist'],counter:['slash','spear','block','impact','katana','crit'],
 flow:['water']
}
export function prepareLandSound(step:string,next?:string){
 return [...new Set([step,next??''].flatMap(key=>[...marks[key]?.map(c=>c[1])??[],...preload[key]??[]]))]
}
export function landHits(step:string,before:number,age:number,play:(name:FxName,gain?:number)=>void){
 for(const [at,name,gain] of marks[step]??[])if(before<at&&at<=age)play(name,gain)
}

// Wagon wheels are a 4.44 s sample. The road shots last up to 16.05 s.
// The rider and town defenders use the absolute clock of town-defense.ts.
export function landMotion(step:string,t:number,defense?:number){
 const wagon=step==='inbound'||step==='ride'||step==='escape'
 const inRange=(a:number,b:number)=>t>=a&&t<b
 if(step==='alarm')return inRange(.15,.92)||inRange(1.98,3.35)?'foot':'still'
 if(defense!==undefined){
  t=defense
  if(inRange(13.6,18.4)||inRange(22.55,24.18)||inRange(25.85,27.85))return 'rider'
  if(inRange(.31,3.12)||inRange(4.28,8.64)||inRange(10.78,12.54)||inRange(34.96,37.63))return 'foot'
 }
 if(wagon)return 'wagon'
 if(step==='brief'&&inRange(.05,1.46)||step==='warrant'&&inRange(.08,1.19)||
   step==='free'&&inRange(1.46,3.22)||step==='sentence'&&inRange(1.3,2.91)||
   step==='office'&&inRange(.13,1.16))return 'foot'
 return 'still'
}
