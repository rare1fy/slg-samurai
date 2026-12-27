import {researchPercent} from './research.ts'
import {buildings} from './campaign.ts'
import type {Message} from './messages.ts'
import type {State,Cost} from './game.ts'
import {credit,festivalPay,shiftPay,bountyPay,supplyPack} from './quest-payout.ts'

// UTC boundaries are stable across local time-zone changes. The offline build
// keeps a ledger in the same save as the resource transactions.
export const duties=[
 {id:'login',label:'每日登录',points:5,need:1,go:'',pay:{herb:2,jade:1}},
 {id:'aid',label:'捐献同盟科技',points:15,need:3,go:'同盟科技',pay:{wood:30,food:30}},
 {id:'mill',label:'收取制材所产出',points:15,need:1,go:'l-mill',pay:{wood:30}},
 {id:'farm',label:'收取稻田产出',points:15,need:1,go:'l-farm',pay:{food:30}},
 {id:'festival',label:'举办丰收祭',points:15,need:1,go:'祭典',pay:{coin:60,herb:5}},
 {id:'train',label:'完成士兵训练',points:15,need:1,go:'士兵训练',pay:{food:40,iron:10}},
 {id:'trade',label:'签收马车',points:15,need:1,go:'马车贸易',pay:{coin:50,wood:20}},
 {id:'scout',label:'完成秘密行动',points:20,need:1,go:'秘密行动',pay:shiftPay},
 {id:'build',label:'完成建筑升级',points:15,need:1,go:'建造',pay:{coin:100,wood:20}},
 {id:'patrol',label:'巡查奉行所',points:20,need:1,go:'prison',pay:{jade:3}}
] as const
export type Duty=typeof duties[number]['id']
export type Ledger={day:number,counts:Partial<Record<Duty,number>>,claimed:Duty[],boxes:number[],donations:number}
export type Civic={
 daily?:Ledger,drills?:Array<{end:number,time:number,size:number}|null>,trained?:number,wounded?:number,alliance?:number,
 away?:{coin:number,food:number,wood:number,herb:number,seconds:number},stars?:string[],
 banner?:number,shieldUntil?:number,unseen?:string[],mail?:number,messages?:Message[],unread?:number
}
export const chests:Cost[]=[{coin:100},supplyPack(1),festivalPay,{iron:50,wood:60},bountyPay]
export const dayOf=(now=Date.now())=>Math.floor(now/86400000)
export function ledger(s:State,day=dayOf()):Ledger{
 const old=s.civic?.daily
 return old&&old.day>=day?old:{day,counts:{login:1},claimed:[],boxes:[],donations:0}
}
export const office=(s:State):Civic=>s.civic??={}
export function record(s:State,key:Duty,amount=1){
 const l=ledger(s)
 const limit=duties.find(d=>d.id===key)!.need
 l.counts[key]=Math.min(limit,(l.counts[key]||0)+amount)
 office(s).daily=l
}
export const score=(l:Ledger)=>Math.min(100,duties.reduce((n,d)=>n+(l.claimed.includes(d.id)?d.points:0),0))
export const available=(l:Ledger,d:typeof duties[number])=>(l.counts[d.id]||0)>=d.need&&!l.claimed.includes(d.id)
export const chestReady=(l:Ledger,n:number)=>Number.isInteger(n)&&n>0&&n<=5&&score(l)>=n*20&&!l.boxes.includes(n)
export function pending(s:State){
 const l=ledger(s)
 return duties.filter(d=>available(l,d)).length+chests.filter((_,i)=>chestReady(l,i+1)).length
}
export function claim(s:State,day:number,key:string):Cost|undefined{
 const l=ledger(s)
 if(l.day!==day)return
 const mission=duties.find(d=>d.id===key)
 let pay:Cost
 if(mission){
  if(!available(l,mission))return
  l.claimed.push(mission.id)
  pay=mission.pay
 }else{
  const n=Number(key)
  if(!chestReady(l,n))return
  l.boxes.push(n)
  pay=chests[n-1]
 }
 office(s).daily=l
 credit(s,pay)
 return pay
}

const levelOf=(s:State,kind:string)=>s.campaign.levels[buildings.findIndex(b=>b.style===kind)]||0
export const fitTroops=(s:State)=>Math.max(0,(s.civic?.trained||0)-(s.civic?.wounded||0))
export const levyPower=(s:State)=>Math.floor(fitTroops(s)/40)+Math.floor((s.civic?.alliance||0)/3)*5
// Preserve partial-percent bonuses with batches of 200. Reserve beds for paid orders.
export const barracks=(s:State)=>Math.round(2000*Math.max(1,levelOf(s,'barracks'))*(1+researchPercent(s,'barracks')/100))
export const clinic=(s:State)=>Math.round(100*levelOf(s,'clinic')*(1+researchPercent(s,'clinic')/100))
export const batch=(s:State)=>Math.round(200*(1+researchPercent(s,'training')/100))
export const vacancies=(s:State)=>Math.max(0,barracks(s)-(s.civic?.trained||0)-(s.civic?.drills||[]).reduce((a,j)=>a+(j?.size||0),0))
export function admitWounded(s:State){
 const n=Math.min(Math.ceil(fitTroops(s)/10),clinic(s)-(s.civic?.wounded||0))
 if(n>0)office(s).wounded=(s.civic?.wounded||0)+n
}
export function healTroops(s:State){
 const n=Math.min(s.civic?.wounded||0,Math.floor(s.stock.herb)*20,clinic(s))
 if(n<=0)return 0
 s.stock.herb-=Math.ceil(n/20)
 office(s).wounded=(s.civic?.wounded||0)-n
 return n
}
export const drills=(s:State)=>Array.from({length:4},(_,i)=>{
 const job=s.civic?.drills?.[i]
 const left=job?Math.max(0,job.end-s.clock):0
 return {index:i,left,size:job?.size||0,time:job?.time||0,ready:!!job&&!left}
})
export const trainCost={food:25,coin:50}
export const giftCost={wood:10,coin:10}
export const donationCap=30
export function donate(s:State){
 const l=ledger(s)
 if(l.donations>=donationCap||s.stock.wood<giftCost.wood||s.stock.coin<giftCost.coin)return false
 s.stock.wood-=giftCost.wood
 s.stock.coin-=giftCost.coin
 l.donations++
 const c=office(s)
 c.daily=l
 c.alliance=(c.alliance||0)+1
 record(s,'aid')
 return true
}
export function drill(s:State,index:number,collect:boolean,time=60){
 const job=drills(s)[index]
 if(!job||!Number.isInteger(index))return false
 if(collect){
  if(!job.ready)return false
  const c=office(s)
  c.drills![index]=null
  c.trained=(c.trained||0)+job.size
  record(s,'train')
 }else{
  const size=Math.min(batch(s),vacancies(s))
  if(!size||job.time||s.stock.food<trainCost.food||s.stock.coin<trainCost.coin)return false
  s.stock.food-=trainCost.food
  s.stock.coin-=trainCost.coin
  const slots=office(s).drills??=[null,null,null,null]
  slots[index]={end:s.clock+time,time,size}
 }
 return true
}
