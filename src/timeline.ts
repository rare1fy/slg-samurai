import {walkRoute} from './path.ts'
import {lots,posts,distance,along,type Point} from './design.ts'
import type {State} from './game.ts'
import {scenes} from './story.ts'

type Shot={enter:number,panAt:number,hold:number,at?:Point}
function shot(at?:Point,hold=.85,enter=0,panAt=enter):Shot{return {at,hold,enter,panAt}}
// Motion and text have separate clocks. A long sentence must not restart a pan.
export const shots:Record<string,Shot>={
 'a2-4':shot(undefined,0,1),'a1-1':shot(undefined,0,.5),'b3-3':shot(undefined,0,.4),
 0:shot(undefined,0,.9),2:shot([2.56,22.54]),3:shot(),
 4:shot(),5:shot([1,18.4],1.7,1.9,1.9),6:shot(),7:shot([6.8,20.28],1.4,1.5,1),
 9:shot([-5.9,-16.7],.85,1.9,1.9),10:shot(undefined,0,1),11:shot(),
 13:shot(),14:shot(),15:shot([-3.2,3.6],1.1,1.6,1),16:shot([-.65,18.72],1.05,1.5,.6),
 release:shot([-.9,-16.65],.85,.5,0),workers:shot(),20:shot(undefined,0,1),21:shot(undefined,0,.5),
 22:shot([6.7,20.6],1.1,1.5,1),28:shot([1.42,24.1],5,5,0),27:shot([-3.1,5.4]),
 32:shot([0,18.1]),37:shot(undefined,0,.5),mill:shot(undefined,0,4.8),farm:shot(undefined,0,3.6)
}
// These exchanges change the focus after a specific line. Keep the action
// on hold until the player reaches that line, even on a restored save.
const firstCell=shot([-3.35,5.25],.85,1)
const lockup=shot([6.7,20.65],.85,1.53,0)
function currentShot(s:State){
 if(s.dialogue==='15'&&!s.line||s.dialogue==='7'&&s.line<4)return undefined
 if(s.dialogue==='15'&&s.pipeRun)return {...shots[15],enter:1.6+s.pipeRun.duration}
 if(s.dialogue==='3'&&s.line>=2)return firstCell
 if(s.dialogue==='6'&&s.line>=4)return lockup
 return shots[s.dialogue]
}
export function resetShot(s:State){
 if(s.dialogue==='15'&&s.step===15&&!s.pipeRun){
  const route=walkRoute(s.pos,posts.cell.gate)
  const length=route.slice(1).reduce((n,p,i)=>n+distance(p,route[i]),0)
  if(length>0)s.pipeRun={route,duration:length/6}
 }
 s.beatTime=0;s.lineTime=0
 s.phase=currentShot(s)?.enter?'enter':'talk'
}
export function updateShot(s:State,dt:number){
 if(s.returnPan){
  s.returnPan.time+=dt
  if(s.returnPan.time>=.5||s.dialogue)delete s.returnPan
 }
 if(!s.dialogue)return
 const q=currentShot(s)
 const prev=s.beatTime
 s.beatTime+=dt
 if(s.dialogue==='15'&&s.line>0&&s.pipeRun&&s.beatTime>1.6){
  s.pos=along(s.pipeRun.route,Math.min(1,(s.beatTime-1.6)/s.pipeRun.duration))
 }
 if(q&&s.beatTime<q.enter){s.phase='enter';return}
 s.lineTime+=s.beatTime-Math.max(prev,q?.enter||0)
 const at=s.beatTime-(q?.panAt||0)
 if(['7','9','22'].includes(s.dialogue)||s.dialogue==='16'&&s.line===0){s.phase='talk';return}
 s.phase=q?.at&&at>=0&&at<.9+q.hold?(at>.45+q.hold?'return':'pan'):'talk'
}
const smooth=(t:number)=>t*t*(3-2*t)
const clamp=(n:number)=>Math.max(0,Math.min(1,n))
const blend=(a:Point,b:Point,w:number):Point=>[a[0]+(b[0]-a[0])*w,a[1]+(b[1]-a[1])*w]
// Fit the opening view to the two locations in our city. The attacker's
// movement remains on the local animation clock, independent of subtitle taps.
export function cityShot(s:State){
 if(s.dialogue==='37')return {at:blend(lots.farm.at,lots.castle.at,smooth(clamp(s.beatTime/.5))),scale:1}
 if(s.dialogue!=='mill'&&s.dialogue!=='farm')return null
 const q=shots[s.dialogue],site=lots[s.dialogue].at
 const from=blend(lots.castle.at,site,.5)
 const wide=1+Math.hypot(site[0]-from[0],site[1]-from[1])/7
 const w=smooth(clamp((s.beatTime-(q.enter-.8))/.8))
 return {at:blend(from,site,w),scale:wide+(1-wide)*w}
}
export function shotFocus(s:State):Point|null{
 if(s.returnPan)return blend(s.returnPan.from,s.pos,smooth(clamp(s.returnPan.time/.5)))
 if(s.dialogue==='6'&&s.line<4)return blend(s.pos,[s.pos[0]+1,s.pos[1]+1.5],smooth(clamp(s.beatTime/.5)))
 if(s.approach&&s.approach.time<2){
  const t=s.approach.time
  return blend(s.pos,posts.office.at,smooth(clamp(Math.min(t/1.5,(2-t)/.5))))
 }
 if(s.office){
  // Hold both sides of the desk in frame while the magistrate circles
  // left and the prisoner walks right through the grille.
  const {time,returning}=s.office
  const pan=returning?(2.1-time)/1.05:(time-1.1)/1.05
  if(pan>0)return blend(s.pos,[14.66,20.23],smooth(clamp(pan)))
 }
 const q=currentShot(s)
 if(s.step===15&&(s.dialogue!=='15'||s.line>0)||s.dialogue==='16'&&s.beatTime<.6){
  // Hold the leak in view as the officer runs in, then wait for the tap.
  const w=s.step===15?(s.dialogue==='15'?smooth(clamp((s.beatTime-1)/.6)):1):1-smooth(clamp(s.beatTime/.6))
  return blend(s.pos,shots[15].at!,w)
 }
 if(!q?.at)return null
 const t=s.beatTime-q.panAt
 // Crowd, hearing-room, and Chiyo's urgent Step 16 report hold on their speaker until the line advances.
 if(s.dialogue==='7'||s.dialogue==='22'||s.dialogue==='9'){
  return blend(s.pos,q.at,smooth(clamp(t/.5)))
 }
 if(s.dialogue==='16'){
  if(s.line===0)return blend(s.pos,q.at,smooth(clamp(t/.5)))
  const back=smooth(clamp(s.lineTime/.45))
  return back>=1?null:blend(q.at,s.pos,back)
 }
 if(t<0||t>q.hold+.9)return null
 const mix=smooth(Math.max(0,Math.min(1,t/.45,(q.hold+.9-t)/.45)))
 let [x,z]=q.at
 if(s.dialogue==='28'){
  const u=Math.min(1,t/5)
  x+=Math.max(0,u-.65)*6.2;z-=Math.min(1,u/.7)*4.71
 }
 return [s.pos[0]+(x-s.pos[0])*mix,s.pos[1]+(z-s.pos[1])*mix]
}
export function migrateShot(s:State){
 if(s.step===0){
  // Old slots had already marked the entire exchange read at the gate.
  s.seen=s.seen.filter(id=>id!=='0')
  if(s.dialogue==='0'&&s.line>0){s.dialogue='';s.line=0;s.phase='talk'}
 }
 // Legacy hand-offs used two non-contiguous lines of the same exchange.
 if(s.step===1&&s.dialogue==='0'){s.dialogue='1';s.line=0}
 if(s.step===17&&s.scene==='prison'&&s.dialogue==='17'){s.dialogue='release';s.line=0}
 if(s.dialogue&&!scenes[s.dialogue])s.dialogue=''
 if(s.dialogue)s.line=Math.max(0,Math.min(s.line,scenes[s.dialogue].lines.length-1))
 if(s.step!==0)delete s.approach
 if(!s.phase)resetShot(s)
}
