import {buildings,districtAt} from './campaign.ts'
import {keys,lots,type Lot,type Point} from './design.ts'
import {free,task,homeHandoff,maxLotLevel,type State} from './game.ts'
import {current} from './land.ts'

type Action={act:string,label:string,icon:string,order?:number}
type Plate={at:Point,level:number}
export type BuildingMenu=Plate&{name:string,actions:Action[],timer?:{left:number,time:number},nearby?:Plate[]}
const command=(act:string,label:string,icon:string,order?:number):Action=>({act,label,icon,order})
const enter=command('prison','进入','clinic',39)
const roster=command('职人名册','名册','ronin',42)
const dispatch=(act:string)=>command(act,'派工','ronin',38)
const works=(act:string,level:number,repair=false)=>command(act,level?'升级':repair?'修复':'建造','build',level?2:undefined)

// BuildingCatalog orders are filtered before a slot is assigned. Initial
// construction, resource bubbles and story encounters have no upgrade order.
export function buildingMenu(s:State,id:string):BuildingMenu|null{
 if(s.scene!=='city'||s.campaign.moving)return null
 const menu=resolveMenu(s,id)
 if(!menu||!free(s))return menu
 // A castle prerequisite can still be visited. Only suppress the upgrade
 // action at the absolute cap. A solitary landmark keeps its read-only sheet.
 const cap=maxLotLevel(id.startsWith('l-')?id.slice(2) as Lot:'castle')
 if(menu.level>=cap){
  menu.actions=menu.actions.filter(a=>a.order!==2)
  if(!menu.actions.length)menu.actions.push(command(id,'详情','book'))
 }
 // The menu hides the interactive map. Keep just the other buildings' small
 // level boards, without a second set of buttons or any floating names.
 const nearby:Plate[]=[]
 for(const k of keys(lots)){
  if(k!=='prison'&&lots[k].at!==menu.at&&s.levels[k]&&s.order?.lot!==k)
   nearby.push({at:lots[k].at,level:s.levels[k]})
 }
 const c=s.campaign
 buildings.forEach(({area},i)=>{
  const at=districtAt(s,i)
  if(at!==menu.at&&area<=c.cleared&&c.levels[i]&&!c.ready?.includes(i))
   nearby.push({at,level:c.levels[i]})
 })
 return {...menu,nearby}
}
function resolveMenu(s:State,id:string):BuildingMenu|null{
 const beat=current(s)
 if(id.startsWith('l-')){
  const k=id.slice(2) as Lot
  // The gate is still used for escort shots and the legacy income level.
  // It is not a second HQ on the city map.
  if(!Object.prototype.hasOwnProperty.call(lots,k)||k==='prison')return null
  const level=s.levels[k],site=lots[k]
  const menu=(...actions:Action[])=>({...site,level,actions})
  const upgrade=works(id,level)
  if(homeHandoff(s))return null
  if(s.order?.lot===k){
  if(!s.order.left)return null
  if(!free(s))return {...menu(command(id,'施工中','time')),timer:s.order}
  const detail=command(id,'详情','detail'),speed=command('加速-'+k,'加速','speed')
  if(k==='castle'&&beat?.id===117)return {...menu(speed),timer:s.order}
  const actions=k==='castle'?[detail,command('防护罩','防护罩','shield'),speed,
   command('装扮','装扮','paint'),command('职人名册','职人','ronin')]:[detail,speed]
  return {...menu(...actions),timer:s.order}
 }
  if(!free(s)){
   const q=task(s)
   if(q.where!==k)return null
   switch(q.action){
    case 'defend':return null
    case 'collect':return null
    case 'assign':return menu(dispatch('staff-'+k))
    case 'build':case 'upgrade':return menu(upgrade)
    default:return null
   }
  }
  if(beat?.lot===k){
   if(beat.kind==='upgrade'&&beat.id!==117)return menu(upgrade)
   if(beat.kind==='second')return menu(dispatch('staff-'+k))
  }
  if(!level)return menu(upgrade)
  if(k==='castle'){
   // 11904800 requires quest 14246057 claimed. Story completion and
   // payout are atomic here. Older sandbox saves have no quest ledger.
   const unlocked=s.land?s.land.done.includes(57):level>=3
   const staff=dispatch('轮值')
   return unlocked?menu(upgrade,staff,enter):menu(upgrade,staff)
  }
  if(k==='house')return !s.land||s.land.done.includes(48)?menu(upgrade,roster):menu(upgrade)
  return menu(upgrade,dispatch('staff-'+k))
 }
 if(!id.startsWith('b-')||!free(s))return null
 const i=Number(id.slice(2)),b=buildings[i]
 if(!b||b.area>s.campaign.cleared||s.campaign.ready?.includes(i))return null
 const level=s.campaign.levels[i]||0
 const menu=(...actions:Action[])=>({name:b.name,at:districtAt(s,i),level,actions})
 const upgrade=works(id,level,true),staff=dispatch('staff-'+i)
 if(i===21&&beat?.kind==='summon')return menu(command('酒馆','招募','ticket'))
 if(beat?.index===i){
  if(beat.kind==='assign'||beat.kind==='second')return menu(staff)
  if(beat.kind==='build')return menu(upgrade)
  if(beat.kind==='camp')return menu(dispatch('奉行令'))
 }
 if(!level)return menu(upgrade)
 switch(b.style){
  case 'clinic':return menu(upgrade,staff,command('伤兵救治','救治','shield'))
  case 'training':case 'barracks':return menu(upgrade,staff,command('士兵训练','训练','sword'))
  case 'alliance':return menu(upgrade,staff,command('同盟科技','科技','book'))
  case 'camp':return menu(upgrade,staff,command('酒馆','酒馆','tavern'))
  case 'radar':return menu(upgrade,staff,command('瞭望','烽火','radar'))
  // The academy always opens the categories. Only the city queue branches
  // on occupancy, including results waiting to be collected.
  case 'institute':return menu(upgrade,staff,command('tech-list','研习','book'))
 }
 // Only offer functions implemented in this build. District landmarks
 // without a city table ID use the existing repair and worker services.
 switch(b.siteId){
  case 600:return menu(upgrade)
  case 900:return menu(upgrade,staff,command('背包','仓库','bag',40))
  case 1900:case 1904:return menu(upgrade,command('编队','编队','horse',52))
  case 2003:case 2101:case 2102:case 2200:return menu(upgrade)
  default:return menu(upgrade,staff)
 }
}
