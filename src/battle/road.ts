import {meritBonus,stats,ayaId,cost,fighter,type Challenge,type Roster} from './combat.ts'

export const roadCap=(stage:number)=>stage<8?10:stage<=12?15:25
export const roadParty=(stage:number)=>stage<8?[3,ayaId]:stage<12?[3,4,ayaId]:[153,3,4,ayaId]
export const roadLevel=(r:Roster,id:number)=>id===153?r.road?.hunter??1:id===ayaId?r.road?.aya??1:r.levels[id]
export function prepareRoad(r:Roster,stage:number,reset=false){
 const allowed=roadParty(stage)
 const prev=reset?[]:r.road?.slots??[]
 r.slots=[-1,-1,-1,-1,-1].map((_,i)=>allowed.includes(prev[i])&&prev.indexOf(prev[i])===i?prev[i]:-1)
 for(const id of allowed){
  if(r.slots.includes(id)||(id===4&&stage===8||id===153&&stage===12)&&!reset&&!r.wins.includes(stage))continue
  const order=id===153?[4,2,3,0,1]:id===ayaId?[3,2,4,0,1]:[0,1,3,2,4]
  r.slots[order.find(i=>r.slots[i]<0)!]=id
 }
 r.road={...r.road,slots:r.slots,aya:r.road?.aya??1,hunter:r.road?.hunter??1}
 return r
}
export const roadSave=(r:Roster)=>({...r,road:{...r.road,slots:r.slots,aya:r.road?.aya??1,hunter:r.road?.hunter??1},slots:r.slots.map(id=>id>=100?-1:id)})
export function roadLesson(r:Roster,o:Challenge){
 const id=o.stage===4||o.stage===6?3:ayaId
 const goal=[5,6,8,10][o.stage-4]
 if(!goal||roadLevel(r,id)>=goal)return
 let tuition=0
 for(let n=roadLevel(r,id);n<goal;n++)tuition+=cost(n)
 return {id,level:goal,tuition,subsidy:Math.max(0,tuition-r.experience)}
}
export function roadTrain(r:Roster,o:Challenge,id:number){
 const lv=roadLevel(r,id),required=roadLesson(r,o)
 if(!roadParty(o.stage).includes(id)||!r.road||lv>=roadCap(o.stage)||required&&id!==required.id)return false
 const price=cost(lv)
 if(r.experience<price&&(!required||id!==required.id))return false
 r.experience=Math.max(0,r.experience-price)
 if(id===153)r.road.hunter=lv+1
 else if(id===ayaId)r.road.aya++
 else r.levels[id]++
 return true
}
export function roadLabels(r:Roster,o:Challenge,id:number){
 const lv=roadLevel(r,id),h=fighter(o,id)
 const m=1+(lv-1)*.095+Math.max(0,Math.min(480,o.force-70))*.001
 const base=id<100?stats(r,id,o.force):{hp:h.hp*m,attack:h.attack*m}
 const bonus=meritBonus(r,id)
 return {lv,h,hp:Math.round(base.hp*bonus*(id===3?1.62:1)),atk:Math.round(base.attack*bonus)}
}
export function promote(r:Roster,id:number){
 const road=r.road
 if(!road||!roadParty(13).includes(id))return false
 const marks=road.marks??={},shards=road.shards??={},n=marks[id]??0
 const cost=2+Math.floor(n/6)
 if(n>=30||(shards[id]??0)<cost)return false
 shards[id]-=cost;marks[id]=n+1
 return true
}
