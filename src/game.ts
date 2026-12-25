import {openingPay,credit} from './quest-payout.ts'
import {current,landPost,landTask,openStory,syncLand,type LandState} from './land.ts'
import {story, sites, lots, patrol, jobs, keys} from './design.ts'
import type {Scene, Task, Lot, Site, Post, Point} from './design.ts'

import type {Incident} from './incident.ts'
import type {CaseState} from './judgment.ts'
import {newCampaign,produce,type Campaign} from './campaign.ts'
import {newWings,wingPower,tickWings,type Wings} from './wings.ts'
import {newDeposit,type Deposit} from './deposit.ts'
import {researchPercent,tickResearch,type Research} from './research.ts'
export type Stock='iron'|'food'|'wood'|'coin'|'herb'|'jade'
export type Cost=Partial<Record<Stock,number>>
export type Order={lot:Lot,left:number,time:number}
export type March={site:Site,left:number,time:number,force:number}
export type State={
 land?:LandState,
 research?:Research,
 // Saved clocks use the game timeline, including normal offline production.
 produceAt?:number,harvestAt?:number,homeAt?:number,secondReleased?:boolean,
 returnPan?:{from:Point,time:number},
 approach?:{time:number,travel:number},pipeRun?:{route:Point[],duration:number},
 bridgeEntry?:'progress'|'contact',
 office?:{from:Point,time:number,returning:boolean},
 incident?:Incident, phase:'enter'|'talk'|'pan'|'return',beatTime:number,lineTime:number,workTime:number,
 deposit:Deposit, wingDeposit?:Deposit, leverTime:number, sentence:number[], service:number[], wings:Wings,wingPos:Point,
 trial?:CaseState, campaign:Campaign, version:2, leg:number, dialogue:string, line:number, seen:string[], scene:Scene, step:number, progress:number, pos:Point, escorting:boolean, stock:Record<Stock,number>, energy:number,
 levels:Record<Lot,number>, assigned:{mill:boolean,farm:boolean}, stockpile:{mill:number,farm:number},
 hero:number, cells:number, guards:number, released:number, artisans:number, idle:number, duty:number, rounds:number,
 order:Order|null, march:March|null, owned:Site[], formation:number, clock:number,
 log:string[], gift:boolean, read:boolean, festival:number, saved:number
}
export const names:Record<Stock,string>={iron:'铁砂',coin:'铜钱',food:'稻米',wood:'木材',herb:'药草',jade:'勾玉'}
export function start():State{
 return {phase:'enter',beatTime:0,lineTime:0,workTime:0,deposit:newDeposit(),leverTime:0,sentence:[0,0],service:[0,0],
 wings:newWings(),wingPos:[0,4],campaign:newCampaign(),version:2,leg:0,dialogue:'0',line:0,seen:[],scene:'prison',step:0,progress:0,pos:[0,21.58],escorting:false,stock:{coin:500,wood:50,food:500,iron:0,herb:0,jade:0},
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
export const power=(s:State)=>s.hero*35+s.levels.castle*25+s.levels.house*46+s.owned.length*12+10+wingPower(s.wings)+s.campaign.cleared*8+(s.land?s.land.members.length*8+s.land.trained.reduce((n,v)=>n+v*5,0):0)
export const tactics=['鱼鳞阵','鹤翼阵','雁行阵']
export const bonuses=[0,45,20]
export const costs=[10,24,16]
export const forces=(s:State)=>power(s)+bonuses[s.formation]
export function rates(s:State){
 const rate=(lot:'mill'|'farm',owned:Site,material:'food'|'wood')=>{
  if(!s.assigned[lot])return 0
  const base=(s.land?.seconds.includes(lot)?4:2)*s.levels[lot]+(s.owned.includes(owned)?3:0)
  return base*(100+researchPercent(s,material))/100
 }
 return {mill:rate('mill','bamboo','wood'),farm:rate('farm','rice','food')}
}
export const capacity=(s:State,k:'mill'|'farm')=>s.levels[k]*160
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
const workerCount=(s:State)=>s.step===17&&s.progress===1?2:s.step===34?1:0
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
export function note(s:State,msg:string){s.log.unshift(msg);s.log.length=Math.min(s.log.length,25);s.read=false;return msg}
export const enough=(s:State,c:Cost)=>keys(c).every(k=>s.stock[k]>=c[k]!)
function pay(s:State,c:Cost){for(const k of keys(c))s.stock[k]-=c[k]!}
export const bill=(c:Cost)=>keys(c).map(k=>names[k]+' '+c[k]).join(' · ')
export function price(s:State,k:Lot):Cost{
 const lv=s.levels[k]
 if(!free(s))return k==='mill'?{coin:80}:k==='farm'?{coin:100,wood:10}:{wood:20,food:20}
 return k==='house'?{wood:30+35*lv,coin:100+100*lv}:{wood:30*lv,food:20*lv,coin:100*lv}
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
 return note(s,q.title+'  ✓')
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
 if(!s.duty){s.stock.jade+=3;s.released++;s.rounds++;return note(s,'巡查完成 · 勾玉 +3')}
 return '任务完成 · 铜钱 +35'
}
export function order(s:State,k:Lot){
 if(s.order)return s.order.left===0?'请先点'+lots[s.order.lot].name+'上方的锤子':'工匠正在干活，先等一等'
 const q=task(s)
 if(!free(s)&&(q.where!==k||!['build','upgrade'].includes(q.action)))return '先完成当前任务'
 if(s.levels[k]>=(k==='castle'?8:5))return '已经满级了'
 if(k!=='castle'&&s.levels[k]>=s.levels.castle)return '先扩建天守阁'
 const c=price(s,k)
 if(!enough(s,c))return '物资不足，先在城里收一批'
 pay(s,c)
 // Apply construction speed to new work only. Keep the same sub-second
 // precision as the rest of the local timers for these short orders.
 const time=(3+2*s.levels[k])*100/(100+researchPercent(s,'build'))
 s.order={lot:k,time,left:time}
 return '已开工 · '+lots[k].name
}
// A zero timer is a saved, paid order waiting for the player's hammer tap.
export function confirmBuild(s:State,k:Lot){
 if(!s.order||s.order.lot!==k||s.order.left!==0)return ''
 s.order=null
 s.levels[k]++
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
 if(collecting(s)&&(task(s).where!==k||!harvestReady(s)))return ''
 const amount=Math.floor(s.stockpile[k])
 if(!amount)return '还没东西可收，稍等一会儿'
 const item=k==='mill'?'wood':'food'
 s.stock[item]+=amount;s.stockpile[k]-=amount
 if(task(s).action==='collect'&&task(s).where===k){delete s.produceAt;delete s.harvestAt;advance(s)}
 return names[item]+' +'+amount
}
export function dispatch(s:State,k:Site){
 if(!free(s)||s.march||s.owned.includes(k))return '暂时不能派兵'
 if(s.energy<costs[s.formation])return '体力不足，去背包里用药草'
 const time=([6,8,10,12][keys(sites).indexOf(k)])*(s.formation===2?.55:1)
 s.energy-=costs[s.formation]
 s.march={site:k,time,left:time,force:forces(s)}
 return note(s,'已出兵 · '+sites[k].name)
}
export function train(s:State){
 const price={coin:150*s.hero,food:25*s.hero}
 if(!free(s)||s.hero>=6||!enough(s,price))return '暂时不能练武'
 pay(s,price);s.hero++
 return note(s,'练武完成 · 战力 +35')
}
export function tick(s:State,dt:number){
 let msg=''
 s.clock+=dt
 tickResearch(s,dt)
 for(let j=0;j<2;j++){
  s.sentence[j]=Math.max(0,s.sentence[j]-dt)
  if(s.service[j]>0)s.service[j]=Math.max(s.step<17||s.step===17&&s.scene==='city'?.96:0,s.service[j]-dt)
 }
 if(free(s)){produce(s,dt,s.research?researchPercent:undefined);tickWings(s.wings,s.stock,dt)}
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
  s.stockpile[k]=Math.min(capacity(s,k),s.stockpile[k]+dt*r[k])
 }
 if(s.guards>=2){
   const cycle=s.step>=32?8:16
   s.idle+=dt
   const n=Math.floor(s.idle/cycle)
   s.idle%=cycle
   if(n){
    s.stock.coin+=n*10*s.levels.prison
    if(s.step>=32){s.released+=n;s.stock.herb+=n*(s.owned.includes('port')?3:1)}
   }
 }
 if(s.order)s.order.left=Math.max(0,s.order.left-dt)
 if(s.march){
   const m=s.march;m.left-=dt
   if(m.left<=0){
    const k=m.site,won=m.force>=sites[k].guard
    if(won){s.owned.push(k);s.stock.jade+=10;s.stock.coin+=180;s.stock.wood+=30;s.stock.food+=40}
    msg=note(s,sites[k].name+(won?'攻下了，勾玉 +10':'没攻下，提升战力再打'));s.march=null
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
 s.dialogue='';s.pos=[0,3.3];s.scene='city';s.levels.castle=4;s.levels.house=1;s.stock.coin+=1500;s.stock.wood+=120;s.stock.food+=130
 note(s,'奉行所的守卫开始轮班了')
 return s
}
