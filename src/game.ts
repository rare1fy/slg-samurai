import {story, sites, lots, patrol, jobs, keys} from './design.ts'
import type {Scene, Task, Lot, Site, Post, Point} from './design.ts'

export type Stock='food'|'wood'|'coin'|'herb'|'jade'
export type Cost=Partial<Record<Stock,number>>
export type Order={lot:Lot,left:number,time:number}
export type March={site:Site,left:number,time:number,force:number}
export type State={
 version:2, leg:number, dialogue:string, line:number, seen:string[], scene:Scene, step:number, progress:number, pos:Point, escorting:boolean, stock:Record<Stock,number>, energy:number,
 levels:Record<Lot,number>, assigned:{mill:boolean,farm:boolean}, stockpile:{mill:number,farm:number},
 hero:number, cells:number, guards:number, released:number, artisans:number, idle:number, duty:number, rounds:number,
 order:Order|null, march:March|null, owned:Site[], formation:number, clock:number,
 log:string[], gift:boolean, read:boolean, festival:number, saved:number
}
export const names:Record<Stock,string>={coin:'铜钱',food:'稻米',wood:'木材',herb:'药草',jade:'勾玉'}
export function start():State{
 return {version:2,leg:0,dialogue:'0',line:0,seen:[],scene:'prison',step:0,progress:0,pos:[0,21.58],escorting:false,stock:{coin:320,wood:0,food:0,herb:0,jade:0},
 energy:120,levels:{castle:1,prison:1,mill:0,farm:0,house:0},assigned:{mill:false,farm:false},
 stockpile:{mill:0,farm:0},hero:1,cells:0,guards:0,released:0,artisans:0,idle:0,duty:0,rounds:0,
 order:null,march:null,owned:[],formation:0,clock:0,log:['赤松奉行所今日开衙'],gift:false,read:true,festival:0,saved:Date.now()}
}
export const free=(s:State)=>s.step>=story.length
export const power=(s:State)=>s.hero*35+s.levels.castle*25+s.levels.house*46+s.owned.length*12+10
export const tactics=['鱼鳞阵','鹤翼阵','雁行阵']
export const bonuses=[0,45,20]
export const costs=[10,24,16]
export const forces=(s:State)=>power(s)+bonuses[s.formation]
export const rates=(s:State)=>({mill:s.assigned.mill?2*s.levels.mill+(s.owned.includes('bamboo')?3:0):0,
 farm:s.assigned.farm?2*s.levels.farm+(s.owned.includes('rice')?3:0):0})
export const capacity=(s:State,k:'mill'|'farm')=>s.levels[k]*160
export function visible(s:State){
 const open=free(s)
 return {town:open||!story[s.step].hide,bottom:open,world:open,bag:open||s.step>=18&&!story[s.step].hide,
  social:open&&s.levels.castle>=4,events:open&&s.levels.castle>=3}
}
export function task(s:State):Task{
 if(!free(s))return story[s.step]
 const next=keys(sites).find(k=>!s.owned.includes(k))
 const t={id:0,guide:0,count:1,hide:false}
 if(next)return {...t,scene:'world',title:'攻占'+sites[next].name,where:next,action:'march',detail:'整备家臣，攻下据点。'}
 return {...t,scene:'prison',title:jobs[s.duty],where:patrol[s.duty],action:'duty',detail:'亲自巡查，完成一轮可获得勾玉。'}
}
// A main task can span multiple physical stops. Each stop is saved independently.
export function itinerary(s:State):Post[]{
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
export function pickupAt(s:State){
 const route=itinerary(s)
 return route.length>1&&s.leg===0?route[0]:undefined
}
export function orderText(s:State){
 if(free(s))return jobs[s.duty]
 const p=targetPost(s)
 if(p==='fetch')return '从羁押室提人'
 if(p==='record')return '改衣画押'
 if(p==='bench')return '去候放席接人'
 if(p==='claim')return '领两张工札'
 if(pickupAt(s)==='court')return '接回受审者'
 if(pickupAt(s))return s.step===10?'提审一号囚犯':'提审二号囚犯'
 return task(s).title
}
export function beginBeat(s:State,key:string){
 if(s.seen.includes(key)||s.dialogue)return
 s.dialogue=key;s.line=0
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
 s.leg=0;s.escorting=false
 if([3,7,28,29,30,31,32].includes(i)){s.guards++;s.stock.coin-=30}
 if([4,8,23,24,25,26].includes(i))s.cells++
 if(i===18){s.released++;s.stock.coin+=60;if(s.progress===1)s.artisans+=2}
 if(i===35)s.artisans++
 if(i===22)s.stock.wood-=10
 if(i===13||i===15)s.stock.wood+=10
 s.progress++
 if(s.progress<q.count)return q.title+'  '+s.progress+'/'+q.count
 s.progress=0;s.step++
 s.stock.coin+=20
 if(i===38){s.stock.food+=120;s.stock.wood+=90;s.stock.jade+=20;s.stock.herb+=10}
 return note(s,q.title+'  ✓  +20')
}
export function finishPost(s:State,p:Post){
 if(p!==targetPost(s))return ''
 if(!free(s)){
  if(s.leg+1<itinerary(s).length){
   s.leg++
   s.escorting=p!=='exit'
   if(p==='exit')return '放免状已签 · 领取工札'
   if(p==='record')return '画押完毕 · '+task(s).title
   return '已接到囚犯 · '+orderText(s)
  }
  return advance(s)
 }
 if(p!==patrol[s.duty])return ''
 s.duty=(s.duty+1)%patrol.length
 s.stock.coin+=35
 if(!s.duty){s.stock.jade+=3;s.released++;s.rounds++;return note(s,'巡查完成 · 勾玉 +3')}
 return '亲办差事 · 铜钱 +35'
}
export function order(s:State,k:Lot){
 if(s.order)return '工匠正在施工'
 const q=task(s)
 if(!free(s)&&(q.where!==k||!['build','upgrade'].includes(q.action)))return '先完成当前奉行令'
 if(s.levels[k]>=5)return '已升至满级'
 if(k!=='castle'&&s.levels[k]>=s.levels.castle)return '请先扩建天守阁'
 const c=price(s,k)
 if(!enough(s,c))return '资材不足，先收取产出'
 pay(s,c)
 const time=3+2*s.levels[k]
 s.order={lot:k,time,left:time}
 return '已动工 · '+lots[k].name
}
export function assign(s:State,k:'farm'|'mill'){
 if(s.assigned[k]||!s.artisans||task(s).where!==k||task(s).action!=='assign')return ''
 s.assigned[k]=true;s.artisans--;s.stockpile[k]=25
 return advance(s)
}
export function collect(s:State,k:'farm'|'mill'){
 const amount=Math.floor(s.stockpile[k])
 if(!amount)return '尚未产出'
 const item=k==='mill'?'wood':'food'
 s.stock[item]+=amount;s.stockpile[k]-=amount
 if(task(s).action==='collect'&&task(s).where===k)advance(s)
 return names[item]+' +'+amount
}
export function dispatch(s:State,k:Site){
 if(!free(s)||s.march||s.owned.includes(k))return '无法派遣'
 if(s.energy<costs[s.formation])return '体力不足，前往背包补给'
 const time=([6,8,10,12][keys(sites).indexOf(k)])*(s.formation===2?.55:1)
 s.energy-=costs[s.formation]
 s.march={site:k,time,left:time,force:forces(s)}
 return note(s,'出阵 · '+sites[k].name)
}
export function train(s:State){
 const price={coin:150*s.hero,food:25*s.hero}
 if(!free(s)||s.hero>=6||!enough(s,price))return '无法修习'
 pay(s,price);s.hero++
 return note(s,'武艺精进 · 战力 +35')
}
export function tick(s:State,dt:number){
 let msg=''
 s.clock+=dt
 s.festival=Math.max(0,s.festival-dt)
 s.energy=Math.min(120,s.energy+dt/3)
 const r=rates(s)
 for(const k of ['mill','farm'] as const)s.stockpile[k]=Math.min(capacity(s,k),s.stockpile[k]+dt*r[k])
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
 if(s.order){
   const o=s.order;o.left-=dt
   if(o.left<=0){
    s.levels[o.lot]++;s.order=null
    msg=free(s)?note(s,lots[o.lot].name+'竣工'):advance(s)
   }
 }
 if(s.march){
   const m=s.march;m.left-=dt
   if(m.left<=0){
    const k=m.site,won=m.force>=sites[k].guard
    if(won){s.owned.push(k);s.stock.jade+=10;s.stock.coin+=180;s.stock.wood+=30;s.stock.food+=40}
    msg=note(s,sites[k].name+(won?'大捷 · 勾玉 +10':'败退 · 请整备再战'));s.march=null
   }
 }
 return msg
}
// A separate, reproducible sandbox save, built by playing the same rules.
export function demonstration():State{
 const s=start()
 for(let i=0;i<60&&!free(s);i++){
  const q=task(s),k=q.where as 'farm'|'mill'
  if(q.action==='build'||q.action==='upgrade'){order(s,k);tick(s,10)}
  else if(q.action==='assign')assign(s,k)
  else if(q.action==='collect')collect(s,k)
  else {advance(s);tick(s,3)}
 }
 s.dialogue='';s.pos=[0,3.3];s.scene='city';s.levels.castle=4;s.levels.house=1;s.stock.coin+=1500;s.stock.wood+=120;s.stock.food+=130
 note(s,'奉行所已开始轮值')
 return s
}
