import type {Point,Post} from './design.ts'
import type {State} from './game.ts'
export type Material='coin'|'wood'|'food'|'iron'
export type Tariff={coin:number,wood?:number,food?:number,iron?:number}
const costs:Record<number,Tariff>={
 2:{coin:10,food:10},3:{coin:10,wood:10},6:{coin:20,food:20},7:{coin:10,wood:10},
 9:{coin:30,wood:10},21:{coin:30,wood:30},22:{coin:40,wood:40},23:{coin:40,wood:40},
 24:{coin:50,wood:50},25:{coin:60,wood:60},26:{coin:60,wood:60},27:{coin:70,food:30},
 28:{coin:70,food:30},29:{coin:80,food:50},30:{coin:100,food:50},31:{coin:100,food:80}
}
export const tariff=(s:State)=>s.scene==='prison'?costs[s.step]:undefined
type Balance=Record<Material,number>
type Phase={time:number,initial:Balance,available:Balance}
export type Deposit={
 id:string,dwell:number,grace:number,interval:number,paid:Balance,short:boolean,
 phase?:Phase,blocked?:Material[],warned?:boolean
}
const blank=():Balance=>({coin:0,wood:0,food:0,iron:0})
export const newDeposit=():Deposit=>({id:'',dwell:0,grace:0,interval:0,paid:blank(),short:false})
export const materials=(c:Tariff)=>(['coin','wood','food','iron'] as const).filter(k=>(c[k]||0)>0)
export const padMotion={dwell:.5,grace:.15,duration:1,bursts:8,flight:.7,arc:6,from:2.2,to:.5}
export const breathing=(seconds:number)=>1+.05*(1+Math.sin(2*Math.PI*seconds))
export function fraction(d:Deposit,c:Tariff){
 const keys=materials(c)
 const total=keys.reduce((a,k)=>a+c[k]!,0)
 return total?keys.reduce((a,k)=>a+(d.paid[k]??0),0)/total:0
}
export function leavePad(d:Deposit,dt:number){
 // Money already shown as paid has been removed from the wallet exactly once.
 // A later visit computes a new split from the unpaid balances.
 d.grace=Math.max(0,d.grace-dt)
 d.phase=undefined
 d.short=false;d.blocked=undefined;d.warned=false
 if(!d.grace)d.dwell=0
}
type Flight=(m:Material,age:number)=>void
export function contribute(s:State,post:string,dt:number,debit:(m:Material,n:number)=>void,price=tariff(s),flight?:Flight){
 if(!price)return false
 const wing=s.scene==='wing'
 const id=wing?post:[s.step,s.progress,post].join('-')
 let d=wing?s.wingDeposit:s.deposit
 if(!d||d.id!==id){
  d={...newDeposit(),id}
  if(wing)s.wingDeposit=d
  else s.deposit=d
 }
 const keys=materials(price)
 if(d.paid.iron===undefined){d.paid.iron=0;d.phase=undefined}
 const before=Math.min(d.dwell,padMotion.dwell)
 d.grace=padMotion.grace
 d.dwell=Math.min(padMotion.dwell,before+dt)
 if(d.dwell+1e-8<padMotion.dwell)return false
 if(!d.phase){
  const initial=blank(),available=blank()
  for(const k of keys){
   initial[k]=Math.max(0,price[k]!-d.paid[k])
   available[k]=Math.min(initial[k],Math.floor(s.stock[k]))
  }
  if(!keys.some(k=>initial[k]))return true
  if(!keys.some(k=>available[k]>0)){
   d.short=true;d.blocked=keys.filter(k=>initial[k]>0);return false
  }
  d.short=false;d.blocked=[];d.phase={time:-1,initial,available}
 }
 const part=d.phase
 const time=Math.min(1,Math.max(0,part.time)+Math.max(0,dt-(padMotion.dwell-before))/padMotion.duration)
 const total=keys.reduce((a,k)=>a+part.initial[k],0)
 let offset=0
 for(const k of keys){
  const start=offset/total,amount=part.initial[k]
  if(!amount)continue
  offset+=amount
  const span=amount/total
  // Flight cadence is independent of the number of whole units deducted.
  // Sample even the bursts crossed by a slow frame, keeping their real ages.
  if(flight&&part.available[k]>0)for(let j=0;j<padMotion.bursts;j++){
   const at=start+j*span/padMotion.bursts
   if(part.time<at-1e-9&&at<=time+1e-9)flight(k,Math.max(0,time-at)*padMotion.duration)
  }
  const progress=Math.max(0,Math.min(1,(time-start)/span))
  const spent=Math.min(Math.floor(progress*amount+1e-7),part.available[k])
  const already=d.paid[k]-(price[k]!-amount)
  const n=Math.max(0,Math.min(spent-already,Math.floor(s.stock[k])))
  if(n){s.stock[k]-=n;d.paid[k]+=n;debit(k,n)}
  if(time>=start&&price[k]!>d.paid[k]&&s.stock[k]<1&&!d.blocked?.includes(k))d.blocked?.push(k)
 }
 part.time=time
 if(time<1-1e-8)return false
 d.phase=undefined
 if(keys.every(k=>d.paid[k]>=price[k]!))return true
 d.short=true
 return false
}

// The first two hearings continue into dialogue. On patrol both people
// return to the threshold before the next escort leg begins.
export const courtTime={enter:1.46,question:2.78,leave:1.36}
export function workDuration(s:State,p:Post){
 if(s.step===5)return .01
 if(s.step===1)return .8
 if(s.step===4||s.step===8)return s.leg===0?.45:p==='record'?3.5:.42
 if(s.step===10||s.step===13)return s.leg===0?.45:courtTime.enter+courtTime.question
 if(s.step===12||s.step===14)return s.leg===0?courtTime.leave:1.13
 if(p==='court'&&s.duty===3&&!s.land?.active)return courtTime.enter+courtTime.question+courtTime.leave
 if(s.step===11||s.step===15)return 1.5
 if(s.step===17)return p==='bench'?.45:p==='exit'?3.5:.8
 return 1.13
}
export function waiting(s:State){
 if(s.leg)return 0
 if(s.step===10||s.step===13)return s.sentence[s.step===10?0:1]
 if(s.step===17)return s.progress===0?Math.max(s.service[0],s.service[1]):s.service[1]
 return 0
}

export type Effect={from:Point,to:Point,kind:Material|'stamp'|'word',label:string,age:number,scene:State['scene']}
export const effects:Effect[]=[]
export function effect(s:State,from:Point,to:Point,kind:Effect['kind'],label:string,age=0){
 effects.push({from:[...from],to:[...to],kind,label,age,scene:s.scene})
}
export function stepEffects(dt:number){
 for(let i=effects.length-1;i>=0;i--){
  const e=effects[i]
  e.age+=dt
  if(e.age>(e.kind==='word'?1.5:e.kind==='stamp'?.7:.88))effects.splice(i,1)
 }
}
