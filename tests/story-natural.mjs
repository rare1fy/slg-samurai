// node tests/story-natural.mjs [--hold] [--headless]
// Fresh Chrome profile, normal game clock and rendering. Build dist/ separately.
// Append to .local/natural-38/control.txt (one command per line):
// status | shot | pause | resume | tap 180 410 | key w 300 | px nodeId | stop
// --restore=<file> restores an unmodified autosave captured from a prior run.
// Timeout stops the operator, not the game. Manual input leaves the operator paused.
// NATURAL_ROOT sets the output folder. NATURAL_UNTIL stops at a playable
// step. NATURAL_SAVES and NATURAL_FRAMES capture unmodified autosaves and
// extra samples of the live scene, respectively.
import {chromium} from 'playwright-core'
import {appendFileSync,mkdirSync,readFileSync,writeFileSync,accessSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {setTimeout as sleep} from 'node:timers/promises'
import {posts,story} from '../src/design.ts'
import {washMud} from './inspection-input.mjs'

const entry=resolve(process.env.SAMURAI_HTML||'dist/index.html')
// --gate replays a real cold save through the first city dialogue and
// rice field victory. Record both ends of the cut, including renderer time.
const gateTest=process.argv.includes('--gate')
// --street ends at the first gate reply. --slow-street exercises late
// audio starts on that same route, still with the real clock and decoder.
const slowStreet=process.argv.includes('--slow-street')
const streetTest=slowStreet||process.argv.includes('--street')
const cover=gateTest||streetTest||!!process.env.NATURAL_FRAMES,frames=new Set()
const stopAt=gateTest?33:Number(process.env.NATURAL_UNTIL||38)
if(!Number.isInteger(stopAt)||stopAt<1||stopAt>38)throw Error('NATURAL_UNTIL must be 1–38')
accessSync(entry)
const start=Date.now()
const root=resolve(process.env.NATURAL_ROOT||'.local/natural-38'),dir=join(root,new Date(start).toISOString().replace(/[:.]/g,'-'))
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
const browser=await chromium.launch({channel:'chrome',headless:process.argv.includes('--headless'),args:['--enable-unsafe-swiftshader','--mute-audio']})
const viewport=gateTest?{width:320,height:568}:{width:360,height:740}
const recording=process.env.NATURAL_VIDEO?{dir,size:viewport}:undefined
const page=await browser.newPage({viewport,hasTouch:true,recordVideo:recording})
const restore=gateTest?'tests/fixtures/edo-cast/bridge-32.json':process.argv.find(k=>k.startsWith('--restore='))?.slice(10)
if(restore){
 const automatic=JSON.parse(readFileSync(restore,'utf8'))
 await page.addInitScript(save=>{if(location.protocol==='file:')for(const [key,data] of Object.entries(save))localStorage.setItem(key,data)},automatic)
 log('restored',{file:restore})
}
async function checkpoint(){
 const save=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('akamatsu-'))))
 if(!save['akamatsu-story-v2'])return
 const content=JSON.stringify(save)
 writeFileSync(join(dir,'auto.json'),content)
 if(process.env.NATURAL_SAVES){
  const s=JSON.parse(save['akamatsu-story-v2'])
  const file=['step',s.step,s.phase,s.dialogue||s.scene,s.line,s.leg].join('-').replace(/[^a-z0-9_-]/gi,'_')
  mkdirSync(join(dir,'saves'),{recursive:true})
  try{writeFileSync(join(dir,'saves',file+'.json'),content,{flag:'wx'})}catch(e){if(e.code!=='EEXIST')throw e}
 }
}
page.setDefaultTimeout(12000)
const voices=[],errors=[],cues=[],gates=new Set(),wins=new Set()
const streetEdges=new Map()
page.on('pageerror',e=>{errors.push(e.message);log('error',{message:e.message})})
page.on('console',m=>{if(m.type()==='error')log('console',{message:m.text().slice(0,300)})})
try{
 const cdp=await browser.newBrowserCDPSession()
 const {gpu}=await cdp.send('SystemInfo.getInfo')
 log('graphics',{renderer:gpu.auxAttributes?.glRenderer,webgl:gpu.featureStatus?.webgl,webgl2:gpu.featureStatus?.webgl2})
 await cdp.detach()
}catch(e){log('graphics-unknown',{message:e.message})}

// Optional voice-only recording of the street exchange, taken from the
// browser's live media tracks. Do not route music, game effects or the mic.
const captureStreet=streetTest&&!!process.env.NATURAL_VOICE_CAPTURE
if(captureStreet)await page.addInitScript(()=>{
 let ctx,mix,recorder
 const chunks=[],taps=[]
 document.addEventListener('pointerdown',()=>{
  ctx=new AudioContext()
  mix=ctx.createMediaStreamDestination()
  recorder=new MediaRecorder(mix.stream,{mimeType:'audio/webm;codecs=opus'})
  recorder.ondataavailable=e=>chunks.push(e.data)
  ctx.resume()
 },{once:true,capture:true})
 const play=HTMLMediaElement.prototype.play
 HTMLMediaElement.prototype.play=function(...args){
  if(recorder&&/^(arrival_street_[012]|arrival_gate_0)$/.test(this.dataset.voice)){
   if(recorder.state==='inactive')recorder.start()
   const stream=this.captureStream()
   const connect=()=>{
    if(!stream.getAudioTracks().length)return
    const input=ctx.createMediaStreamSource(stream)
    input.connect(mix)
    taps.push(input)
   }
   if(stream.getAudioTracks().length)connect()
   else stream.addEventListener('addtrack',connect,{once:true})
  }
  return play.apply(this,args)
 }
 window.streetRecording=async()=>{
  if(!recorder||recorder.state!=='recording')return null
  await new Promise(resolve=>{recorder.onstop=resolve;recorder.stop()})
  const url=await new Promise(resolve=>{
   const reader=new FileReader()
   reader.onload=()=>resolve(reader.result)
   reader.readAsDataURL(new Blob(chunks))
  })
  await ctx.close()
  return {url,count:taps.length}
 }
})
// Voice players are off-DOM. Listen without changing the request, its promise,
// the player's clock, the volume or the application's own handlers.
await page.exposeFunction('recordNaturalVoice',event=>{
 voices.push(event)
 log('voice',event)
})
await page.exposeFunction('recordStoryInput',event=>log('input',event))
// Observe the main thread through the first street reveal without touching
// the game's clock. Stop sampling once the street sequence is over.
if(process.env.NATURAL_RAID_TIMING)await page.addInitScript(()=>{
 const frames=window.raidIntervals=[],longFrames=window.raidLongFrames=[]
 let previous=0,start=0
 if(globalThis.PerformanceObserver?.supportedEntryTypes.includes('long-animation-frame')){
  new PerformanceObserver(list=>{
   for(const entry of list.getEntries()){
    if(!start||entry.startTime<start||entry.duration<100||!frames.length||entry.startTime>start+frames.at(-1)[0]+50)continue
    const scripts=entry.scripts.filter(s=>s.duration>10).map(s=>[s.invoker,s.sourceFunctionName,s.sourceCharPosition,Math.round(s.duration)])
    longFrames.push({at:Math.round(entry.startTime-start),duration:Math.round(entry.duration),scripts})
   }
  }).observe({type:'long-animation-frame'})
 }
 const record=()=>{
  const now=performance.now(),active=document.querySelector('main')?.dataset.phase==='raid'
  if(active){
   if(!start)start=now
   if(previous)frames.push([Math.round(now-start),Math.round(now-previous)])
   previous=now
  }else if(start)return
  requestAnimationFrame(record)
 }
 requestAnimationFrame(record)
})
await page.addInitScript(delays=>{
 for(const kind of ['pointerdown','pointerup','pointercancel','click'])document.addEventListener(kind,e=>{
  const story=document.querySelector('#story:not([hidden])'),target=e.target
  window.recordStoryInput({event:kind,ms:Math.round(performance.now()),pointer:e.pointerId,
   stamp:Math.round(e.timeStamp),step:document.querySelector('main')?.dataset.step,
   control:target.id||target.getAttribute('data-act')||target.tagName,
   xy:[Math.round(e.clientX),Math.round(e.clientY)],cue:story?.dataset.cue,ready:story?.classList.contains('ready'),
   glyphs:story?.querySelector('#say')?.textContent.length}).catch(()=>{})
 },true)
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
  const delay=delays?.[this.dataset.voice]
  const result=delay?new Promise((resolve,reject)=>setTimeout(()=>{
   if(!this.getAttribute('src'))return reject(new DOMException('Source cleared','AbortError'))
   play.apply(this,args).then(resolve,reject)
  },delay)):play.apply(this,args)
  result?.catch(e=>record(this,'failed',e.name))
  return result
 }
 media.pause=function(...args){
  if(watched.has(this)&&!this.paused&&!this.ended)record(this,'early-pause')
  return pause.apply(this,args)
 }
},slowStreet?{arrival_street_0:1700,arrival_street_1:3250,arrival_street_2:3900}:null)

// Only read rendered controls and data-* attributes. Position is used for
// movement but excluded from the phase signature so a blocked route times out.
function readScreen(){
 const find=q=>document.querySelector(q)
 const d=find('main')?.dataset??{}
 const pg=find('#prologue'),battle=find('#battle'),wash=find('#inspection')
 const px=window.samuraiInspect,screens=px?.screens||[],talk=find('#story:not([hidden])')
 const hits=screens.length?PXUI._ed.hits().filter(({sid,rect:r})=>PXUI.hitTest(r.x+r.w/2,r.y+r.h/2)===sid).map(({sid})=>[sid,PXUI.node(sid)._get('act')||'']):[]
 const acts=parent=>Array.from(parent?.querySelectorAll('[data-act]')??[],el=>el.dataset.act)
 return {
  step:d.step,task:d.task,scene:d.scene,phase:d.phase,leg:d.leg,post:d.post,position:d.position,
  opening:d.opening,stage:pg?.dataset.stage,gate:pg?.dataset.wait,pgLine:pg?.dataset.line,
  pgTalk:pg?.dataset.talk,pgTime:pg?.dataset.time,pgShot:pg?.dataset.shot,
  loading:!!find('#loading:not([hidden])'),wipe:!!find('#wipe:not([hidden])'),
  talk:d.talk,line:d.line,cue:talk?.dataset.cue,reading:!!talk,
  battle:battle?.dataset.phase,inspection:wash?.dataset.kind,
  modal:px?.page||'',panels:screens.filter(v=>!v.startsWith('home_')).join(' '),
  building:screens.includes('building_wheel'),guide:hits.some(([k,a])=>k==='home_quest_action'&&a==='令'),
  half:window.PXUI?.node('home_quest_text')?.vars?.v?.includes('1/2'),
  buttons:hits.map(([k,a])=>a||k),hits,markers:acts(find('#markers'))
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
  if(cmd==='px'&&a&&!/skip|speed|跳过/.test(a)){paused=true;await pxTap(a)}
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
async function pxTap(key){
 await drive()
 if(lastPress===key&&Date.now()-pressedAt<1100)return false
 const coords=await page.evaluate(k=>{
  if(k==='home_quest_action'&&document.querySelector('main').dataset.phase!=='play')return
  const b=document.querySelector('#pxui'),r=b.getBoundingClientRect()
  for(const {sid,rect:t} of PXUI._ed.hits()){
   if(k!==sid&&PXUI.node(sid)._get('act')!==k)continue
   const x=t.x+t.w/2,y=t.y+t.h/2
   if(PXUI.hitTest(x,y)===sid)return [r.x+x*2*r.width/b.width,r.y+y*2*r.height/b.height]
  }
 },key)
 if(!coords)return false
 await page.touchscreen.tap(...coords)
 lastPress=key;pressedAt=Date.now()
 log('px',{step:last.step,key,coords})
 return true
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
  if(streetTest&&s.pgLine==='arrival_gate_0'){
   finished=voices.some(v=>v.id===s.pgLine&&v.event==='ended')
   return
  }
  if(s.gate==='talk'&&Date.now()-changed>2500){
   const v=voices.findLast(x=>x.event!=='waiting')
   if(v&&['request','playing'].includes(v.event)&&Date.now()-changed<18000)return
   if(lastPress!==s.pgLine||Date.now()-pressedAt>3000){
    await page.touchscreen.tap(179,657);lastPress=s.pgLine;pressedAt=Date.now()
    log('continue',{line:s.pgLine})
   }
  }
  if(['horse','capture'].includes(s.gate)&&!gates.has(s.gate)&&Date.now()-changed>600){
   if(await tap('#prologue [data-action="'+s.gate+'"]'))gates.add(s.gate)
  }
  return
 }
 if(s.loading||s.wipe||s.talk||s.reading||s.phase==='enter'||s.phase==='raid')return drive()
 if(s.inspection==='wash'){
  await drive();log('wash');await washMud(page);return
 }
 if(s.panels.includes('ceremony_win')&&Date.now()-changed>1900){
  const target=s.hits.find(([id])=>id.startsWith('ceremony_win_')&&/next|close|continue|outside/.test(id))
  if(target&&await pxTap(target[0]))wins.add(i)
  return
 }
 if(s.battle){
  if(s.battle==='lost')return hold('battle lost')
  if(s.battle==='formation'){
   if(!deployed.has(i)){
    if(await tap('#battle [data-battle="auto"]'))deployed.add(i)
   }else await tap('#battle [data-battle="start"]')
  }
  if(s.battle==='won'&&!wins.has(i)&&Date.now()-changed>1800){
   await shot('victory-'+(i+1))
   if(await tap('#battle [data-battle="confirm"]'))wins.add(i)
  }
  return
 }
 if(i>=stopAt&&s.phase!=='enter'&&!s.talk&&!s.reading){
  finished=true
  return
 }
 if(!q)return drive()
 if(s.modal==='任务簿'&&s.buttons.includes('令')&&Date.now()-changed>800)return pxTap('令')
 if(s.phase==='bridge'){
  for(const cmd of ['接应','发令'])if(s.markers.includes(cmd))return tap('#markers [data-act="'+cmd+'"]')
  return drive()
 }
 if(s.building){
  const actions=s.hits.filter(([id])=>/^building_arc_\d+_item_\d+$/.test(id))
  if(actions.length===1&&Date.now()-changed>600)return pxTap(actions[0][0])
  return drive()
 }
 if(s.modal){
  if(s.modal==='staff-farm'&&i===36)return Date.now()-changed>3650&&pxTap('building_dispatch_close')
  for(const cmd of ['领取工人','派遣-'+q.where,'建造-'+q.where,'building_submit','ceremony_hire_next','ceremony_built_next','ceremony_reward_next']){
   if(s.hits.some(x=>x.includes(cmd))&&Date.now()-changed>750)return pxTap(cmd)
  }
  return drive()
 }
 if(s.phase!=='play')return drive()
 if([17,21,34].includes(i)&&s.scene==='city')return tap('#markers [data-act="prison"]')
 if(i===15)return tap('#markers [data-act="止水"]')
 const key=i+'-'+s.half
 if(i>0&&q.scene!==s.scene&&s.buttons.includes(q.scene))return pxTap(q.scene)
 if(i>0&&s.guide&&!guided.has(key)&&s.hits.some(([sid,act])=>sid==='home_quest_action'&&act==='令')&&Date.now()-changed>900){
  if(await pxTap('home_quest_action'))guided.add(key)
  return
 }
 if(q.scene!==s.scene)return drive()
 if(q.scene==='prison'&&s.post&&s.position)return walk(s)
 await drive()
 if(q.scene==='city'){
  if(s.markers.includes('建造-'+q.where)){
   if(await tap('#markers [data-act="建造-'+q.where+'"]'))guided.add(key)
   return
  }
  if(i===33&&guided.has(key)&&s.markers.includes('l-farm'))return
  if(s.markers.includes('staff-'+q.where))return tap('#markers [data-act="staff-'+q.where+'"]')
  const cmd=q.action==='defend'?'开战':q.action==='collect'?'collect-'+q.where:
   s.markers.includes('finish-'+q.where)?'finish-'+q.where:'l-'+q.where
  if(s.markers.includes(cmd))await tap('#markers [data-act="'+cmd+'"]')
 }
}
try{
 await page.goto(pathToFileURL(entry).href+'?pxinspect=1',{waitUntil:'domcontentloaded',timeout:120000})
 while(!page.isClosed()&&!stopping){
  try{
   last=await page.evaluate(readScreen)
   const {position,pgTime,pgShot,buttons,hits,markers,...state}=last
   const now=JSON.stringify(state)
   if(now!==signature){
    changed=Date.now();signature=now
    log('phase',{...state,position,pgShot,buttons,markers})
    if(last.step!=null&&!last.opening)await checkpoint()
    if(last.cue&&last.cue!==cues.at(-1))cues.push(last.cue)
   }
   if(streetTest&&last.stage==='arrival'&&!last.gate){
    const visible=await page.evaluate(()=>{
     const film=document.querySelector('.pg-film')
     if(!film)return []
     const frame=film.getBoundingClientRect()
     return Array.from(film.querySelectorAll('.street-talk:not([hidden])')).flatMap(b=>{
      if(Number(b.style.opacity)<.35)return []
      const r=b.getBoundingClientRect()
      return [[b.dataset.line||b.dataset.resident,Math.floor(Math.min(r.left-frame.left,frame.right-r.right))]]
     })
    })
    for(const [key,edge] of visible)streetEdges.set(key,Math.min(edge,streetEdges.get(key)??Infinity))
   }
   if(await commands(last))continue
   if(paused&&Date.now()-changed>600000){log('timeout',{reason:'10 minutes without input'});break}
   if(!paused&&Date.now()-changed>45000)await hold('no phase change in 45 seconds')
   // Sample only what the player can see, without advancing or freezing
   // the scene. Capture both the approach and the reply in a cutaway.
   if(cover&&!paused&&!finished&&!held&&(last.step||last.pgLine)&&!last.loading&&!last.wipe){
    const age=Date.now()-changed
    let id=''
    if(last.pgLine&&age>=440){
      id='opening-'+last.pgLine+'-'+(age>=1650?2:1)
     }else if(last.cue&&last.reading&&age>=630){
     const part=age>=4900?3:age>=2530?2:1
     id='dialog-'+last.cue+'-'+part
    }else if(last.battle==='fighting'||last.phase==='enter'||last.phase==='bridge'||last.phase==='raid'){
     id='action-'+[last.step,last.phase,last.battle||'',Math.floor(age/(last.battle?950:440))].join('-')
    }else if(last.phase==='play'||last.modal||last.inspection||last.battle){
     id='view-'+[last.step,last.phase,last.post,last.leg,last.scene,last.modal,last.battle,last.inspection,last.panels].filter(Boolean).join('-').replace(/[^\w\u4e00-\u9fff-]/g,'_')
    }
    if(id&&!frames.has(id)){frames.add(id);await shot(id)}
   }
   if(!paused&&!finished)await operate(last)
   if(finished&&!paused){
    if(process.env.NATURAL_RAID_TIMING){
     const [frames,long]=await page.evaluate(()=>[window.raidIntervals,window.raidLongFrames])
     if(long.length)log('street-long',{frames:long.slice(0,12)})
     const gaps=frames.map(([,n])=>n).sort((a,b)=>a-b)
     log('street-frames',{count:frames.length,elapsed:frames.at(-1)?.[0],median:gaps[Math.floor(gaps.length*.5)],max:gaps.at(-1),over100:frames.filter(([,n])=>n>100).slice(0,12)})
    }
    await shot('complete')
    log('complete',{step:last.step,gates:[...gates],wins:[...wins].map(i=>i+1),cues,
     ended:voices.filter(v=>v.event==='ended').length,
     review:voices.filter(v=>['early-pause','failed','error'].includes(v.event)),errors})
    if(captureStreet){
     const take=await page.evaluate(()=>window.streetRecording())
     log('capture',{voices:take?.count})
     if(take)writeFileSync(join(dir,'arrival.webm'),Buffer.from(take.url.split(',')[1],'base64'))
     if(take?.count!==4)process.exitCode=1
    }
    if(streetTest||(!restore&&gates.has('capture'))){
     const street=['arrival_street_0','arrival_street_1','arrival_street_2','arrival_gate_0']
     let previous=0
     const intervals=street.map(id=>{
      const take=voices.filter(v=>v.id===id)
      const start=take.find(v=>v.event==='request'),play=take.find(v=>v.event==='playing'),end=take.find(v=>v.event==='ended')
      const complete=start?.ms>=previous&&play?.ms>=start.ms&&end?.ms>=play.ms&&
       take.filter(v=>v.event==='request').length===1&&take.filter(v=>v.event==='ended').length===1&&
       !take.some(v=>['early-pause','failed','error'].includes(v.event))
      const gap=previous?start?.ms-previous:null
      previous=end?.ms
      return {id,complete,gap,lag:play?.ms-start?.ms,duration:end?.duration}
     })
     log('arrival',{slowStreet,intervals,minMargin:Object.fromEntries(streetEdges)})
     if(streetTest&&(!street.slice(0,3).every(id=>streetEdges.has(id))||[...streetEdges.values()].some(n=>n<0)))process.exitCode=1
     if(!intervals.every(v=>v.complete)||!gates.has('horse')||!gates.has('capture')||errors.length)process.exitCode=1
    }
    if(gateTest){
     const at=(id,event)=>voices.find(v=>v.id===id&&v.event===event)
     const end=at('bridge_5','ended'),request=at('32_0','request'),play=at('32_0','playing')
     const cuts=voices.filter(v=>['early-pause','failed','error'].includes(v.event))
     const complete=Array.from({length:7},(_,i)=>'32_'+i).concat(Array.from({length:6},(_,i)=>'bridge_'+i),'farm_0').every(id=>at(id,'ended'))
     const gap=play?.ms-end?.ms,lag=play?.ms-request?.ms
     log('gate',{gap,lag,start:play?.at,complete,interruptions:cuts.length})
     // Report hardware-sensitive delays for visual review, independently
     // of missing lines, overlaps and failures in the interaction sequence.
     if(gap>250||play?.at>.1)log('gate-timing-review',{gap,start:play?.at})
     if(!(gap>=0&&lag>=0&&complete&&wins.has(32))||cuts.length||errors.length)process.exitCode=1
    }
    if(!process.argv.includes('--hold'))break
    paused=true
   }
   if(!paused&&Date.now()>=nextShot)await shot('step-'+(last.step??'intro'))
  }catch(e){
   if(page.isClosed())break
   await hold(e.message)
  }
  await sleep(paused?400:held?45:125)
 }
}finally{
 log('stop',{finished,step:last?.step})
 if(!finished)process.exitCode=1
 const video=page.video()
 try{
  if(video){
   if(!page.isClosed())await page.close()
   await video.saveAs(join(dir,'play.webm'))
   await video.delete()
  }
 }finally{await browser.close()}
}
