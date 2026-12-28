import {axis,bridgeZ,cityAt} from './city-plan.ts'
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
 4:shot(),5:shot([1,21.8],1.7,1.9,1.9),6:shot(),7:shot([6.8,20.28],1.4,1.5,1),
 9:shot([-5.9,-16.7],.85,1.9,1.9),10:shot(undefined,0,1),11:shot(),
 13:shot(),14:shot(),15:shot([-2.18,8.42],1.1,1.6,1),16:shot([-.65,18.72],1.05,1.5,.6),
 release:shot([-.9,-16.65],.85,.5,0),workers:shot(),20:shot(undefined,0,1),21:shot(undefined,0,.5),
 22:shot([6.7,20.6],1.1,1.5,1),26:shot([5.51,-14.8],.85,0,2.03),27:shot([-2.85,7.08],.85,0,2.31),
 28:shot([6.11,17.73],5,5,0),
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
 if(holdsTarget(s.dialogue)||s.dialogue==='16'&&s.line===0){s.phase='talk';return}
 s.phase=q?.at&&at>=0&&at<.9+q.hold?(at>.45+q.hold?'return':'pan'):'talk'
}
const smooth=(t:number)=>t*t*(3-2*t)
const clamp=(n:number)=>Math.max(0,Math.min(1,n))
const blend=(a:Point,b:Point,w:number):Point=>[a[0]+(b[0]-a[0])*w,a[1]+(b[1]-a[1])*w]
// The city has a diagonal camera. Keep the active group above the portraits
// by framing slightly in front of their feet along the road.
const offset=([x,z]:Point,a:number,b:number):Point=>[x+a,z+b]
// Keep the patrol on the bridge through the first beat of the farm pan.
const gateTalk=offset(cityAt(axis,bridgeZ),-1.26,.94)
const bridgeScale=.29
const farmTalk=offset(lots.farm.at,-3.37,6.72)
const terrace=offset(lots.castle.at,-1.93,5.35)
// A tower pan still targets the keep. Frame the stair landing for the
// exchange, leaving the map target unchanged when player control returns.
export function cityShot(s:State){
 if(s.dialogue==='32')return {at:gateTalk,scale:bridgeScale}
 if(s.dialogue==='34')return {at:offset(lots.farm.at,-3.25,4.86),scale:.79}
 if(s.dialogue==='37'){
  const w=smooth(clamp(s.beatTime/.5))
  return {at:blend(lots.farm.at,lots.castle.at,w),focus:blend(lots.farm.at,terrace,w),scale:1-.18*w}
 }
 if(s.dialogue!=='mill'&&s.dialogue!=='farm')return null
 const q=shots[s.dialogue],site=lots[s.dialogue].at
 // Leave the gate entirely out of frame before those same actors enter
 // from the southern road. The mill has its own wider opening shot.
 const from=blend(lots.castle.at,site,s.dialogue==='farm'?.75:.5)
 const wide=1+Math.hypot(site[0]-from[0],site[1]-from[1])/7
 const w=smooth(clamp((s.beatTime-(q.enter-.8))/.8))
 if(s.dialogue==='farm'){
  const leave=smooth(clamp(s.beatTime))
  return {at:blend(blend(gateTalk,from,leave),farmTalk,w),scale:bridgeScale+(wide-bridgeScale)*leave+(.84-wide)*w}
 }
 return {at:blend(from,offset(site,-3.48,.82),w),scale:wide+(.82-wide)*w}
}
export function holdsTarget(id:string){
 return id==='7'||id==='9'||id==='22'||id==='26'||id==='27'
}
export function shotFocus(s:State,jailer?:Point):Point|null{
 if(s.returnPan)return blend(s.returnPan.from,s.pos,smooth(clamp(s.returnPan.time/.5)))
 // A conversation across opposite ends of the corridor. Cut on the
 // speaker change rather than crossing two roofs in a single frame.
 if(s.dialogue==='31')return s.line===1?[s.pos[0],s.pos[1]+3.46]:[-4.86,15.62]
 if(s.dialogue==='shortage'||s.dialogue==='35')return [-4.02,15.96]
 if(s.dialogue==='6'){
  // Keep the captive and his escort above their portraits. The cutaway
  // begins and ends on the same group instead of snapping to the player's feet.
  const group:Point=[Math.min(1.1,s.pos[0]+1),21.8]
  if(s.line<4)return blend(s.pos,group,smooth(clamp(s.beatTime/.5)))
  const t=s.beatTime-lockup.panAt
  return blend(group,lockup.at!,smooth(clamp(Math.min(t/.45,(lockup.hold+.9-t)/.45))))
 }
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
 if(holdsTarget(s.dialogue)){
  // In the original Japanese takes, the invitation to look elsewhere
  // follows the first clause. Start the move in that audible pause.
  const from:Point=s.dialogue==='27'?[-4.74,15.54]:s.pos
  return blend(from,q.at,smooth(clamp(t/.5)))
 }
 if(s.dialogue==='16'){
  if(s.line===0)return blend(s.pos,q.at,smooth(clamp(t/.5)))
  const back=smooth(clamp(s.lineTime/.45))
  return back>=1?null:blend(q.at,s.pos,back)
 }
 if(s.dialogue==='28'&&s.phase!=='enter'){
  // Shift from the arriving pair to the registrar by the ledger and back
  // to the magistrate on his reply. The player has not walked anywhere.
  if(!s.line)return blend(jailer?[jailer[0],jailer[1]+1.4]:q.at,[-4.74,15.54],smooth(clamp((s.lineTime-3.1)/.66)))
  return blend([-4.74,15.54],[s.pos[0],s.pos[1]+2.75],smooth(clamp(s.lineTime/.65)))
 }
 if(t<0||t>q.hold+.9)return null
 const mix=smooth(Math.max(0,Math.min(1,t/.45,(q.hold+.9-t)/.45)))
 let [x,z]=q.at
 // The newly hired jailer starts by cell 1. The gate patrol is an
 // independent loop, not the character whose assignment has just begun.
 if(s.dialogue==='28'&&jailer){
  x=jailer[0];z=jailer[1]+1.4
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
