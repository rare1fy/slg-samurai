import {meritBonus,ayaId,cost,fighter,heroes,formationBuff,roadMerit,techniqueBonus,type Challenge,type FormationBuff,type Roster} from './combat.ts'
import {attributes,init,roadRating,specialFactor,traveller} from '../../art/edo-ui/runtime/progression.mjs'

export const roadCap=(stage:number)=>stage<8?10:stage<=12?15:25
export const roadLevelCap=(o:Challenge)=>o.levelCap??roadCap(o.stage)
export const roadParty=(stage:number)=>stage<8?[3,ayaId]:stage<12?[3,4,ayaId]:[153,3,4,ayaId]
export const roadLevel=(r:Roster,id:number)=>id===153?r.road?.hunter??1:id===ayaId?r.road?.aya??1:r.levels[id]
export function prepareRoad(r:Roster,stage:number,reset=false){
 const allowed=roadParty(stage)
 const prev=reset?[]:r.road?.slots??[]
 r.slots=[-1,-1,-1,-1,-1].map((_,i)=>allowed.includes(prev[i])&&prev.indexOf(prev[i])===i?prev[i]:-1)
 for(const id of allowed){
  if(r.slots.includes(id)||(id===4&&stage===8||id===153&&stage===12)&&!reset&&!r.wins.includes(stage))continue
  // The roadside party opens on the left. Aya moves to the centre only
  // via a player's drag, or when a fresh three/four-person team is arranged.
  const order=id===153||id===ayaId&&stage<8?[2,3,4,0,1]:id===ayaId?[3,2,4,0,1]:[0,1,3,2,4]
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
 if(!roadParty(o.stage).includes(id)||!r.road||lv>=roadLevelCap(o)||required&&id!==required.id)return false
 const price=cost(lv)
 if(r.experience<price&&(!required||id!==required.id))return false
 r.experience=Math.max(0,r.experience-price)
 if(id===153)r.road.hunter=lv+1
 else if(id===ayaId)r.road.aya++
 else r.levels[id]++
 return true
}
export const roadSkillLevel=10,roadSkillBooks=100,roadSkillSteps=9
export function canLearnRoad(r:Roster,id:number,books:number){
 return !!r.road&&roadParty(13).includes(id)&&roadLevel(r,id)>=roadSkillLevel&&roadMerit(r,id)>=6&&
  (r.road.technique?.[id]??0)<roadSkillSteps&&books>=roadSkillBooks
}
export function learnRoad(r:Roster&{books:number},id:number){
 if(!r.road||!canLearnRoad(r,id,r.books))return false
 const skill=r.road.technique??={}
 skill[id]=(skill[id]??0)+1
 r.books-=roadSkillBooks
 return true
}

// Pre-skill retainers (Lv.1-9) open around ~1.7K total before unlocking
// their Lv.10 battle art (~9K for a Lv.10 trio), then merge into the
// existing Lv.13+ curve so Area 3 entry and later stages stay unchanged.
const roadTier=(level:number)=>level<roadSkillLevel
 ?([.58,.562,.545,.53,.516,.503,.491,.48,.47][Math.max(0,level-1)]??.47)
 :level<13?[1.09,1.06,1.03][level-roadSkillLevel]:1

// The city snapshot is indexed by permanent hero. On the road Shigenobu
// wields a sword, while the two additional archers have no city roster row.
// Select class research by their actual role, independently of the slot.
function roadBase(r:Roster,o:Challenge,id:number,buff:FormationBuff,h:ReturnType<typeof fighter>){
 const hpMul=1+buff.hpPct/100,atkMul=1+buff.atkPct/100,tier=roadTier(roadLevel(r,id))
 const match=heroes[id]?.front===h.front?id:heroes.findIndex(unit=>unit.front===h.front&&unit.role!=='elder')
 const research=o.study?.[match]
 if(!heroes[id]){
  const factor=1+(roadLevel(r,id)-1)*.095+Math.max(0,Math.min(480,o.force-70))*.001
  const base=traveller(h,factor,hpMul,atkMul,research)
  return tier===1?base:{...base,hp:Math.round(base.hp*tier),attack:Math.round(base.attack*tier)}
 }
 // Old saves and stand-alone campaign simulations may lack growth arrays.
 // Initialise a copy so a preview cannot mutate the player's inventory.
 const data='growthVersion' in r&&r.growthVersion===1?r:init({...r})
 const base=attributes(data,id,o.force,heroes[id],research)
 return {...base,hp:Math.round(base.hp*hpMul*(id===3?1.62:1)*tier),attack:Math.round(base.attack*atkMul*tier)}
}
// Round once for formation, then again for merit, exactly as at spawn.
export function roadCombatant(r:Roster,o:Challenge,id:number,buff:FormationBuff){
 const h=fighter(o,id),base=roadBase(r,o,id,buff,h),bonus=meritBonus(r,id),level=roadLevel(r,id)
 return {...h,...base,hp:Math.round(base.hp*bonus),attack:Math.round(base.attack*bonus),
  level,abilityReady:level>=roadSkillLevel,technique:techniqueBonus(r,id)}
}
export function roadLabels(r:Roster,o:Challenge,id:number){
 const lineup=r.road?.slots??r.slots,slot=lineup.indexOf(id)
 const unit=roadCombatant(r,o,id,formationBuff(slot<0?[]:lineup))
 return {lv:roadLevel(r,id),h:unit,hp:unit.hp,atk:unit.attack,slot,power:roadRating(unit),special:specialFactor(unit)}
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
