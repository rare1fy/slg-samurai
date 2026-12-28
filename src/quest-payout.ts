import type {Cost,State} from './game.ts'
import {keys} from './design.ts'

// Only guaranteed completion payouts go on the ledger. In-world earnings
// (release fees, orders, combat loot) continue to settle at their own events.
export const millVictoryPay:Cost={jade:50}
export const farmVictoryPay:Cost={jade:50,food:2000}
export function openingBattlePay(id:number):Cost|undefined{
 return id===17?millVictoryPay:id===33?farmVictoryPay:undefined
}
export function openingPay(id:number):Cost{
 const coin=id===11||id===14?50:id===13||id===15?100:20
 const battle=openingBattlePay(id)
 if(battle)return {coin,...battle}
 return id===38?{coin,food:1000,wood:1000,jade:10,herb:10}:{coin}
}
export const shiftPay={coin:65,wood:20,food:15}
export const bountyPay={jade:100}
export const bountyReward=(area?:number):Cost=>area===1?{}:area===2?bountyPay:{jade:10}
export const bountyXp=(area?:number)=>area===2?10000:0
export const firstChapterPay={jade:50,wood:1000,food:1000}
export const mineVictoryPay={jade:50,food:3000}
export const mineCollectPay={iron:1000}
export const defensePay={jade:75,wood:2000,food:2000,iron:2000}
export const firstGift={coin:300,jade:10}
export const festivalPay={coin:120,herb:5}
export const supplyPack=(count:number)=>({food:60*count,wood:60*count})
const rss1k:Cost={wood:1000,food:1000,iron:1000}
const landPays:Record<number,Cost>={
 53:{wood:1000,food:1000},
 57:{jade:10,wood:1000,food:1000,iron:1000},
 80:rss1k,81:rss1k,82:rss1k,83:rss1k,84:rss1k,
 86:rss1k,87:rss1k,88:rss1k,90:rss1k,91:rss1k,92:rss1k,
 98:{jade:10,wood:2000,food:2000,iron:2000},
 99:{iron:3000},
 100:rss1k,101:rss1k,104:rss1k,105:rss1k,
 107:{jade:10,wood:200,food:200,iron:200},
 111:{jade:10,wood:200,food:1200,iron:200},
 118:rss1k,
}
const landXpPays:Record<number,number>={
 57:2000,
 98:3000,
 107:5000,
 111:5000,
}
export function landQuestPay(id:number):Cost|undefined{
 return landPays[id]
}
// Saves created before the economy rebalance have no economy tag and no land.paid
// records even after passing quest 53 / HQ 3 / campaign battles. Lock that
// classification durably on first recognition without granting free resources.
export function isLegacyEconomy(s:State){
 if(s.economy!==undefined)return s.economy===1
 if(s.land?.paid?.length)return false
 return (s.levels?.castle??0)>=3||(s.campaign?.won.length??0)>0||!!s.land?.done.some(id=>id>=53)
}
export function syncEconomy(s:State){
 if(s.economy!==undefined)return s.economy
 s.economy=isLegacyEconomy(s)?1:2
 return s.economy
}
export function landQuestXp(id:number){
 return landXpPays[id]??0
}
export function queueXpClaim(s:State,key:string){
 const l=s.land
 if(!l?.active)return false
 if(l.xpPaid?.includes(key)||l.xpDue?.includes(key))return false
 ;(l.xpDue??=[]).push(key)
 return true
}
export function credit(s:State,pay:Cost){
 for(const k of keys(pay)){
  s.stock[k]+=pay[k]!
  if(pay[k]!>0&&(k==='herb'||k==='jade')){
   const marks=(s.civic??={}).unseen??=[]
   if(!marks.includes(k))marks.push(k)
  }
 }
}
export function grantOnce(s:State,id:number,pay=landQuestPay(id)){
 const l=s.land
 if(!l?.active||!pay||l.done.includes(id)||l.paid?.includes(id))return false
 syncEconomy(s)
 ;(l.paid??=[]).push(id)
 credit(s,pay)
 if(landQuestXp(id)>0)queueXpClaim(s,'q'+id)
 return true
}
