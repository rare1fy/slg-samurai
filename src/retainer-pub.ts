import {battleSlot} from './saves.ts'
import {dayOf} from './civic.ts'

export type PubPool='hero'|'worker'
export type PubAction='free'|'one'|'ten'|'deal'|'box10'|'box50'
type ByPool=Record<PubPool,number>
export type PubRecord={
 tickets:number,next:ByPool,count:ByPool,claimed:ByPool,offerDay:number,
 last?:{pool:PubPool,action:PubAction,pieces:number[],workers:number}
}
export const freeIntervals={hero:24*3600,worker:8*3600}
export const offer={jade:6,tickets:5,books:100,wild:2}
export const milestones={box10:{goal:10,tickets:2},box50:{goal:50,tickets:10}}
export const piecesPerDraw=3
const valid=(n?:number,initial=0)=>n!==undefined&&Number.isSafeInteger(n)&&n>=0?n:initial
const byPool=(v?:ByPool):ByPool=>({hero:valid(v?.hero),worker:valid(v?.worker)})

// Older battle saves carry no pub field. A first visit is a read-only preview.
export function pubRecord(raw?:PubRecord,demo=false):PubRecord{
 return {tickets:valid(raw?.tickets,raw?0:demo?20:10),next:byPool(raw?.next),
  count:byPool(raw?.count),claimed:byPool(raw?.claimed),offerDay:valid(raw?.offerDay),
  last:raw?.last}
}
export const cooldown=(pub:PubRecord,pool:PubPool,now=Date.now())=>
 Math.max(0,Math.ceil((pub.next[pool]-now)/1000))

export function pubQueues(demo=false){
 let raw:PubRecord|undefined
 try{
  const saved=localStorage.getItem(battleSlot(demo))
  if(saved)raw=JSON.parse(saved)?.pub
 }catch{/* Reading queue status never overwrites a roster. */}
 const pub=pubRecord(raw,demo),now=Date.now()
 return (['hero','worker'] as const).map(pool=>{
  const total=freeIntervals[pool],left=cooldown(pub,pool,now)
  return {label:pool==='hero'?'家臣招募':'工匠招募',act:'ret-pub-'+pool,left,total,ready:left===0}
 })
}

// Work on the freshly read battle roster. The caller commits it and the town
// delta in one replaceProgress, applying the town delta only after success.
export function transactPub(r:{pub:PubRecord,pieces:number[],books:number,wild:Record<string,number>},
 pool:PubPool,action:PubAction,jade:number,now=Date.now(),random=Math.random){
 const p=r.pub,pieces=r.pieces.map(()=>0)
 let workers=0,spent=0
 if(action==='deal'){
  if(p.offerDay>=dayOf(now))return '今日特惠已兑换'
  if(jade<offer.jade)return '勾玉不足'
  spent=offer.jade
  p.offerDay=dayOf(now)
  p.tickets+=offer.tickets
  r.books+=offer.books
  r.wild.UR+=offer.wild
 }else if(action==='box10'||action==='box50'){
  const {goal,tickets}=milestones[action],bit=action==='box10'?1:2
  if(p.claimed[pool]&bit)return '宝箱已领取'
  if(p.count[pool]<goal)return '累计招募次数不足'
  p.claimed[pool]|=bit
  p.tickets+=tickets
 }else{
  const draws=action==='ten'?10:1
  if(action==='free'){
   if(cooldown(p,pool,now))return '免费招募冷却中'
   p.next[pool]=now+freeIntervals[pool]*1000
  }else{
   if(action==='one'&&!cooldown(p,pool,now))return '可免费招募，请重新点击'
   if(p.tickets<draws)return '招募券不足，可从特惠和宝箱获取'
   p.tickets-=draws
  }
  p.count[pool]+=draws
  if(pool==='worker')workers=draws
  else for(let j=0;j<draws;j++){
   const hero=Math.floor(random()*pieces.length)
   pieces[hero]+=piecesPerDraw
   r.pieces[hero]+=piecesPerDraw
  }
 }
 p.last={pool,action,pieces,workers}
 return {spent,workers}
}
