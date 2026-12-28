import {points} from './campaign.ts'
import type {outlaws} from './edo-records.ts'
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

// The siege and the later manhunt are separate, durable one-day notices.
export function startDefenseClock(t:NonNullable<State['trial']>,now=Date.now()){
 if(!Number.isFinite(t.defenseUntil))t.defenseUntil=now+86400000
}
export function defenseClock(s:State,now=Date.now()){
 const end=s.trial?.defenseUntil
 return campClock(end?Math.max(0,Math.ceil((end-now)/1000)):0)
}
// Share this mask with world-space labels, so a hidden event column does
// not occupy the area above neighbouring buildings.
export function cityGuidance(s:State){
 const l=s.land
 if(s.scene!=='city'||!l?.active||l.done.includes(119))return 'free'
 if(l.done.includes(57)||l.done.includes(79))return 'hero'
 if((!s.trial?.done||s.trial.defenseUntil)&&!l.done.includes(64))return 'chapter'
 return 'free'
}
export function timedNotice(s:State,now=Date.now()){
 const l=s.land
 if(!l?.active||s.scene==='world'||s.scene==='wing')return
 // Retain expired deadlines on disk. Refreshing or migrating an old save
 // must never issue a second 24-hour period or revive the earlier notice.
 if(Number.isFinite(l.wantedUntil))return l.wantedUntil!>now?'pursuit':undefined
 if((s.trial?.defenseUntil??0)>now&&!l.defensePaid&&!l.done.includes(64))return 'defense'
}
// One notice period per save, shared by the board and the field shortcut.
export function startWantedClock(s:State,now=Date.now()){
 if(s.land&&!Number.isFinite(s.land.wantedUntil))s.land.wantedUntil=now+86400000
}
export function wantedRemaining(s:State,now=Date.now()){
 const expires=s.land?.wantedUntil
 return expires!=null&&Number.isFinite(expires)?Math.max(0,Math.ceil((expires-now)/1000)):86400
}
export const wantedClock=(s:State)=>campClock(wantedRemaining(s))
// Only the three prisoners go on the custody register. Defeating a band
// in the field or driving the deputy back from the west gate is a separate outcome.
export function pursuitStatus(s:State,o:typeof outlaws[number],b?:Beat){
 const index=points.findIndex(p=>p.label===o.target)
 const cleared=o.target ? index>=0&&s.campaign.won.includes(index)||!!s.land?.prisoners.includes(o.actor)
  : !!s.land?.done.includes(64)
 const active=!cleared&&(b?.kind==='bounty'&&b.index===o.area||s.campaign.opened>=o.area)
 const status=cleared?(o.stamp==='归案'?'已擒获':o.target?'已击退':'已逐出赤松'):active?'追缉中':'行踪待查'
 return {cleared,active,status,unlocked:cleared||active||s.campaign.cleared>=o.area-1}
}

export function wolfBoardStep(b?:Beat){
 if(b?.scene==='wolf')return 'trial'
 if(b?.index===2){
  if(b.kind==='letter')return 'poster'
  if(b.kind==='reward')return 'claim'
 }
 return null
}
