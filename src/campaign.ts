import {axis,cityAt,siteAt,siteYaw} from './city-plan.ts'
import {distance,keys,type Point} from './design.ts'
import type {Cost,State} from './game.ts'
import {grantOnce,syncEconomy} from './quest-payout.ts'
import {worker,appointment,type Worker} from './workers.ts'
import {current} from './landRoute.ts'

// One local unit is about three town paces. North is negative Z in this scene.
export const zones:{name:string,at:Point,gate:number}[]=[
 {name:'宿场街',at:[-5,31],gate:3},{name:'烽火台',at:[-5,43],gate:4},
 {name:'刀锻冶坊',at:[-18,43],gate:5},{name:'盟约堂',at:[-18,31],gate:5},
 {name:'足轻营',at:[-32,29],gate:6},{name:'大练兵场',at:[-32,38],gate:6},
 {name:'药师谷',at:[-32,47],gate:7},{name:'牧马原',at:[-32,57],gate:7},
 {name:'河畔草场',at:[-32,66],gate:8},{name:'学问所',at:[-20,66.2],gate:8},
 {name:'银川问屋',at:[-6.8,66.8],gate:8}
]
// Keep this order stable for saves. Inner sites use a plan ID, wards use campaign coordinates.
type Place=[string,string,number,Worker]|[string,string,number,number,Worker,number]
const places:Place[]=[
 ['铁山','iron',300,worker('117')],
 ['铁砂场','iron',301,worker('118')],
 ['铁匠铺','iron',302,worker('109','炉工')],
 ['米仓','warehouse',1800,worker('125')],
 ['木仓','warehouse',900,worker('122')],
 ['铁仓','warehouse',1700,worker('124')],
 ['西门','defense',600,worker('158')],
 ['旅笼','boarding',500,worker('136')],
 ['勘定所','archive',1200,worker('167','勘定役')],
 ['商人町','merchant',2200,worker('144')],
 ['祭场','carnival',2102,worker('101')],
 ['史料馆','museum',2003,worker('134','管事')],
 ['前哨','outpost',2101,worker('140')],
 ['本阵','squad',1900,worker('168')],
 ['二番队','squad',1904,worker('152')],
 ['东制材所','lumber',401,worker('107')],
 ['南制材所','lumber',403,worker('105')],
 ['东林场','lumber',402,worker('103','林工')],
 ['西田','farm',201,worker('111')],
 ['梯田','farm',202,worker('112')],
 ['北田','farm',203,worker('116')],
 ['赤松酒屋','camp',1,36,worker('148','掌柜'),1],
 ['烽火楼','radar',-2,47,worker('157'),2],
 ['刀锻冶','equip',-22,41,worker('175','刀匠'),3],
 ['盟约堂','alliance',-22.2,29.6,worker('170'),4],
 ['足轻长屋','barracks',-28.2,28.6,worker('169'),5],
 ['大练兵场','training',-27,41,worker('154','教头'),6],
 ['药师寮','clinic',-27,47,worker('114','药草师'),7],
 ['御马牧','ranch',-27,56.2,worker('121'),8],
 ['河畔牧场','ranch',-36,66,worker('161','牧人'),9],
 ['学问所','institute',-15,64,worker('130','塾师'),10],
 ['番所','archive',-2,64,worker('151'),11]
]
export const buildings=places.map(place=>{
 if(place.length===4){
  const [name,style,id,staff]=place
  return {name,style,siteId:id,at:siteAt(id),yaw:siteYaw(id),staff,area:0}
 }
 const [name,style,x,z,staff,area]=place
 return {name,style,at:[x,z] as Point,yaw:0,staff,area}
})
export const horseCampAt:Point[]=[[.65,43.4],[.65,39.3]]
export const campGate:Point=[-10,43.2]
export const rescueAt:Point=[-17.8,31.8]
export const districtAt=(s:State,i:number):Point=>(i===13||i===14)&&s.land?.seals.includes(2)?horseCampAt[i-13]:buildings[i].at
export const assistants:Partial<Record<number,Worker>>={0:worker('119'),4:worker('123')}
type Kind='battle'|'boss'|'chest'|'loss'
export type Checkpoint={area:number,at:Point,kind:Kind,label:string,gridId:number,adventure?:number}
type Mark=[number,number,Kind?]
// Order within each district matters. A cache can be collected later.
const paths:Mark[][]=[
 [[-8.4,29.25],[1,30],[-1,34,'chest'],[-4,33],[-8,34,'boss']],
 [[-5,42],[-9,39],[-1,41],[-8,42,'chest'],[-9,46,'boss'],[-4,39,'boss']],
 [[-14.9,42.96],[-21,46],[-15,44],[-16,40,'boss'],[-13,39,'chest']],
 [[-14,33],[-14,29],[-15.4,31.6,'chest'],[-21,34,'boss']],
 [[-27,31],[-30,31],[-33,31],[-33,29,'chest'],[-36,29,'boss']],
 [[-29,36],[-37,36],[-33,38],[-34,41,'chest'],[-36,39,'boss']],
 [[-37,46],[-30,45],[-31,49],[-34,48,'chest'],[-37,48,'boss']],
 [[-37,54],[-34,58],[-33,54],[-37,58,'chest'],[-30,58,'boss']],
 [[-39.2,68.2],[-33,69],[-30,67],[-33,65,'chest'],[-28,65,'boss']],
 [[-21,67],[-17,67],[-22,64],[-23.2,66,'chest'],[-19,64,'boss']],
 [[-9,67],[-6,69],[-7,64],[-5.5,69.2,'chest'],[-3,67,'boss']]
]
// Leave the saved array positions alone. The walk grid also counts entrances,
// exits and non-interactive stops, including the trial between 304 and its chest.
const firstGrid=[2,8,16,22,28,33,38,43,49,54,60]
export const points:Checkpoint[]=paths.flatMap((rows,n)=>{
 let number=n===2?-1:0
 return rows.map(([x,z,kind='battle'],i)=>({area:n+1,at:[x,z] as Point,kind,
  gridId:28330000+firstGrid[n]+i+(n===2&&kind==='chest'?1:0),
  adventure:n<3&&kind!=='chest'?(n+1)*100+i+1:undefined,
  label:kind==='chest'?'宝箱':(n+1)+'-'+(kind==='loss'?0:++number)}))
})
export function newCampaign(){
 return {cleared:0,opened:0,won:[] as number[],fixed:[] as number[],levels:{} as Record<number,number>,
  workers:[] as number[],stored:{} as Record<number,number>,party:cityAt(axis,88.8),
  moving:null as {from:Point,to:Point,time:number,left:number,index:number}|null}
}
export type Campaign=ReturnType<typeof newCampaign>&{waitingWave?:'206'|'302',arrival?:number,ready?:number[]}
const outerPosts=[0,1,3]
const towerPosts=[5,6,7]
export const postsTaken=(c:Campaign,area=1)=>(area===1?outerPosts:towerPosts).filter(i=>c.won.includes(i)).length
// The stage count follows victories, not the direction chosen at the junction.
export const battleStage=(c:Campaign,i:number)=>outerPosts.includes(i)?4+postsTaken(c):towerPosts.includes(i)?8+postsTaken(c,2):3+points.slice(0,i+1).filter(p=>p.kind!=='chest').length
export const nextPoint=(c:Campaign)=>points.findIndex((p,i)=>p.area===c.opened&&p.kind!=='chest'&&!c.won.includes(i))
export const isChestOpen=(c:Campaign,i:number)=>points[i]?.kind==='chest'&&points[i].area<=c.opened&&!c.won.includes(i)
  &&(i===2?postsTaken(c)>=2:points.slice(0,i).every((p,j)=>p.kind==='chest'||p.area!==points[i].area||c.won.includes(j)))
export function reveal(s:State){
 const c=s.campaign,zone=zones[c.cleared]
 if(!zone||c.opened>c.cleared||s.levels.castle<zone.gate||s.step<38)return ''
 const b=current(s)
 if(s.land?.active&&(s.scene!=='city'||b?.kind!=='explore'||b.index!==c.cleared+1||c.waitingWave||c.moving))return ''
 c.opened++
 if(c.opened===3)c.party=[...campGate]
 if(c.opened===2)c.party=[-4.4,37.65]
 return '迷雾已散 · '+zone.name
}
export function mayMarch(s:State,i:number){
 if(!s.land?.active)return true
 const b=current(s),c=s.campaign
 if(!b||c.waitingWave||s.scene!=='city')return false
 if(isChestOpen(c,i))return true
 if(b.kind!=='battle'||!points[i]||c.won.includes(i))return false
 if(c.opened===1&&outerPosts.includes(b.index!))return outerPosts.includes(i)
 if(c.opened===2&&towerPosts.includes(b.index!))return towerPosts.includes(i)
 return b.index===i&&i===nextPoint(c)
}
export function moveParty(s:State,i:number){
 const c=s.campaign
 if(c.moving||!points[i]||!mayMarch(s,i))return false
 const to=points[i].at,time=Math.max(.65,Math.min(3.6,distance(c.party,to)/6))
 delete c.arrival
 c.moving={from:[...c.party],to,time,left:time,index:i}
 return true
}
export function arrive(c:Campaign,dt:number){
 const m=c.moving
 if(!m)return -1
 m.left=Math.max(0,m.left-dt)
 const t=1-m.left/m.time
 c.party=[m.from[0]+(m.to[0]-m.from[0])*t,m.from[1]+(m.to[1]-m.from[1])*t]
 if(m.left>0)return -1
 c.moving=null
 c.arrival=m.index
 return m.index
}
export function chestReward(i:number):Cost{
 if(points[i]?.kind!=='chest')return {}
 if(i===2)return {jade:200}
 if(i===8)return {jade:210}
 return {jade:25,coin:250}
}
const battleRss:Record<number,number>={
 0:1700,1:2200,3:2700,4:3200,
 5:3700,6:4200,7:4700,9:5200,10:5700,
 11:6200,
}
// Pure combat spoils shown in map preview and battle reports.
// Quest completion resources (1000 food/wood/iron) settle separately via grantOnce.
export function pointReward(i:number,last=false):Cost{
 const p=points[i]
 if(!p||p.kind==='loss')return {}
 if(p.kind==='chest')return chestReward(i)
 const rss=battleRss[i]
 if(rss===undefined){
  const out:Cost={wood:last?380:70,food:last?380:70,coin:last?980:180}
  if(last)out.iron=300
  return out
 }
 const jade=50+5*(p.area-1)
 return {jade,food:rss,wood:rss}
}
export function resolvePoint(s:State,i:number,won:boolean){
 const c=s.campaign,p=points[i]
 if(!p||c.won.includes(i)||!mayMarch(s,i))return ''
 // The party position alone is insufficient. After a defeat it is still
 // standing on this tile, but a new attempt must march again.
 if(s.land?.active&&(c.moving||c.arrival!==i||distance(c.party,p.at)>.001))return ''
 delete c.arrival
 if(isChestOpen(c,i)){
  syncEconomy(s)
  c.won.push(i)
  const pay=chestReward(i)
  s.stock.jade+=pay.jade||0
  s.stock.coin+=pay.coin||0
  return '秘藏 · 勾玉 +'+(pay.jade||0)+(pay.coin?'　铜钱 +'+pay.coin:'')
 }
 if(!won&&p.kind!=='loss')return '整备家臣后可再战'
 syncEconomy(s)
 c.won.push(i)
 if(p.kind==='loss')return '伏兵断后，绕道西侧'
 const last=nextPoint(c)<0,pay=pointReward(i,last)
 s.stock.jade+=pay.jade||0
 s.stock.coin+=pay.coin||0
 s.stock.iron+=pay.iron||0
 s.stock.wood+=pay.wood||0
 s.stock.food+=pay.food||0
 if(last){c.cleared=c.opened;s.artisans+=3}
 return last?zones[p.area-1].name+'收复 · 工匠 +3':pay.jade?p.label+' 突破 · 勾玉 +'+pay.jade+'、粮木 +'+(pay.food||0):p.label+' 突破 · 木材、稻米 +'+(pay.wood||0)
}
export function production(i:number){
 const b=buildings[i]
 return b.style==='iron'?'iron':b.style==='farm'?'food':b.style==='lumber'?'wood':'coin'
}
export const guidedGateTime=(s:State,i:number)=>i===6&&current(s)?.id===56&&s.campaign.levels[i]===1?5:0
// Keep the five-second timer on the guided mine, storehouse and gate.
// Unguided construction still needs the hammer.
export function guidedDistrictTime(s:State,i:number){
 const b=current(s)
 return b?.kind==='build'&&b.index===i&&b.id>=71&&b.id<=73&&s.campaign.levels[i]===b.level!-1?5:guidedGateTime(s,i)
}
export function workshopHourly(level:number,workers=1){
 if(!level)return 0
 const base=level===1?144:2190*(level-1)
 return Math.round(base*(1+.085*workers))
}
export function workshopCapacity(level:number){
 return level<=0?0:level===1?504:18080*(level-1)
}
const priorDistrictCost=(level:number):Cost=>({coin:50*(level+1),wood:20*(level+1)})
export function districtCost(level:number,index=-1):Cost{
 const b=buildings[index]
 if(b&&b.area>=3||level>=5)return priorDistrictCost(level)
 if(level<=0)return {}
 if(index===6||b?.style==='defense'){
  if(level===1)return {iron:160,wood:320}
  if(level===2)return {iron:260,wood:510}
  if(level===3)return {iron:420,wood:820}
  return {iron:670,wood:1300}
 }
 if(index===0||b?.style==='iron')return {food:135*level*level,wood:135*level*level}
 if(index===4||b?.style==='warehouse')return {food:228*level*level,wood:73*level*level}
 if(b?.style==='lumber')return {food:Math.round(225*3**(level-1)),wood:Math.round(66*3**(level-1))}
 if(b?.style==='farm')return {food:Math.round(73*3**(level-1)),wood:Math.round(225*3**(level-1))}
 return {food:135*level,wood:135*level}
}
// New trades are shown on the receipt in this order. Only these three
// worksites quote hourly output. Their level-one bins hold 504 units.
export const fieldTrades=[
 {site:1,bonus:16.8},{site:15,bonus:8.5},{site:18,bonus:8.5}
]
const tradeAt=(i:number)=>fieldTrades.find(job=>job.site===i)
// A keeper extends the main producer's protected buffer, never the rate.
export const keeperBonus=1.3
export const warehouses=[
 {site:4,resource:'木材',bonus:keeperBonus},
 {site:5,resource:'铁砂',bonus:keeperBonus},
 {site:3,resource:'稻米',bonus:2.5},
]
export function warehouseProtection(s:State,site:number){
 if(!s.campaign.workers.includes(site))return 0
 const bonus=warehouses.find(w=>w.site===site)?.bonus??0
 return bonus*(site===4&&s.land?.seconds.includes('4')?2:1)
}
export function districtCapacity(level:number,i=-1,s?:State){
 const base=i===0?workshopCapacity(level):(tradeAt(i)?504:180)*level
 return i===0&&s?Math.floor(base*(1+warehouseProtection(s,5)/100)):base
}
type ProductionBonus=(s:State,material:ReturnType<typeof production>)=>number
export function districtRate(s:State,i:number,level:number,bonusPercent?:ProductionBonus){
 const workers=assistants[i]&&s.land?.seconds?.includes(String(i))?2:1
 const bonus=bonusPercent?.(s,production(i))??0
 if(i===0)return (workshopHourly(level,workers)/3600)*(1+bonus/100)
 const trade=tradeAt(i)
 const rate=trade?Math.round(144*(1+trade.bonus/100))/3600:2
 return level*rate*workers*(1+bonus/100)
}
export function produce(s:State,dt:number,bonusPercent?:ProductionBonus){
 const c=s.campaign
 for(const i of c.workers){
  // The first delivery is collected explicitly after closing dispatch.
  // Do not grow a second pickup underneath the panel or on offline load.
  if(i===0&&s.trial?.phase==='collect'&&!s.trial.done)continue
  if((i===13||i===14)&&s.land?.camp?.includes(i))continue
  const lv=c.levels[i]||1
  const stored=c.stored[i]||0
  // Recalling a keeper stops new deposits above the limit without destroying accrued stock.
  c.stored[i]=Math.max(stored,Math.min(districtCapacity(lv,i,s),stored+dt*districtRate(s,i,lv,bonusPercent)))
 }
}
export function develop(s:State,i:number,op:string){
 const b=buildings[i],c=s.campaign
 if(!b||s.step<38||b.area>c.cleared||c.ready?.includes(i))return ''
 const lv=c.levels[i]||0
 if(i===0&&s.trial&&!s.trial.done&&['recruit','assign','collect'].includes(s.trial.phase))return ''
 if(op==='修建'){
  if(i===0&&s.trial&&!s.trial.done&&!lv)return '先抓住铁山的朝仓义胤'
  if(i===24&&!lv&&s.land?.active&&!s.land.done.includes(127))return '先签发堀田弥五郎的押解状'
  if(lv>=s.levels.castle)return '请先升级天守阁'
  const cost=districtCost(lv,i)
  if(!keys(cost).every(k=>s.stock[k]>=cost[k]!))return '材料不足，请先收集资源'
  syncEconomy(s)
  for(const k of keys(cost))s.stock[k]-=cost[k]!
  c.ready??=[]
  c.ready.push(i)
  return b.name+' · 待确认'
 }
 if(!lv)return ''
 if(op==='入驻'&&!c.workers.includes(i)){
  if(s.artisans<1)return '收复下一片街区可招募工匠'
  syncEconomy(s)
  c.workers.push(i);s.artisans--
  if(tradeAt(i)||i===0)c.stored[i]??=0
  else c.stored[i]=10
  const assignQuest:Partial<Record<number,number>>={4:53,21:84,15:90,18:91,1:92}
  if(assignQuest[i])grantOnce(s,assignQuest[i]!)
  return b.name+' · '+appointment(b.staff)+'入驻'
 }
 if(op==='召回'&&c.workers.includes(i)){
  c.workers=c.workers.filter(k=>k!==i);s.artisans++
  return '已召回'+appointment(b.staff)
 }
 if(op==='入库'){
  const a=Math.floor(c.stored[i]||0)
  if(!a)return '尚无产出'
  c.stored[i]-=a;s.stock[production(i)]+=a
  return b.name+' · 入库 +'+a
 }
 return ''
}
export function confirmDistrictBuild(s:State,i:number){
 const c=s.campaign,b=buildings[i]
 if(!b||s.step<38||b.area>c.cleared||!c.ready?.includes(i))return ''
 c.ready=c.ready.filter(id=>id!==i)
 const first=!c.fixed.includes(i)
 if(first)c.fixed.push(i)
 c.levels[i]=(c.levels[i]||0)+1
 if(first){
  const buildQuest:Partial<Record<number,number>>={15:86,18:87,1:88,22:107}
  if(buildQuest[i])grantOnce(s,buildQuest[i]!)
 }
 return b.name+' · 升至 '+c.levels[i]+' 级'
}
