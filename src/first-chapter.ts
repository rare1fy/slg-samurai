import type {State} from './game.ts'
import type {CaseState} from './judgment.ts'
import {campClock} from './field-status.ts'

// The chapter spans the bridge, farm and first investigation. Its timer
// belongs to the original chapter, independent of the later siege clock.
export function startFirstChapter(t:CaseState,now=Date.now()){
 if(!Number.isFinite(t.firstUntil))t.firstUntil=now+86400000
}
export function firstChapterClock(t?:CaseState,now=Date.now()){
 return campClock(Math.max(0,Math.ceil(((t?.firstUntil??0)-now)/1000)))
}
export function firstChapterNotice(s:State,now=Date.now()){
 const t=s.trial
 return !!t&&!t.done&&!t.chapterPaid&&(t.firstUntil??0)>now&&
  (s.scene==='city'||s.scene==='prison')&&!s.bridgeEntry&&!s.incident&&
  s.step>=32&&s.step<=38&&['inspect','judge','pledge'].includes(t.phase)
}
export function firstChapterGoals(s:State){
 const t=s.trial
 // Older saves may already be past the chapter, with no individual flags.
 const past=s.step>38||!!s.land?.done.length||!!t?.done
 const defended=past||s.step>=33
 const recruited=defended||s.step===32&&s.hero>=2
 const convicted=past||s.step===38&&(t?.phase==='pledge'||t?.phase==='scout')
 const joined=past||convicted&&t?.phase==='scout'&&(!s.land||s.land.members.includes(170))
 return [recruited,defended,convicted,joined]
}

// The receipt can be the last persisted frame if the player exits during
// payout. Never present a second payment button for that frame.
export function firstChapterStop(t:CaseState){
 if(t.mineStop==='tasks'||t.mineStop==='gifts')return t.chapterPaid?'gifts':'tasks'
 return t.chapterPaid?'meeting':'return'
}
