import {heroes,type Roster} from './battle/combat.ts'
import {buildings} from './campaign.ts'
import {keys,lots,sites,type Point} from './design.ts'
import {marches,names,squadLimit,squads,tactics,type State} from './game.ts'
import {beats,halls,mainQuestCount} from './land.ts'
import {wingIds} from './wings.ts'

export const autoSlot=(demo:boolean)=>demo?'akamatsu-demo-v2':'akamatsu-story-v2'
export const battleSlot=(demo=false)=>'akamatsu-battle-'+(demo?'demo':'story')+'-v1'
const manualSlot=(demo:boolean)=>'akamatsu-manual-'+(demo?'demo':'story')+'-v1'

type Snapshot={version:1,state:State,battle:Roster|null,presented:number}
export type ManualSave=Snapshot|'empty'|'invalid'|'unavailable'

export function validRoster(r:Roster|null):r is Roster{
 return !!r&&[r.levels,r.stars,r.slots,r.wins].every(Array.isArray)&&
  r.levels.length===heroes.length&&r.stars.length===heroes.length&&
  [...r.levels,...r.stars,r.experience,r.seals].every(Number.isSafeInteger)&&
  (r.xpClaims===undefined||Array.isArray(r.xpClaims))
}

function validExpeditions(s:State){
 const formation=(n:number)=>Number.isInteger(n)&&n>=0&&n<tactics.length
 const validSite=(k:keyof typeof sites)=>keys(sites).includes(k)
 if(!formation(s.formation)||!s.owned.every(validSite)||new Set(s.owned).size!==s.owned.length)return false
 if(s.squads!==undefined&&(!Array.isArray(s.squads)||s.squads.length>squadLimit||
     !s.squads.every((q,i)=>q?.slot===i+1&&formation(q.formation))))return false
 if(s.otherMarches!==undefined&&(!Array.isArray(s.otherMarches)||s.otherMarches.length>=squadLimit||
     (s.otherMarches.length>0&&!s.march)))return false
 const roster=squads(s),active=marches(s)
 if(s.selectedSquad!==undefined&&!roster.some(q=>q.slot===s.selectedSquad))return false
 return active.every(m=>m&&validSite(m.site)&&roster.some(q=>q.slot===(m.slot??1))&&
  [m.time,m.left,m.force].every(Number.isFinite)&&m.time>0&&m.left>0&&m.left<=m.time&&m.force>=0&&
  (m.load===undefined?!s.owned.includes(m.site):s.owned.includes(m.site)&&Number.isSafeInteger(m.load)&&m.load>0))&&
  new Set(active.map(m=>m.slot??1)).size===active.length&&new Set(active.map(m=>m.site)).size===active.length
}

// Only snapshots made from the playable HUD can be restored. Never let a
// broken manual save fall through to the automatic loader's new-game fallback.
function validState(s:State){
 const point=(p:Point)=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)
 const c=s.campaign,l=s.land
 return s.version===2&&Number.isSafeInteger(s.saved)&&s.saved>0&&
  Number.isInteger(s.step)&&s.step>=0&&s.step<=mainQuestCount&&
  !s.dialogue&&!s.incident&&['prison','city','world','wing','room'].includes(s.scene)&&
  point(s.pos)&&point(s.wingPos)&&point(c.party)&&
  [s.clock,s.energy,s.progress,s.leg,s.duty].every(Number.isFinite)&&
  keys(names).every(k=>Number.isFinite(s.stock[k]))&&keys(lots).every(k=>Number.isFinite(s.levels[k]))&&
  [s.owned,s.seen,s.log,s.sentence,s.service,c.won,c.workers,c.fixed,s.wings.events].every(Array.isArray)&&
  (c.ready===undefined||Array.isArray(c.ready)&&c.ready.every(i=>Number.isInteger(i)&&!!buildings[i]))&&
  !!s.deposit?.paid&&!!s.assigned&&!!s.stockpile&&!!c.levels&&!!c.stored&&
  wingIds.every(k=>Array.isArray(s.wings.rooms[k].services))&&
  (!s.order||keys(lots).includes(s.order.lot))&&validExpeditions(s)&&
  (s.scene!=='room'||!!l)&&(!l||keys(halls).includes(l.hall)&&(!l.active||!!beats[l.cursor])&&
   [l.done,l.opened,l.seconds,l.members,l.prisoners,l.seals,l.bounties,l.rewards,l.trained,l.camp].every(Array.isArray)&&
   (l.xpPaid===undefined||Array.isArray(l.xpPaid))&&(l.xpDue===undefined||Array.isArray(l.xpDue)))
}

export function readManual(demo:boolean):ManualSave{
 let raw:string|null
 try{raw=localStorage.getItem(manualSlot(demo))}catch{return 'unavailable'}
 if(raw===null)return 'empty'
 try{
  const data=JSON.parse(raw) as Snapshot
  if(data.version===1&&validState(data.state)&&(data.battle===null||validRoster(data.battle)))return data
 }catch{/* Keep unreadable data until the player explicitly overwrites it. */}
 return 'invalid'
}

export function saveManual(demo:boolean,s:State,presented:number){
 try{
  const raw=localStorage.getItem(battleSlot(demo))
  const battle=raw===null?null:JSON.parse(raw) as Roster
  const data:Snapshot={version:1,state:{...s,saved:Date.now()},battle,presented}
  if(!validState(data.state)||battle!==null&&!validRoster(battle))return false
  localStorage.setItem(manualSlot(demo),JSON.stringify(data))
  return true
 }catch{return false}
}

// The two existing autosave keys must agree before swapping the live state.
// A failed setItem leaves its old value intact, so only undo the first write.
export function replaceProgress(demo:boolean,state:State,battle:Roster|null){
 const key=battleSlot(demo)
 const writeBattle=(raw:string|null)=>raw===null?localStorage.removeItem(key):localStorage.setItem(key,raw)
 try{
  const previous=localStorage.getItem(key)
  state.saved=Date.now()
  writeBattle(battle===null?null:JSON.stringify(battle))
  try{localStorage.setItem(autoSlot(demo),JSON.stringify(state))}
  catch{writeBattle(previous);return false}
  return true
 }catch{return false}
}
