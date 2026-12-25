// node tests/story-natural.mjs [--hold]
// Fresh Chrome profile, normal game clock and rendering. Build dist/ separately.
// Append to .local/natural-38/control.txt (one command per line):
// status | shot | pause | resume | tap 180 410 | key w 300 | stop
// Timeout stops the operator, not the game. Manual input leaves the operator paused.
import {chromium} from 'playwright-core'
import {appendFileSync,mkdirSync,readFileSync,writeFileSync,accessSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {setTimeout as sleep} from 'node:timers/promises'
import {posts,story} from '../src/design.ts'
import {washMud} from './inspection-input.mjs'

const entry=resolve('dist/index.html')
accessSync(entry)
const start=Date.now()
const root=resolve('.local/natural-38'),dir=join(root,new Date(start).toISOString().replace(/[:.]/g,'-'))
mkdirSync(dir,{recursive:true})
const control=join(root,'control.txt')
appendFileSync(control,'')
let history=readFileSync(control,'utf8')
writeFileSync(join(root,'current.txt'),dir+'\n')
const stamp=()=>((Date.now()-start)/1000).toFixed(3)
const log=(kind,data={})=>{
 const time=stamp(),line='['+time+'s] '+kind+' '+JSON.stringify(data)
 appendFileSync(join(dir,'events.log'),line+'\n')
 appendFileSync(join(dir,'events.jsonl'),JSON.stringify({seconds:+time,kind,...data})+'\n')
 if(kind!=='voice'||['failed','early-pause','error'].includes(data.event))console.log(line)
}
log('start',{entry,dir,control})
const browser=await chromium.launch({channel:'chrome',headless:false})
const page=await browser.newPage({viewport:{width:360,height:740},hasTouch:true})
page.setDefaultTimeout(12000)
const voices=[],errors=[],cues=[],gates=new Set(),wins=new Set()
page.on('pageerror',e=>{errors.push(e.message);log('error',{message:e.message})})
page.on('console',m=>{if(m.type()==='error')log('console',{message:m.text().slice(0,300)})})
try{
 const cdp=await browser.newBrowserCDPSession()
 const {gpu}=await cdp.send('SystemInfo.getInfo')
 log('graphics',{renderer:gpu.auxAttributes?.glRenderer,webgl:gpu.featureStatus?.webgl,webgl2:gpu.featureStatus?.webgl2})
 await cdp.detach()
}catch(e){log('graphics-unknown',{message:e.message})}

// Voice players are off-DOM. Listen without changing the request, its promise,
// the player's clock, the volume or the application's own handlers.
await page.exposeFunction('recordNaturalVoice',event=>{
 voices.push(event)
 log('voice',event)
})
await page.addInitScript(()=>{
 const watched=new WeakSet(),media=HTMLMediaElement.prototype
 const play=media.play,pause=media.pause
 function record(a,event,reason){
  window.recordNaturalVoice({event,id:a.dataset.voice,ms:Math.round(performance.now()),
   at:+a.currentTime.toFixed(3),duration:Number.isFinite(a.duration)?+a.duration.toFixed(3):null,
   hidden:document.hidden,reason}).catch(()=>{})
 }
 media.play=function(...args){
  if(!this.dataset.voice)return play.apply(this,args)
  if(!watched.has(this)){
   watched.add(this)
   for(const type of ['playing','waiting','ended','error'])this.addEventListener(type,()=>record(this,type))
  }
  record(this,'request')
  const result=play.apply(this,args)
  result?.catch(e=>record(this,'failed',e.name))
  return result
 }
 media.pause=function(...args){
  if(watched.has(this)&&!this.paused&&!this.ended)record(this,'early-pause')
  return pause.apply(this,args)
 }
})

// Only read rendered controls and data-* attributes. Position is used for
// movement but excluded from the phase signature so a blocked route times out.
function readScreen(){
 const find=q=>document.querySelector(q)
 const d=find('main')?.dataset??{}
 const pg=find('#prologue'),battle=find('#battle'),wash=find('#inspection')
 const sheet=find('#sheet:not([hidden])'),talk=find('#story:not([hidden])')
 const acts=parent=>Array.from(parent?.querySelectorAll('[data-act]')??[],el=>el.dataset.act)
 return {
  step:d.step,task:d.task,scene:d.scene,phase:d.phase,leg:d.leg,post:d.post,position:d.position,
  opening:d.opening,stage:pg?.dataset.stage,gate:pg?.dataset.wait,pgLine:pg?.dataset.line,
  pgTalk:pg?.dataset.talk,pgTime:pg?.dataset.time,pgShot:pg?.dataset.shot,
  loading:!!find('#loading:not([hidden])'),wipe:!!find('#wipe:not([hidden])'),
  talk:d.talk,line:d.line,cue:talk?.dataset.cue,reading:!!talk,
  battle:battle?.dataset.phase,inspection:wash?.dataset.kind,
  modal:sheet?.querySelector('#heading')?.textContent??(sheet?'open':''),
  building:!!find('#building-menu:not([hidden]) button'),
  guide:!!find('#hud [data-act="令"]'),half:find('#hud')?.textContent.includes('1/2'),
  buttons:acts(sheet),markers:acts(find('#markers'))
 }
}
let last,signature='',changed=Date.now(),nextShot=0,paused=false,stopping=false,finished=false
let held='',route=[],goal='',lastPress='',pressedAt=0
const guided=new Set(),deployed=new Set()
async function drive(next=''){
 if(next===held)return
 if(held)await page.keyboard.up(held)
 held=''
 if(next){await page.keyboard.down(next);held=next}
}
async function shot(label){
 const file=stamp().padStart(9,'0')+'-'+label+'.jpg'
 try{
  await page.screenshot({path:join(dir,file),type:'jpeg',quality:87,timeout:10000})
  log('shot',{file})
 }catch(e){log('shot-error',{message:e.message})}
 nextShot=Date.now()+10000
}
async function hold(reason){
 paused=true;goal=''
 await drive()
 log('hold',{reason,screen:last,control})
 await shot('hold')
}
async function commands(s){
 let text
 try{text=readFileSync(control,'utf8')}catch{return}
 if(text===history)return
 const delta=text.startsWith(history)?text.slice(history.length):text
 history=text
 for(const row of delta.trim().split(/\r?\n/)){
  const [cmd,a,b]=row.trim().split(/\s+/)
  if(!cmd)continue
  log('control',{cmd,a,b})
  if(cmd==='stop'){stopping=true;return}
  if(cmd==='status')log('status',{paused,screen:s})
  if(cmd==='shot')await shot('manual')
  if(cmd==='pause')await hold('manual')
  if(cmd==='resume'){paused=false;goal='';changed=Date.now();lastPress=''}
  if(cmd==='tap'||cmd==='key'){
   paused=true;goal='';await drive()
   const now=await page.evaluate(readScreen)
   if(now.reading||now.talk||now.phase==='enter'){log('blocked',{reason:'dialogue'});continue}
   if(cmd==='key'&&/^[wasd]$/.test(a)&&+b>0&&+b<=3000){
    await drive(a);try{await sleep(+b)}finally{await drive()}
   }
   if(cmd==='tap'&&Number.isFinite(+a)&&Number.isFinite(+b)){
    const allowed=await page.evaluate(([x,y])=>{
     const el=document.elementFromPoint(x,y)
     return !!el&&!el.closest('#story,[data-action=skip],[data-battle=skip],[data-battle=speed],[data-act=跳过事件]')&&
      (!document.querySelector('#prologue')||!!el.closest('[data-action=horse],[data-action=capture]'))
    },[+a,+b])
    if(allowed)await page.touchscreen.tap(+a,+b)
    else log('blocked',{reason:'protected control'})
   }
  }
 }
 return true
}
async function tap(selector){
 await drive()
 if(lastPress===selector&&Date.now()-pressedAt<1400)return false
 const button=page.locator(selector).first()
 if(!await button.isVisible()||!await button.isEnabled())return false
 try{
  await button.tap({timeout:3000})
  lastPress=selector;pressedAt=Date.now()
  log('tap',{step:last.step,selector})
  return true
 }catch(e){
  // Animated map pins may still be moving. Re-read before trying again.
  if(e.name!=='TimeoutError')throw e
  log('tap-wait',{selector})
  return false
 }
}
async function walk(s){
 const [x,z]=s.position.split(',').map(Number),[a,b]=posts[s.post].gate
 const key=[s.step,s.leg,s.post,s.half].join('/')
 if(goal!==key){
  goal=key
  // Same aisle and office waypoints as tests/move.mjs, with actual key presses.
  route=s.step==='0'?(x>8.64?[[13.58,16.12],[a,b]]:[[0,16.12],[13.58,16.12],[a,b]]):
   s.step==='1'&&x>8.64?[[x,16.12],[2.9,16.12],[2.9,b],[a,b]]:
   Math.abs(z-b)>1?[[0,z],[0,b],[a,b]]:[[a,b]]
  log('walk',{key,from:[x,z],route})
 }
 while(route.length&&Math.hypot(x-route[0][0],z-route[0][1])<(route.length===1?.48:.31))route.shift()
 if(!route.length)return drive()
 const dx=route[0][0]-x,dz=route[0][1]-z
 await drive(Math.abs(dx)>Math.abs(dz)?dx>0?'d':'a':dz>0?'s':'w')
}
async function operate(s){
 const i=Number(s.step),q=story[i]
 if(s.opening||s.stage){
  if(['horse','capture'].includes(s.gate)&&!gates.has(s.gate)){
   if(await tap('#prologue [data-action="'+s.gate+'"]'))gates.add(s.gate)
  }
  return
 }
 if(s.loading||s.wipe||s.talk||s.reading||s.phase==='enter'||s.phase==='raid')return drive()
 if(s.inspection==='wash'){
  await drive();log('wash');await washMud(page);return
 }
 if(s.battle){
  if(s.battle==='lost')return hold('battle lost')
  if(s.battle==='formation'){
   if(!deployed.has(i)){
    if(await tap('#battle [data-battle="auto"]'))deployed.add(i)
   }else await tap('#battle [data-battle="start"]')
  }
  if(s.battle==='won'&&!wins.has(i)){
   await shot('victory-'+(i+1))
   if(await tap('#battle [data-battle="confirm"]'))wins.add(i)
  }
  return
 }
 if(i===story.length&&s.modal){
  finished=true
  return
 }
 if(!q)return drive()
 if(i===32&&s.modal)return tap('#sheet .duty-row.present[data-number="33"] .duty-act')
 if(s.phase==='bridge'){
  for(const cmd of ['接应','发令'])if(s.markers.includes(cmd))return tap('#markers [data-act="'+cmd+'"]')
  return drive()
 }
 if(s.modal){
  for(const cmd of ['领取工人','派遣-'+q.where,'建造-'+q.where]){
   if(s.buttons.includes(cmd))return tap('#sheet button[data-act="'+cmd+'"]')
  }
  return drive()
 }
 if(s.building)return tap('#building-menu button:only-of-type')
 if(s.phase!=='play')return drive()
 if([17,21,34].includes(i)&&s.scene==='city')return tap('#markers [data-act="prison"]')
 if(i===15)return tap('#markers [data-act="止水"]')
 const key=i+'-'+s.half
 if(i>0&&s.guide&&!guided.has(key)){
  if(await tap('#hud [data-act="令"]'))guided.add(key)
  return
 }
 if(q.scene!==s.scene)return drive()
 if(q.scene==='prison'&&s.post&&s.position)return walk(s)
 await drive()
 if(q.scene==='city'){
  const cmd=q.action==='defend'?'开战':q.action==='collect'?'collect-'+q.where:
   s.markers.includes('finish-'+q.where)?'finish-'+q.where:'l-'+q.where
  if(s.markers.includes(cmd))await tap('#markers [data-act="'+cmd+'"]')
 }
}
try{
 await page.goto(pathToFileURL(entry).href,{waitUntil:'domcontentloaded',timeout:120000})
 while(!page.isClosed()&&!stopping){
  try{
   last=await page.evaluate(readScreen)
   const {position,pgTime,pgShot,buttons,markers,...state}=last
   const now=JSON.stringify(state)
   if(now!==signature){
    changed=Date.now();signature=now
    log('phase',last)
    if(last.cue&&last.cue!==cues.at(-1))cues.push(last.cue)
   }
   if(await commands(last))continue
   if(!paused&&Date.now()-changed>120000)await hold('no phase change in 120 seconds')
   if(!paused&&!finished)await operate(last)
   if(finished&&!paused){
    await shot('complete')
    log('complete',{step:last.step,gates:[...gates],wins:[...wins].map(i=>i+1),cues,
     ended:voices.filter(v=>v.event==='ended').length,
     review:voices.filter(v=>['early-pause','failed','error'].includes(v.event)),errors})
    if(!process.argv.includes('--hold'))break
    paused=true
   }
   if(Date.now()>=nextShot)await shot('step-'+(last.step??'intro'))
  }catch(e){
   if(page.isClosed())break
   await hold(e.message)
  }
  await sleep(paused?400:held?45:125)
 }
}finally{
 log('stop',{finished,step:last?.step})
 if(!finished)process.exitCode=1
 await browser.close()
}
