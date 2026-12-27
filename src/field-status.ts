import {archiveHourlyXP,idleMinutes,type State} from './game.ts'
import type {Beat} from './land.ts'

// Samples at 12:45 and 26:44 pay 518 and 1122 XP respectively. Neither
// includes the trailing seconds, which roll into the next collection.
export const campRate={food:1643,wood:1643,iron:1310,experience:2590}
const digits=(n:number)=>String(n).padStart(2,'0')
export const campClock=(seconds:number)=>[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(digits).join(':')
export function campIncome(s:State,now=Date.now()){
 const l=s.land
 if(!l?.seals.includes(2)||l.herdPending||!l.camp.includes(13)||!Number.isFinite(l.campIncomeAt))return
 const cap=idleMinutes(s)*60,seconds=Math.min(cap,Math.max(0,Math.floor((now-l.campIncomeAt!)/1000)))
 const minutes=Math.floor(seconds/60)
 const payout=(v:number)=>Math.floor(minutes*v/60)
 return {cap,seconds,minutes,food:payout(campRate.food),wood:payout(campRate.wood),iron:payout(campRate.iron),experience:payout(campRate.experience)}
}

// The records office is a separate source of training experience. Preserve
// fractions across claims and book pre-upgrade time at the old level's rate.
export function archiveIncome(s:State,now=Date.now()){
 const l=s.land,level=s.campaign.levels[11]
 if(!l||!level||l.archiveAt===undefined)return 0
 const perHour=archiveHourlyXP(level)
 const accrued=Math.max(0,now-l.archiveAt)*perHour/3600000
 return Math.min(idleMinutes(s)*perHour/60,(l.archiveStored??0)+accrued)
}

// The introductory notice is timed for this session. Quest rewards remain in land.ts.
let expires=0
export function startWantedClock(){expires ||= Date.now()+86400000}
export function wantedRemaining(){
 return expires?Math.max(0,Math.ceil((expires-Date.now())/1000)):86400
}
export const wantedClock=()=>campClock(wantedRemaining())
export function wolfBoardStep(b?:Beat){
 if(b?.scene==='wolf')return 'trial'
 if(b?.index===2){
  if(b.kind==='letter')return 'poster'
  if(b.kind==='reward')return 'claim'
 }
 return null
}
