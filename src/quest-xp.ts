import {createRoster,type Roster} from './battle/combat.ts'
import type {State} from './game.ts'
import {bountyXp,landQuestXp} from './quest-payout.ts'
import {battleSlot,replaceProgress,validRoster} from './saves.ts'

export function claimXpAmount(key:string){
 if(key.startsWith('bounty'))return bountyXp(Number(key.slice(6)))
 if(key.startsWith('q'))return landQuestXp(Number(key.slice(1)))
 return 0
}

function readRoster(demo:boolean):Roster|undefined{
 if(typeof localStorage==='undefined')return undefined
 try{
  const raw=localStorage.getItem(battleSlot(demo))
  if(raw===null)return createRoster()
  const data=JSON.parse(raw) as Roster
  return validRoster(data)?data:undefined
 }catch{return undefined}
}

export function readRosterXp(demo=false){
 return readRoster(demo)?.experience
}

// Early saves created before quest XP moved out of battles already received
// those amounts inside old stage 3/7/12 payouts or completed milestones.
// Seal those one-time keys once on load so they are never paid a second time.
export function syncXpLedger(s:State,demo=false){
 const l=s.land
 if(!l||l.xpPaid!==undefined)return false
 const roster=readRoster(demo)
 if(!roster)return false
 const paid:string[]=[]
 const due=l.xpDue??[]
 const claims=roster.xpClaims??[]
 const mark=(key:string,done:boolean)=>{if(done&&!paid.includes(key))paid.push(key)}
 mark('q57',claims.includes('q57')||roster.wins.includes(3)||!due.includes('q57')&&(l.done.includes(57)||!!l.paid?.includes(57)||s.levels.castle>=3))
 mark('q98',claims.includes('q98')||roster.wins.includes(7)||!due.includes('q98')&&(l.done.includes(98)||!!l.paid?.includes(98)||s.levels.castle>=4))
 mark('bounty2',claims.includes('bounty2')||roster.wins.includes(12)||!due.includes('bounty2')&&l.rewards.includes(2))
 mark('q107',claims.includes('q107')||roster.wins.includes(12)||!due.includes('q107')&&(l.done.includes(107)||!!l.paid?.includes(107)||s.campaign.fixed.includes(22)))
 mark('q111',claims.includes('q111')||roster.wins.includes(12)||!due.includes('q111')&&(l.done.includes(111)||!!l.paid?.includes(111)||l.camp.includes(14)))
 l.xpPaid=paid
 if(l.xpDue?.length){
  l.xpDue=l.xpDue.filter(k=>!paid.includes(k))
  if(!l.xpDue.length)delete l.xpDue
 }
 return true
}

// Settle queued quest/bounty XP into the independent battle roster atomically,
// recording each one-time key on both saves so reloads, partial restores or
// early saves can never pay twice.
export function settleQuestXp(s:State,demo=false){
 const l=s.land
 if(!l)return 0
 syncXpLedger(s,demo)
 const pending=l.xpDue
 if(!pending?.length)return 0
 const roster=readRoster(demo)
 if(!roster)return 0
 const next=structuredClone(s)
 const nl=next.land!
 const paid=nl.xpPaid??=[]
 const claims=roster.xpClaims??=[]
 let gained=0
 for(const key of pending){
  const amount=claimXpAmount(key)
  if(amount>0&&!paid.includes(key)&&!claims.includes(key)){
   roster.experience+=amount
   gained+=amount
  }
  if(!paid.includes(key))paid.push(key)
  if(!claims.includes(key))claims.push(key)
 }
 if(claims.length)roster.xpClaims=claims
 delete nl.xpDue
 if(!validRoster(roster)||!replaceProgress(demo,next,roster))return 0
 l.xpPaid=paid
 delete l.xpDue
 return gained
}
