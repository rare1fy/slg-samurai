import {fitSpeech} from './speech-fit.ts'
import {cast,residents,scenes} from './story'
import {resetShot} from './timeline.ts'
import {subtitleLanguage} from './lines.ts'
import {prepareVoice,speak,stopVoice,voiceClock,voicePending} from './voice.ts'
import {preparePortrait} from './engine/portraits.ts'
import type {State} from './game'

const element=(id:string)=>document.getElementById(id)!
const layer=element('story'),say=element('say'),more=element('more')
let key='',chars:string[]=[],age=0,shown=0,idle=0,manual=false
let press:{key:string,id:number,skip:boolean,typing:boolean}|null=null
// The outgoing HUD and the entering speech panel can share the same
// fingertip. Arm the panel after story-enter, only when it was hidden.
let armAt=0
const speed=32
function show(n:number){
 if(shown===n)return
 shown=n
 say.textContent=chars.slice(0,n).join('')
 say.dataset.unread=chars.slice(n).join('')
 fitSpeech(say,chars.join(''))
 const ready=shown===chars.length
 layer.classList.toggle('ready',ready)
 say.setAttribute('aria-busy',String(!ready))
 more.textContent=ready?'点击任意处继续':'点击显示全文'
}
function reveal(){
 if(!key||layer.hidden)return
 manual=true
 show(chars.length)
}

function prepareLine(scene:string,index:number,step:number,audible=true){
 const line=scenes[scene]?.lines[index]
 if(!line)return
 preparePortrait(line[0],scene,index,step)
 if(audible&&!(line[0] in residents))prepareVoice('story',scene+'_'+index)
}

// Warm one first take during movement, payment or a modal confirmation.
// Subsequent lines use the current speaker's playback time for lookahead.
export function prepareHandoff(s:State){
 if(s.incident){
  if(s.bridgeEntry==='contact')prepareVoice('incident','bridge_0')
  return
 }
 if(s.dialogue){
  prepareLine(s.dialogue,s.line,s.step)
  return
 }
 if(s.step>=38)return
 if(s.step===0){prepareLine('1',0,1);return}
 if(s.step===1){prepareVoice('incident','street_0');return}
 if(s.step===31){prepareLine('shortage',0,s.step);return}
 if(s.bridgeEntry==='progress'){prepareVoice('incident','bridge_0');return}
 if(s.step===17&&s.scene==='city'){prepareLine('release',0,s.step);return}
 const next=s.step===17&&s.leg<2?s.progress===0?'first':'workers':
   s.step===18&&!s.seen.includes('rebuild')?'rebuild':
   s.step===16&&!s.seen.includes('mill')?'mill':
   s.step===32&&!s.seen.includes('farm')?'farm':String(s.step+1)
 if(scenes[next]&&!s.seen.includes(next))prepareLine(next,0,Number(next)||s.step)
}

export function nextLine(s:State,skip=false){
 const id=s.dialogue,scene=scenes[id]
 if(!scene||layer.hidden)return ''
 press=null
 if(!skip&&shown<chars.length){reveal();return ''}
 stopVoice('story')
 // At the roadblock only the guard is heard. The two replies are staged
 // in the hall, with the clerk and the returning magistrate in shot.
 if(!skip&&id!=='riot'&&s.line+1<scene.lines.length){
  s.line++
  if(id==='3'&&s.line===2||id==='6'&&s.line===4||id==='7'&&s.line===4||id==='15'&&s.line===1){
   resetShot(s)
   paint(s,0,false)
  }else paint(s,0)
  return ''
 }
 if(!s.seen.includes(id))s.seen.push(id)
 s.dialogue=''
 s.line=0
 paint(s,0)
 return id
}

export function paint(s:State,dt:number,visible=true,audible=true){
 const scene=scenes[s.dialogue]
 if(!scene||!visible){
  if(!layer.hidden||key)stopVoice('story')
  if(scene)prepareLine(s.dialogue,s.line,s.step)
  layer.hidden=true
  if(!scene)key=''
  press=null
  delete layer.dataset.cue
  return false
 }
 const id=s.dialogue+'_'+s.line
 if(key!==id||layer.hidden){
  if(key!==id){
   const [speaker,line]=scene.lines[s.line],[name,job]=cast[speaker]
   layer.classList.toggle('left',speaker==='lord')
   layer.dataset.tone=/[！!]/.test(line)?'urgent':/[？?]/.test(line)?'question':'plain'
   element('who').textContent=name
   element('office').textContent=job
   const resident=speaker in residents
   layer.classList.toggle('resident',resident)
   element('episode').textContent=resident?(subtitleLanguage==='ja'?'町の声':'街坊所见'):scene.title
   const split=s.dialogue==='3'?2:s.dialogue==='6'?4:0
   const first=split&&s.line>=split?split:0
   const last=s.dialogue==='riot'?1:split&&s.line<split?split:scene.lines.length
   element('counter').textContent=(s.line-first+1)+' / '+(last-first)
   chars=Array.from(line)
   age=idle=0
   shown=-1
   manual=false
  }
  if(layer.hidden)armAt=performance.now()+200
  key=layer.dataset.cue=id
  layer.hidden=false
  if(audible&&!(scene.lines[s.line][0] in residents))speak('story',id)
  if(s.dialogue!=='riot')prepareLine(s.dialogue,s.line+1,s.step,audible)
 }
 if(document.hidden)return false
 if(shown<chars.length){
  age+=dt
  show(Math.min(chars.length,1+Math.floor(age*speed)))
  return false
 }
 // Count reading time concurrently with audio. Preserve manual reading and
 // give silent, failed or blocked lines the full five seconds.
 if(manual||press)return false
 age+=dt
 if(voicePending('story',id)){idle=0;return false}
 idle+=Math.min(.25,dt)
 if(!voiceClock(id)?.completed)return idle>=5
 return idle>=.25&&age>=chars.length/speed+1
}

// Capture on the document so that the letterbox, both shoulders, the scene,
// and the subtitle all use the same action. The new scene never sees this tap.
export function watchDialogue(advance:(skip:boolean)=>void){
 const overButton=(e:Event)=>e.target instanceof Element?e.target.closest('button,[data-act],[data-case]'):null
 const clear=()=>{press=null}
 document.addEventListener('pointerdown',e=>{
  if(e.isPrimary===false||e.button!==0)return
  clear()
  if(!key||layer.hidden)return
  const control=overButton(e)
  if(control&&control!==element('pass'))return
  if(!control&&e.timeStamp<armAt)return
  press={key,id:e.pointerId,typing:shown<chars.length,skip:control===element('pass')}
 },true)
 document.addEventListener('pointercancel',e=>{if(press?.id===e.pointerId)clear()},true)
 document.addEventListener('pointerup',e=>{
  const p=press
  if(p&&p.id===e.pointerId)setTimeout(()=>{if(p===press)clear()},500)
 },true)
 window.addEventListener('blur',clear)
 document.addEventListener('click',e=>{
  if(!key||layer.hidden||e.button!==0)return
  const p=press,control=overButton(e)
  clear()
  if(control&&control!==element('pass'))return
  const skip=control===element('pass')
  // Chrome can deliver a touch click with detail=0 after the previous
  // control has already handed off on pointerup. Only accept a pointer tap
  // that started on this same line. Keep keyboard/AT activation working.
  const pointer=e.detail!==0||('pointerType' in e&&!!e.pointerType)||
   (e as MouseEvent&{sourceCapabilities?:{firesTouchEvents?:boolean}}).sourceCapabilities?.firesTouchEvents
  if((p||pointer)&&(!p||p.key!==key||p.skip!==skip))return
  e.preventDefault()
  e.stopImmediatePropagation()
  // The last glyph may have appeared between pointerdown and click.
  if(!skip&&p?.typing){reveal();return}
  advance(skip)
 },true)
}
