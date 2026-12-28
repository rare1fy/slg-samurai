import {roster} from '../art/edo-cast/roster.js'

// Board order is part of the scripted camera sequence. The roster owns names
// and titles for the same actors in battle, in the hearing and on the road.
function record(actor:number,place:string,area:number,target:string,stamp='归案'){
 const {fullName:name,job:role}=roster.get(String(actor))!
 return {actor,role,name,place,area,target,stamp}
}
export const outlaws=[
 record(166,'烽火楼',2,'2-5'),
 record(126,'河畔工地',4,'4-3'),
 record(156,'银川问屋',11,'11-4'),
 record(172,'山砦火场',2,'2-4','击溃'),
 record(174,'刀锻冶坊',3,'3-3','击溃'),
 record(176,'赤松西门',1,'','击溃')
] as const
export const [fortChief,gambler,merchant,,,deputy]=outlaws

export const custodyRegister=[
 {actor:171,where:'奉行所重牢'},
 {actor:133,where:'黑壁狱铁牢'},
 {actor:166,where:'黑壁狱铁牢'},
 {actor:126,where:'黑壁狱重监'},
 {actor:156,where:'黑壁狱押解'}
].map(r=>({...r,name:roster.get(String(r.actor))!.fullName}))

export const grants={
 heir:{deed:'生擒朝仓义胤，守城有功',building:'疗伤所',order:'准设疗伤所，救治伤员'},
 wolf:{deed:'收复烽火楼，擒获'+fortChief.name,building:'武道训练场',order:'准设武道训练场，操练捕吏'}
} as const

export function pursuitNote(caught:number){
 return caught>=outlaws.length?'赤鬼众的关卡都拔了。银川的船，明早就能到赤松。':
  caught>=3?'各处驿站都收到了人相书。余党过不了关所。':
  '看清人相书上的姓名和去处。先查宿场街，再上烽火楼。'
}
