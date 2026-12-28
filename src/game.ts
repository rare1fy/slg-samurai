import {bankShift,physician} from './station.ts'
import {admitWounded,fitTroops,levyPower,record,type Civic} from './civic.ts'
import {openingPay,credit,grantOnce,isLegacyEconomy,syncEconomy} from './quest-payout.ts'
export {isLegacyEconomy,syncEconomy} from './quest-payout.ts'
import {current,landPost,landTask,openStory,syncLand,type LandState} from './land.ts'
import {story, sites, lots, patrol, jobs, keys} from './design.ts'
import type {Scene, Task, Lot, Site, Post, Point} from './design.ts'

import type {Incident} from './incident.ts'
import type {CaseState} from './judgment.ts'
import {newCampaign,produce,warehouseProtection,workshopCapacity,workshopHourly,type Campaign} from './campaign.ts'
import {newWings,wingPower,tickWings,type Wings} from './wings.ts'
import {newDeposit,type Deposit} from './deposit.ts'
import {researchPercent,tickResearch,type Research} from './research.ts'
export type Stock='iron'|'food'|'wood'|'coin'|'herb'|'jade'
export type Cost=Partial<Record<Stock,number>>
export type Order={lot:Lot,left:number,time:number}
export type Squad={slot:number,formation:number}
export type March={site:Site,left:number,time:number,force:number,slot?:number,load?:number}
export type State={
 civic?:Civic,
 land?:LandState,
 research?:Research,
 // Saved clocks use the game timeline, including normal offline production.
 warehouseAt?:number,
 farmDispatchOpen?:boolean,produceAt?:number,harvestAt?:number,homeAt?:number,secondReleased?:boolean,
 returnPan?:{from:Point,time:number},
 approach?:{time:number,travel:number},pipeRun?:{route:Point[],duration:number},
 bridgeEntry?:'progress'|'contact',
 office?:{from:Point,time:number,returning:boolean},
 incident?:Incident, phase:'enter'|'talk'|'pan'|'return',beatTime:number,lineTime:number,workTime:number,
 deposit:Deposit, wingDeposit?:Deposit, leverTime:number, sentence:number[], service:number[], wings:Wings,wingPos:Point,
 trial?:CaseState, campaign:Campaign, version:2, economy?:1|2, leg:number, dialogue:string, line:number, seen:string[], scene:Scene, step:number, progress:number, pos:Point, escorting:boolean, stock:Record<Stock,number>, energy:number,
 levels:Record<Lot,number>, assigned:{mill:boolean,farm:boolean}, stockpile:{mill:number,farm:number},
 hero:number, cells:number, guards:number, released:number, artisans:number, idle:number, duty:number, rounds:number,
 order:Order|null, march:March|null, owned:Site[], formation:number, clock:number,
 squads?:Squad[],selectedSquad?:number,otherMarches?:March[],
 log:string[], gift:boolean, read:boolean, festival:number, saved:number
}
export const names:Record<Stock,string>={iron:'铁砂',coin:'铜钱',food:'稻米',wood:'木材',herb:'药草',jade:'勾玉'}
export function start():State{
 return {phase:'enter',beatTime:0,lineTime:0,workTime:0,deposit:newDeposit(),leverTime:0,sentence:[0,0],service:[0,0],
 wings:newWings(),wingPos:[0,4],campaign:newCampaign(),version:2,economy:2,leg:0,dialogue:'0',line:0,seen:[],scene:'prison',step:0,progress:0,pos:[0,21.58],escorting:false,stock:{coin:500,wood:50,food:500,iron:0,herb:0,jade:0},
 energy:120,levels:{castle:1,prison:1,mill:0,farm:0,house:0},assigned:{mill:false,farm:false},
 stockpile:{mill:0,farm:0},hero:1,cells:0,guards:0,released:0,artisans:0,idle:0,duty:0,rounds:0,
 order:null,march:null,owned:[],formation:0,clock:0,log:['赤松奉行所开门办案了'],gift:false,read:true,festival:0,saved:Date.now()}
}
// The quest destination can be indoors while the player is still looking
// at the city. Only the HQ bubble should perform the guided transfer.
export const homeHandoff=(s:State)=>s.scene==='city'&&[17,21,34].includes(s.step)
export const collecting=(s:State)=>s.step===20||s.step===36
export const harvestReady=(s:State)=>!collecting(s)||s.clock+1e-6>=(s.harvestAt??s.produceAt??0)
export const free=(s:State)=>s.step>=story.length
function soldierBonus(s:State){
 if(!s.research)return 0
 const trained=Math.floor(fitTroops(s)/40)+(s.land?.trained.reduce((n,v)=>n+v*5,0)||0)
 const pct=researchPercent(s,'soldier-attack')+researchPercent(s,'soldier-health')+researchPercent(s,'soldier-defense')
 return Math.round(trained*pct/100)
}
// The profile lists these same contributions in order. Keep bonuses in
// their owning category even for saves that predate a particular district.
export function powerParts(s:State){
 const territory=s.owned.length*12+s.campaign.cleared*8+(s.land?.camp.length??0)*12
 const posts=s.campaign.workers.filter(n=>[1,15,18].includes(n)).length
 const allies=(posts+(s.land?.members.length??0))*8+(s.land?.trained.reduce((n,v)=>n+v*5,0)??0)
 return [10,s.hero*35,s.levels.castle*25,s.levels.house*46,territory,allies,wingPower(s.wings),levyPower(s)+soldierBonus(s)]
}
export const power=(s:State)=>powerParts(s).reduce((sum,value)=>sum+value,0)
export const tactics=['鱼鳞阵','鹤翼阵','雁行阵']
export const bonuses=[0,45,20]
export const costs=[10,24,16]
export const forces=(s:State)=>power(s)+bonuses[s.formation]
export {workshopCapacity,workshopHourly} from './campaign.ts'
export function rates(s:State){
 const rate=(lot:'mill'|'farm',owned:Site,material:'food'|'wood')=>{
  if(!s.assigned[lot]||!s.levels[lot])return 0
  const workers=s.land?.seconds.includes(lot)?2:1
  const hourly=workshopHourly(s.levels[lot],workers)+(s.owned.includes(owned)?360:0)
  return (hourly/3600)*(100+researchPercent(s,material))/100
 }
 return {mill:rate('mill','bamboo','wood'),farm:rate('farm','rice','food')}
}
export {keeperBonus} from './campaign.ts'
export const woodProtection=(s:State)=>warehouseProtection(s,4)
export const capacity=(s:State,k:'mill'|'farm')=>Math.floor(workshopCapacity(s.levels[k])*(1+warehouseProtection(s,k==='mill'?4:3)/100))
export function visible(s:State){
 const open=free(s)
 return {town:open||!story[s.step].hide,bottom:open,world:open,bag:open||s.step>=18&&!story[s.step].hide,
  social:open&&s.levels.castle>=4,events:open&&s.levels.castle>=3}
}
export function task(s:State):Task{
 if(!free(s))return story[s.step]
 const b=current(s)
 if(b)return landTask(b)
 const next=keys(sites).find(k=>!s.owned.includes(k))
 const t={id:0,guide:0,count:1,hide:false}
 if(next)return {...t,scene:'world',title:'攻下'+sites[next].name,where:next,action:'march',detail:'带上家臣，攻下据点。'}
 return {...t,scene:'prison',title:jobs[s.duty],where:patrol[s.duty],action:'duty',detail:'巡查一圈就能拿到勾玉。'}
}
// A main task can span multiple physical stops. Each stop is saved independently.
export function itinerary(s:State):Post[]{
 const b=current(s)
 if(b)return b.post?[b.post]:[]
 if(free(s))return [patrol[s.duty]]
 switch(s.step){
  case 4:return ['fetch','record','cell']
  case 8:return ['fetch','record','cell2']
  case 10:return ['cell','court']
  case 12:case 14:return ['court','shop']
  case 13:return ['cell2','court']
  case 17:return s.progress===0?['bench','exit']:['bench','exit','claim']
  case 29:return [s.progress?'court2':'court']
 }
 const q=story[s.step]
 return q.scene==='prison'?[q.where as Post]:[]
}
export function targetPost(s:State):Post|null{return itinerary(s)[s.leg]??null}
// The saved claim leg is a receipt after the second seal, and a physical
// counter for the farmer. Only confirming the receipt settles either grant.
export const idleMinutes=(s:State)=>s.land?.seals.includes(2)?480+(s.land.camp.includes(13)?30:0)+(s.land.camp.includes(14)?61:0):120
export const archiveHourlyXP=(level:number)=>level>0?600+(level-1)*90:0
const workerCount=(s:State)=>{
 const b=current(s)
 if(b)return b.id===52||b.id===74||b.id===89||b.id===110?b.amount??0:0
 return s.step===17&&s.progress===1?2:s.step===34?1:0
}
export const workerReward=(s:State)=>s.scene==='prison'&&targetPost(s)==='claim'?workerCount(s):0
export function pickupAt(s:State){
 const route=itinerary(s)
 return route.length>1&&s.leg===0?route[0]:undefined
}
export function orderText(s:State){
 if(s.land?.active)return task(s).title
 if(free(s))return jobs[s.duty]
 const p=targetPost(s)
 if(p==='fetch')return '去羁押室接人'
 if(p==='record')return '换衣服，按手印'
 if(p==='bench'&&s.step===17)return '接人去办释放手续'
 if(p==='claim'&&s.step===17)return '领两张工牌'
 if(pickupAt(s)==='court')return '去一审间接人'
 if(pickupAt(s))return s.step===10?'去一号牢接人':'去二号牢接人'
 return task(s).title
}
export function beginBeat(s:State,key:string){
 if(s.seen.includes(key)||s.dialogue)return
 s.dialogue=key;s.line=0;s.phase='enter';s.beatTime=0;s.lineTime=0
}
export function note(s:State,msg:string){s.log.unshift(msg);s.log.length=Math.min(s.log.length,25);s.read=false;s.civic??={};s.civic.mail=Math.min(s.log.length,(s.civic.mail||0)+1);return msg}
export const enough=(s:State,c:Cost)=>keys(c).every(k=>s.stock[k]>=c[k]!)
function pay(s:State,c:Cost){for(const k of keys(c))s.stock[k]-=c[k]!}
export const bill=(c:Cost)=>keys(c).map(k=>names[k]+' '+c[k]).join(' · ')
const castleCosts:Record<number,Cost>={
 1:{food:135,wood:135},
 2:{food:237,wood:237},
 3:{food:536,wood:536},
 4:{food:17200,wood:17200},
 5:{food:92700,wood:92700},
}
export function price(s:State,k:Lot):Cost{
 const lv=s.levels[k]
 if(k==='castle'&&!(lv<=4&&isLegacyEconomy(s))&&castleCosts[lv])return castleCosts[lv]
 if(k==='mill')return lv===0?{}:{food:Math.round(225*3**(lv-1)),wood:Math.round(66*3**(lv-1))}
 if(k==='farm')return lv===0?{}:{food:Math.round(73*3**(lv-1)),wood:Math.round(225*3**(lv-1))}
 if(k==='house')return {wood:30+35*lv,coin:100+100*lv}
 return {wood:30*lv,food:20*lv,coin:100*lv}
}
export function advance(s:State){
 const q=story[s.step]
 if(!q)return ''
 const i=s.step+1
 s.leg=0;s.escorting=false;s.workTime=0;s.deposit=newDeposit()
 if(i===5||i===9)s.sentence[i===5?0:1]=20
 if(i===13||i===15)s.service[i===13?0:1]=12
 if([3,7,28,29,30,31,32].includes(i))s.guards++
 if([4,8,23,24,25,26].includes(i))s.cells++
 if(i===18){
  if(!s.secondReleased){s.released++;s.stock.coin+=60}
  if(s.progress===1)delete s.secondReleased
 }
 s.artisans+=workerCount(s)
 if(i===22)s.levels.prison=2
 if(i===13||i===15)s.stock.wood+=10
 s.progress++
 if(s.progress<q.count)return q.title+'  '+s.progress+'/'+q.count
 s.progress=0;s.step++
 credit(s,openingPay(i))
 if(i===38)openStory(s)
 return note(s,q.title+'　已完成')
}
export function finishPost(s:State,p:Post){
 if(p!==targetPost(s))return ''
 if(s.land?.active)return landPost(s,p)
 if(!free(s)){
  if(p==='claim'&&!workerReward(s))return ''
  if(s.leg+1<itinerary(s).length){
   s.leg++;s.workTime=0
   s.escorting=p!=='exit'
   if(p==='exit'){
    // Record the release fee before the reward window can be interrupted.
    if(s.step===17&&s.progress===1&&!s.secondReleased){
     s.secondReleased=true;s.released++;s.stock.coin+=60
    }
    return '两人都已获释'
   }
   if(p==='record')return '已按手印 · '+task(s).title
   return '接到人了 · '+orderText(s)
  }
  return advance(s)
 }
 if(p!==patrol[s.duty])return ''
 s.duty=(s.duty+1)%patrol.length
 s.stock.coin+=35
 if(!s.duty){record(s,'patrol');s.stock.jade+=3;s.released++;s.rounds++;return note(s,'巡查完成 · 勾玉 +3')}
 return '任务完成 · 铜钱 +35'
}
export const maxLotLevel=(k:Lot)=>k==='castle'?8:5
// Quest 127 records the arrest when the magistrate signs the transfer.
// Defeating the checkpoint patrol alone does not put Kumazō in custody.
export function castlePrerequisites(s:State){
 if(current(s)?.id===57&&s.levels.castle===2)return [
  {ok:(s.campaign.levels[6]||0)>=2,icon:'city',title:'西门城防 2级',link:'b-6',hint:'请先将西门城防升至 2 级'}
 ]
 if(current(s)?.id===117&&s.levels.castle===4)return [
  {ok:(s.campaign.levels[6]||0)>=3,icon:'city',title:'西门城防 3级',link:'b-6',hint:'请先将西门城防升至 3 级'}
 ]
 if(!s.land?.active||s.levels.castle!==5)return []
 return [
  {ok:(s.campaign.levels[6]||0)>=5,icon:'city',title:'西门城防 5级',link:'b-6',hint:'请先将西门城防升至 5 级'},
  {ok:s.land.prisoners.includes(126),icon:'wanted',title:'擒拿堀田弥五郎',link:'令',hint:'请先擒拿堀田弥五郎'}
 ]
}
export const baseBuildTime=(level:number)=>3+2*level
export function normalBuildTime(s:State,k:Lot){
 if(s.step===33&&k==='farm')return 5
 if(k==='castle'){
  if(current(s)?.id===57&&s.levels.castle===2)return 5
  if(s.levels.castle===3)return 8
  if(s.levels.castle===4)return 60
 }
 return baseBuildTime(s.levels[k])
}
export const buildTime=(s:State,k:Lot)=>normalBuildTime(s,k)*100/(100+researchPercent(s,'build'))
export function order(s:State,k:Lot){
 if(s.order)return s.order.left===0?'请先点'+lots[s.order.lot].name+'上方的锤子':'工匠正在干活，先等一等'
 const q=task(s)
 if(!free(s)&&(q.where!==k||!['build','upgrade'].includes(q.action)))return '先完成当前任务'
 if(s.levels[k]>=maxLotLevel(k))return '已经满级了'
 if(k!=='castle'&&s.levels[k]>=s.levels.castle)return '先扩建天守阁'
 if(k==='castle'){
  const blocked=castlePrerequisites(s).find(row=>!row.ok)
  if(blocked)return blocked.hint
 }
 const c=price(s,k)
 if(!enough(s,c))return '物资不足，先在城里收一批'
 syncEconomy(s)
 pay(s,c)
 // Apply construction speed to new work only. Keep the same sub-second
 // precision as the rest of the local timers for these short orders.
 const time=buildTime(s,k)
 s.order={lot:k,time,left:time}
 return '已开工 · '+lots[k].name
}
// A zero timer is a saved, paid order waiting for the player's hammer tap.
export function confirmBuild(s:State,k:Lot){
 if(!s.order||s.order.lot!==k||s.order.left!==0)return ''
 syncEconomy(s)
 s.order=null
 s.levels[k]++
 if(k==='castle'){
  if(s.levels.castle===3)grantOnce(s,57)
  if(s.levels.castle===4)grantOnce(s,98)
 }
 if(free(s))record(s,'build')
 const msg=free(s)?note(s,lots[k].name+'完工了'):advance(s)
 syncLand(s)
 return msg
}
export function assign(s:State,k:'farm'|'mill'){
 if(s.assigned[k]||!s.artisans||task(s).where!==k||task(s).action!=='assign')return ''
 s.assigned[k]=true;s.artisans--
 s.produceAt=s.clock+1
 // The farm collection prompt follows the first delivery by half a second.
 s.harvestAt=s.produceAt+(k==='farm'?.5:0)
 return advance(s)
}
export function collect(s:State,k:'farm'|'mill'){
 // The first rice bubble precedes the guiding hand. A visible harvest is already tappable.
 const available=k==='farm'&&s.step===36&&s.produceAt===undefined&&s.stockpile.farm>=1000
 if(collecting(s)&&(task(s).where!==k||!available&&!harvestReady(s)))return ''
 const amount=Math.floor(s.stockpile[k])
 if(!amount)return '还没东西可收，稍等一会儿'
 const item=k==='mill'?'wood':'food'
 if(free(s))record(s,k)
 s.stock[item]+=amount;s.stockpile[k]-=amount
 if(task(s).action==='collect'&&task(s).where===k){delete s.produceAt;delete s.harvestAt;advance(s)}
 return names[item]+' +'+amount
}
export const squadLimit=4
// Keep the first active order in march so older saves and navigation keep working.
export const marches=(s:State):March[]=>s.march?[s.march,...(s.otherMarches||[])]:[]
export const squads=(s:State):Squad[]=>s.squads?.length?s.squads:s.march||s.selectedSquad===1?[{slot:1,formation:s.formation}]:[]
export function availableSquad(s:State):Squad|undefined{
 const roster=squads(s),busy=marches(s)
 if(!roster.length)return {slot:1,formation:s.formation}
 const idle=roster.filter(q=>!busy.some(m=>(m.slot??1)===q.slot))
 return idle.find(q=>q.slot===s.selectedSquad)??idle[0]
}
export const harvestMaterial={rice:'food',bamboo:'wood',port:'iron',fort:'iron'} as const
export function squadForce(s:State,q:Squad){
 const pct=q.slot===1?researchPercent(s,'first-attack')+researchPercent(s,'first-resist'):
  q.slot===4?researchPercent(s,'fourth-attack')+researchPercent(s,'fourth-resist'):0
 return Math.round((power(s)+bonuses[q.formation])*(100+pct)/100)
}
export function planMarch(s:State,k:Site,q:Squad):March{
 const gathering=s.owned.includes(k)
 const speed=gathering?researchPercent(s,`gather-${harvestMaterial[k]}`):0
 const time=(6+keys(sites).indexOf(k)*2)*(q.formation===2?.55:1)*100/(100+speed)
 const m:March={site:k,slot:q.slot,time,left:time,force:squadForce(s,q)}
 if(gathering)m.load=Math.round((80+10*sites[k].level)*(100+researchPercent(s,'soldier-load'))/100)
 return m
}
export function marchDenied(s:State,k:Site):string{
 if(!free(s)||!keys(sites).includes(k))return '暂时不能派兵'
 if(marches(s).some(m=>m.site===k))return '已有小队前往该据点'
 const q=availableSquad(s)
 if(!q)return squads(s).length<squadLimit?'小队都已出发，可新增小队':'所有小队都已出发'
 return s.energy<costs[q.formation]?'体力不足，去背包里用药草':''
}
export function dispatch(s:State,k:Site){
 const denied=marchDenied(s,k)
 if(denied)return denied
 const q=availableSquad(s)!,m=planMarch(s,k,q)
 s.energy-=costs[q.formation]
 // Direct single-party orders keep using the original global formation.
 if(!s.squads?.length)s.selectedSquad=1
 if(s.march)(s.otherMarches??=[]).push(m)
 else s.march=m
 return note(s,(m.load?'已派兵采集 · ':'已出兵 · ')+sites[k].name)
}
export function train(s:State){
 const price={coin:150*s.hero,food:25*s.hero}
 if(!free(s)||s.hero>=6||!enough(s,price))return '暂时不能练武'
 pay(s,price);s.hero++
 return note(s,'练武完成 · 战力 +35')
}
export function tick(s:State,dt:number,offline=false){
 let msg=''
 s.clock+=dt
 // While the first placement is on screen, only the farm delivery is on hold.
 // The same rule runs on background resume and save restoration.
 if(s.farmDispatchOpen&&s.step===36&&s.produceAt!==undefined){
  s.produceAt=s.clock+2.6;s.harvestAt=s.produceAt+.68
 }
 physician(s)
 tickResearch(s,dt)
 for(let j=0;j<2;j++){
  s.sentence[j]=Math.max(0,s.sentence[j]-dt)
  if(s.service[j]>0)s.service[j]=Math.max(s.step<17||s.step===17&&s.scene==='city'?.96:0,s.service[j]-dt)
 }
 // Keep tutorial spending and active production unchanged. Route only returning
 // players' unattended shift payments into the chest, never quest or march loot.
 const away=offline&&dt>0&&free(s)&&!s.land?.active?
  ((s.civic??={}).away??={coin:0,wood:0,food:0,herb:0,seconds:0}):undefined
 const shift=away??s.stock
 if(away)away.seconds+=dt
 if(free(s)){produce(s,dt,s.research?researchPercent:undefined);tickWings(s.wings,shift,dt)}
 s.festival=Math.max(0,s.festival-dt)
 s.energy=Math.min(120,s.energy+dt/3)
 const r=rates(s)
 for(const k of ['mill','farm'] as const){
  if(collecting(s)&&task(s).where===k&&(s.produceAt!==undefined||s.harvestAt!==undefined)){
   // The first collection is a fixed tutorial award, outside the normal
   // production cap. Keep the same amount across offline ticks and reloads.
   if(s.produceAt!==undefined&&s.clock+1e-6>=s.produceAt){
    s.stockpile[k]=1000
    delete s.produceAt
   }
   continue
  }
  s.stockpile[k]=Math.max(s.stockpile[k],Math.min(capacity(s,k),s.stockpile[k]+dt*r[k]))
 }
 if(s.guards>=2){
   const cycle=s.step>=32?8:16
   s.idle+=dt
   const n=Math.floor(s.idle/cycle)
   s.idle%=cycle
   if(n){
    const amount=10*s.levels.prison
    if(offline||!bankShift(s,n,amount))shift.coin+=n*amount
    if(s.step>=32){s.released+=n;shift.herb+=n*(s.owned.includes('port')?3:1)}
   }
 }
 if(s.order)s.order.left=Math.max(0,s.order.left-dt)
 if(s.march){
  const active=marches(s)
  for(const m of active)m.left-=dt
  if(active.some(m=>m.left<=0)){
   for(const m of active.filter(m=>m.left<=0).sort((a,b)=>a.left-b.left)){
    const k=m.site
    if(m.load){
     const item=harvestMaterial[k]
     s.stock[item]+=m.load
     msg=note(s,sites[k].name+'采集完成，'+names[item]+' +'+m.load)
    }else if(!s.owned.includes(k)){
     const won=m.force>=sites[k].guard
     if(won){s.owned.push(k);s.stock.jade+=10;s.stock.coin+=180;s.stock.wood+=30;s.stock.food+=40}
     else admitWounded(s)
     msg=note(s,sites[k].name+(won?'攻下了，勾玉 +10':'没攻下，提升战力再打'))
    }
   }
   const pending=active.filter(m=>m.left>0)
   s.march=pending.shift()??null
   if(pending.length)s.otherMarches=pending
   else delete s.otherMarches
  }
 }
 return msg
}
// A separate, reproducible sandbox save, built by playing the same rules.
export function demonstration():State{
 const s=start()
 for(let i=0;i<60&&!free(s);i++){
  const q=task(s),k=q.where as 'farm'|'mill'
  if(q.action==='build'||q.action==='upgrade'){order(s,k);tick(s,10);confirmBuild(s,k)}
  else if(q.action==='assign')assign(s,k)
  else if(q.action==='collect'){tick(s,1.5);collect(s,k)}
  else {advance(s);tick(s,3)}
 }
 delete s.land
 tick(s,30)
 s.dialogue='';s.pos=[0,3.3];s.scene='city';s.levels.castle=4;s.levels.house=1;s.stock.coin+=1500;s.stock.wood+=35000;s.stock.food+=40000;s.stock.iron+=15000
 note(s,'奉行所的守卫开始轮班了')
 return s
}
