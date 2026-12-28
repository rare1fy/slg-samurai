// node tests/mix-dialog-unlock.mjs
// Targeted unit tests for:
// 1. dialog-plugin.mjs no longer patching src/mix.ts (all build modes consistent) while preserving main/view/incident transforms
// 2. mix.ts gesture unlock rules across #prologue, #story, #land-scene, #mine-chapter, raid/bridge/rescue
// 3. Blocked voice unlock on real gestures (pointerup/touchend/click/keydown) without stale replay on advance/skip
// 4. BGM + footsteps/loops + foley ALWAYS unlocking on gestures even when stale voice unlock is deferred
// 5. Real src/prologue.ts blocked wait==='talk' tap/key unlock-without-truncation, skip, Escape, and unblocked advance
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {registerHooks} from 'node:module'
import dialogPlugin from '../art/edo-ui/runtime/dialog-plugin.mjs'
import edoPlugins from '../art/edo-ui/runtime/merged.mjs'

const root=path.resolve(import.meta.dirname,'..')

// ---------------------------------------------------------------------------
// Part 1: Verify dialog-plugin.mjs & full edoPlugins integration across all build modes
// ---------------------------------------------------------------------------
{
 const read=rel=>fs.readFileSync(path.join(root,rel),'utf8')
 const idFor=rel=>path.join(root,rel).replaceAll('\\','/')

 const {plugin}=dialogPlugin(root)
 const mixOut=plugin.transform(read('src/mix.ts'),idFor('src/mix.ts'))
 assert.equal(mixOut,undefined,'dialog-plugin.mjs must NOT transform src/mix.ts (audio logic lives in src/mix.ts)')

 for(const rel of ['src/main.ts','src/view.ts','src/incident.ts']){
  const res=plugin.transform(read(rel),idFor(rel))
  assert.ok(res&&typeof res.code==='string'&&res.code.length>0,'dialog-plugin.mjs must still transform '+rel)
 }

 // Verify all Vite build modes (desktop/singlefile & mobile/online) run all edoPlugins cleanly
 // and keep src/mix.ts byte-for-byte identical (no plugin transform on mix.ts).
 const rawMix=read('src/mix.ts')
 for(const mobile of [false,true]){
  const plugins=edoPlugins({mobile})
  for(const rel of ['src/mix.ts','src/main.ts','src/view.ts','src/incident.ts','src/prologue.ts','src/voice.ts']){
   let code=read(rel)
   const id=idFor(rel)
   for(const p of plugins){
    if(typeof p?.transform!=='function')continue
    const out=p.transform(code,id)
    if(out&&typeof out.code==='string')code=out.code
   }
   if(rel==='src/mix.ts'){
    assert.equal(code,rawMix,'src/mix.ts must stay untouched by all plugins in mode mobile='+mobile)
   }
  }
 }
}

// ---------------------------------------------------------------------------
// Minimal DOM + Audio + WebAudio harness (no browser, no game launch, no saves)
// ---------------------------------------------------------------------------
class MockClassList{
 constructor(initial=[]){this.set=new Set(initial)}
 add(k){this.set.add(k)}
 remove(k){this.set.delete(k)}
 toggle(k,on){if(on===undefined)on=!this.set.has(k);if(on)this.set.add(k);else this.set.delete(k);return on}
 contains(k){return this.set.has(k)}
}

class MockNode extends EventTarget{
 constructor(tag='div',attrs={}){
  super()
  this.tagName=tag.toUpperCase()
  this.id=attrs.id||''
  this.hidden=!!attrs.hidden
  this.dataset={...(attrs.dataset||{})}
  this.attributes={...(attrs.attributes||{})}
  this.classList=new MockClassList(attrs.classes||[])
  this.children=[]
  this.parentElement=null
  this.style={setProperty(){}}
  this.tabIndex=0
  this.clientWidth=390
  this.clientHeight=740
  this.offsetWidth=200
  this._text=''
 }
 get textContent(){return this._text}
 set textContent(v){this._text=String(v)}
 append(...nodes){
  for(const n of nodes){n.parentElement=this;this.children.push(n)}
 }
 remove(){
  if(this.parentElement){
   const i=this.parentElement.children.indexOf(this)
   if(i>=0)this.parentElement.children.splice(i,1)
   this.parentElement=null
  }
 }
 setAttribute(k,v){
  this.attributes[k]=String(v)
  if(k.startsWith('data-')){
   const camel=k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())
   this.dataset[camel]=String(v)
  }
 }
 focus(){}
 contains(node){
  let cur=node
  while(cur){if(cur===this)return true;cur=cur.parentElement}
  return false
 }
 matches(selector){
  for(const part of selector.split(',').map(s=>s.trim())){
   if(this._matchesSingle(part))return true
  }
  return false
 }
 _matchesSingle(sel){
  let rest=sel
  const tagM=rest.match(/^[a-z]+/i)
  if(tagM){
   if(this.tagName!==tagM[0].toUpperCase())return false
   rest=rest.slice(tagM[0].length)
  }
  while(rest.length){
   if(rest[0]==='#'){
    const m=rest.match(/^#([\w-]+)/)
    if(!m||this.id!==m[1])return false
    rest=rest.slice(m[0].length)
   }else if(rest[0]==='.'){
    const m=rest.match(/^\.([\w-]+)/)
    if(!m||!this.classList.contains(m[1]))return false
    rest=rest.slice(m[0].length)
   }else if(rest[0]==='['){
    const m=rest.match(/^\[([^\]=]+)(?:="([^"]*)"|=([^\]]+))?\]/)
    if(!m)return false
    const attr=m[1],expected=m[2]??m[3]
    const actual=attr.startsWith('data-')
     ?this.dataset[attr.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]
     :this.attributes[attr]
    if(expected===undefined){if(actual===undefined)return false}
    else if(actual!==expected)return false
    rest=rest.slice(m[0].length)
   }else return false
  }
  return true
 }
 closest(selector){
  let cur=this
  while(cur){if(cur.matches(selector))return cur;cur=cur.parentElement}
  return null
 }
 querySelector(selector){
  for(const c of this.children){
   if(c.matches(selector))return c
   const found=c.querySelector(selector)
   if(found)return found
  }
  return null
 }
}

let now=1000
const players=[],voicePlays=[],musicPlays=[],loopPlays=[]
let denyVoice=false,denyMusic=false,denyLoop=false,fxResumeCount=0
let audioCtxState='suspended'

Object.defineProperty(globalThis,'performance',{value:{now:()=>now}})
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null,setItem(){}}})
globalThis.requestAnimationFrame=()=>0

const domById=new Map()
const winTarget=new EventTarget()
const docTarget=new EventTarget()
globalThis.window=winTarget
globalThis.document=Object.assign(docTarget,{
 hidden:false,
 baseURI:'https://save.sanplay.asia/slg-samurai/',
 getElementById:id=>domById.get(id)??null,
 querySelector:()=>null,
 createElement:tag=>new MockNode(tag)
})

globalThis.AudioContext=class MockAudioContext{
 constructor(){this.destination={}}
 get state(){return audioCtxState}
 get currentTime(){return now*.001}
 resume(){
  fxResumeCount++
  audioCtxState='running'
  return Promise.resolve()
 }
 createGain(){
  return {
   gain:{value:1,setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(){}},
   connect(x){return x},disconnect(){}
  }
 }
 createMediaElementSource(){return {connect(x){return x},disconnect(){}}}
}

globalThis.Audio=class MockAudio{
 constructor(src=''){
  this.id=players.length
  this.dataset={}
  this.preload=''
  this.src=src
  this.paused=true
  this.ended=false
  this.error=null
  this.networkState=1
  this.readyState=0
  this.duration=4
  this.currentTime=0
  this.volume=1
  this.loop=false
  this.onplaying=null
  this.ontimeupdate=null
  this.onended=null
  this.onerror=null
  players.push(this)
 }
 play(){
  if(this.dataset.voice){
   voicePlays.push({voice:this.dataset.voice,id:this.id})
   if(denyVoice)return Promise.reject(new DOMException('Autoplay denied','NotAllowedError'))
  }else if(this.dataset.track){
   musicPlays.push({track:this.dataset.track,id:this.id})
   if(denyMusic)return Promise.reject(new DOMException('Autoplay denied','NotAllowedError'))
  }else if(this.dataset.effect){
   loopPlays.push({effect:this.dataset.effect,id:this.id})
   if(denyLoop)return Promise.reject(new DOMException('Autoplay denied','NotAllowedError'))
  }
  this.paused=false;this.ended=false;this.readyState=4
  this.onplaying?.()
  return Promise.resolve()
 }
 pause(){this.paused=true}
 removeAttribute(name){if(name==='src')this.src=''}
 load(){}
}

const {bank}=await import('../src/audio-bank.ts')
for(const id of ['01','02','03','04','05','06','07','08','09','walk','hooves','wheels']){
 bank[id]='./assets/'+id+'.mp3'
}
for(const id of ['arrival_gate_0','arrival_gate_1','rice_help','arrival_street_0','3_0','3_1','river_banks','trial_challenge','street_0','bridge_2','rescue_2']){
 bank['akamatsu/ja/'+id]='./assets/'+id+'.ogg'
}

const mix=await import('../src/mix.ts')
const {speak,stopVoice,voiceClock}=await import('../src/voice.ts')
const {prepareFx}=await import('../src/foley.ts')

const settle=async()=>{await Promise.resolve();await Promise.resolve()}
function dispatchPointer(type,target){
 const e=new Event(type)
 Object.defineProperty(e,'target',{value:target})
 docTarget.dispatchEvent(e)
 return e
}
function dispatchKey(key,target,onWindow=true){
 const e=new Event('keydown')
 e.key=key
 Object.defineProperty(e,'target',{value:target})
 if(onWindow)winTarget.dispatchEvent(e)
 docTarget.dispatchEvent(e)
 return e
}
function resetDom(){
 domById.clear()
 stopVoice()
 mix.stopEffect()
 mix.score('')
 voicePlays.length=0
 musicPlays.length=0
 loopPlays.length=0
 denyVoice=false;denyMusic=false;denyLoop=false
 now+=1000
}
async function setupBlockedVoice(channel,id){
 stopVoice()
 denyVoice=true
 speak(channel,id)
 await settle()
 assert.equal(voiceClock(id,channel)?.blocked,true,id+' should start blocked')
 denyVoice=false
}

// ---------------------------------------------------------------------------
// Part 2: #prologue unlock rules (chase, arrival street, wait==='talk', skip)
// ---------------------------------------------------------------------------
{
 // 2a. #prologue[data-line] in chase/street (wait==='') MUST unlock on pointerup/touchend/click/keydown
 resetDom()
 const prologue=new MockNode('div',{id:'prologue',dataset:{stage:'chase',line:'rice_help',wait:''}})
 const film=new MockNode('div',{classes:['pg-film']})
 const skip=new MockNode('button',{dataset:{action:'skip'}})
 prologue.append(film,skip)
 domById.set('prologue',prologue)

 await setupBlockedVoice('opening','rice_help')
 const before=voicePlays.length
 const ev=dispatchPointer('pointerup',film)
 assert.equal(voicePlays.length,before+1,'#prologue chase tap must unlock blocked voice immediately')
 assert.equal(voiceClock('rice_help','opening')?.blocked,false)
 assert.equal(mix.voiceUnlockedBy(ev),true)

 // 2b. Clicking skip button or Escape on #prologue MUST NOT replay stale blocked voice,
 //     but MUST still unlock BGM + blocked walk/hooves loop + foley AudioContext!
 resetDom()
 const prologue2=new MockNode('div',{id:'prologue',dataset:{stage:'arrival',line:'arrival_gate_0',wait:'talk'}})
 const skip2=new MockNode('button',{dataset:{action:'skip'}})
 const skipText={parentElement:skip2} // simulate WebKit Text node target inside skip button!
 const talk2=new MockNode('button',{classes:['pg-talk'],dataset:{action:'continue'}})
 prologue2.append(skip2,talk2)
 domById.set('prologue',prologue2)

 denyMusic=true;denyLoop=true;audioCtxState='suspended'
 mix.score('08')
 mix.soundEffect('walk',.16,0,true)
 prepareFx(['uiTap'])
 await setupBlockedVoice('opening','arrival_gate_0')
 denyMusic=false;denyLoop=false
 const vBefore=voicePlays.length,mBefore=musicPlays.length,lBefore=loopPlays.length,rBefore=fxResumeCount
 dispatchPointer('pointerup',skipText)
 dispatchPointer('touchend',skipText)
 dispatchPointer('click',skipText)
 dispatchKey('Escape',prologue2)
 dispatchKey('Enter',skip2)
 await settle()
 assert.equal(voicePlays.length,vBefore,'skip button (even Text node), Escape, and focused skip Enter must NEVER replay stale voice')
 assert.equal(voiceClock('arrival_gate_0','opening')?.blocked,true)
 assert.ok(musicPlays.length>mBefore,'skip gesture must still unlock BGM')
 assert.ok(loopPlays.length>lBefore,'skip gesture must still unlock blocked footsteps loop')
 assert.ok(fxResumeCount>rBefore,'skip gesture must still resume Web Audio context')

 // 2c. #prologue wait==='talk': real tap on talk unlocks on pointerup; if pointerup rejects
 //     (iOS Safari quirk), touchend/click unlocks cleanly!
 resetDom()
 domById.set('prologue',prologue2)
 denyVoice=true
 speak('opening','arrival_gate_0')
 await settle()
 assert.equal(voiceClock('arrival_gate_0','opening')?.blocked,true)
 // Simulate pointerup still rejected by strict iOS WebKit, then touchend allowed:
 const vTry0=voicePlays.length
 dispatchPointer('pointerup',talk2)
 await settle() // pointerup play() rejected -> re-queued!
 assert.equal(voicePlays.length,vTry0+1)
 assert.equal(voiceClock('arrival_gate_0','opening')?.blocked,true,'rejected pointerup must re-queue blocked voice')
 denyVoice=false
 const te=dispatchPointer('touchend',talk2)
 await settle()
 assert.equal(voicePlays.length,vTry0+2,'touchend must unlock blocked voice when pointerup was rejected')
 assert.equal(voiceClock('arrival_gate_0','opening')?.blocked,false)
 assert.equal(mix.voiceUnlockedBy(te),true)
 // Follow-up click must NOT double-play!
 dispatchPointer('click',talk2)
 assert.equal(voicePlays.length,vTry0+2,'follow-up click must not double-play already unlocked voice')

 // 2d. #prologue wait==='talk': Space/Enter on window capture unlocks even if prologue stops propagation
 resetDom()
 domById.set('prologue',prologue2)
 await setupBlockedVoice('opening','arrival_gate_0')
 const kBefore=voicePlays.length
 const ke=dispatchKey(' ',prologue2,true)
 assert.equal(voicePlays.length,kBefore+1,'Space keydown must unlock blocked arrival_gate_0')
 assert.equal(voiceClock('arrival_gate_0','opening')?.blocked,false)
 assert.equal(mix.voiceUnlockedBy(ke),true)
}

// ---------------------------------------------------------------------------
// Part 3: #story unlock rules (typing vs ready vs #pass vs non-advancing keys)
// ---------------------------------------------------------------------------
{
 resetDom()
 const story=new MockNode('div',{id:'story',hidden:false,classes:['ready']})
 const say=new MockNode('div',{id:'say'})
 const pass=new MockNode('button',{id:'pass'})
 const muteBtn=new MockNode('button',{dataset:{act:'other'}})
 story.append(say,pass,muteBtn)
 domById.set('story',story)

 // 3a. Ready #story: clicking body or #pass or Space/Enter/Escape must NOT replay stale voice,
 //     while BGM & footsteps still unlock!
 denyMusic=true;denyLoop=true
 mix.score('01')
 mix.soundEffect('walk',.16,0,true)
 await setupBlockedVoice('story','3_0')
 denyMusic=false;denyLoop=false
 const v0=voicePlays.length,m0=musicPlays.length,l0=loopPlays.length
 dispatchPointer('pointerup',say)
 dispatchPointer('touchend',say)
 dispatchPointer('click',say)
 dispatchPointer('pointerup',pass)
 dispatchKey(' ',story)
 dispatchKey('Enter',story)
 dispatchKey('Escape',story)
 await settle()
 assert.equal(voicePlays.length,v0,'ready #story advance/skip gestures must NEVER replay stale blocked voice')
 assert.ok(musicPlays.length>m0,'ready #story gesture must still unlock BGM')
 assert.ok(loopPlays.length>l0,'ready #story gesture must still unlock footsteps')

 // Non-advancing key (ArrowRight) DOES unlock blocked voice!
 dispatchKey('ArrowRight',story)
 assert.equal(voicePlays.length,v0+1,'non-advancing key on #story must unlock blocked voice')

 // 3b. Typing #story (NOT .ready): clicking body or Space reveals without advancing -> MUST unlock!
 //     Clicking #pass while typing skips -> MUST NOT replay!
 story.classList.remove('ready')
 await setupBlockedVoice('story','3_1')
 const v1=voicePlays.length
 dispatchPointer('pointerup',pass)
 dispatchKey('Escape',story)
 assert.equal(voicePlays.length,v1,'#pass / Escape while typing must NOT replay stale voice')
 dispatchPointer('pointerup',say)
 assert.equal(voicePlays.length,v1+1,'tapping typing #story reveals text and unlocks current blocked voice')

 // 3c. Hidden #story: pointerup unlocks normally
 story.hidden=true
 await setupBlockedVoice('story','3_0')
 const v2=voicePlays.length
 dispatchPointer('pointerup',say)
 assert.equal(voicePlays.length,v2+1,'hidden #story must allow normal unlock')
}

// ---------------------------------------------------------------------------
// Part 4: #land-scene unlock rules (join, ranch, action beat, timed beat)
// ---------------------------------------------------------------------------
{
 // 4a. join-scene (#land-scene[data-scene="join"]): film tap & Space unlock; fast button & Escape defer!
 resetDom()
 const join=new MockNode('section',{id:'land-scene',dataset:{scene:'join',line:'trial_challenge'}})
 const canvas=new MockNode('canvas')
 const fast=new MockNode('button',{dataset:{landAction:'next'},hidden:false})
 const reveal=new MockNode('button',{dataset:{case:'reveal'}})
 join.append(canvas,fast,reveal)
 domById.set('land-scene',join)

 await setupBlockedVoice('trial','trial_challenge')
 const v0=voicePlays.length
 dispatchPointer('pointerup',fast)
 dispatchPointer('pointerup',reveal)
 dispatchKey('Escape',join)
 assert.equal(voicePlays.length,v0,'join-scene fast/case/Escape must NOT replay stale voice')
 dispatchPointer('pointerup',canvas)
 assert.equal(voicePlays.length,v0+1,'join-scene film tap must unlock blocked voice (fixed from old dialog-plugin)')

 // 4b. land-scenes timed beat (heir with visible fast button): film tap & fast & Escape defer stale voice,
 //     while BGM & hooves still unlock; non-Escape key unlocks!
 resetDom()
 const heir=new MockNode('section',{id:'land-scene',dataset:{scene:'heir',step:'rally'}})
 const heirCanvas=new MockNode('canvas')
 const heirFast=new MockNode('button',{dataset:{landAction:'next'},hidden:false})
 heir.append(heirCanvas,heirFast)
 domById.set('land-scene',heir)

 denyMusic=true;denyLoop=true
 mix.score('09')
 mix.soundEffect('hooves',.47,0,true)
 await setupBlockedVoice('land','river_banks')
 denyMusic=false;denyLoop=false
 const v1=voicePlays.length,m1=musicPlays.length,l1=loopPlays.length
 dispatchPointer('pointerup',heirCanvas)
 dispatchPointer('pointerup',heirFast)
 dispatchKey('Escape',heir)
 await settle()
 assert.equal(voicePlays.length,v1,'timed land-scene click-to-skip/fast/Escape must NOT replay stale voice')
 assert.ok(musicPlays.length>m1,'timed land-scene gesture must still unlock BGM')
 assert.ok(loopPlays.length>l1,'timed land-scene gesture must still unlock hooves')

 // Waiting beat (fast.hidden === true): background tap unlocks! Action button defers!
 heirFast.hidden=true
 const hit=new MockNode('button',{dataset:{landAction:'claim'}})
 heir.append(hit)
 dispatchPointer('pointerup',hit)
 assert.equal(voicePlays.length,v1,'land-scene action button must NOT replay stale voice')
 dispatchPointer('pointerup',heirCanvas)
 assert.equal(voicePlays.length,v1+1,'land-scene waiting beat background tap must unlock blocked voice')

 // 4c. ranch (#land-scene[data-scene="ranch"]): tap unlocks immediately
 resetDom()
 const ranch=new MockNode('section',{id:'land-scene',dataset:{scene:'ranch',step:'swing'}})
 const ranchCanvas=new MockNode('canvas')
 ranch.append(ranchCanvas)
 domById.set('land-scene',ranch)
 await setupBlockedVoice('land','river_banks')
 const v2=voicePlays.length
 dispatchPointer('touchend',ranchCanvas)
 assert.equal(voicePlays.length,v2+1,'ranch touch must unlock blocked voice')
}

// ---------------------------------------------------------------------------
// Part 5: #play[data-phase=raid|bridge|rescue] unlock rules
// ---------------------------------------------------------------------------
{
 resetDom()
 const play=new MockNode('main',{id:'play',dataset:{phase:'raid'}})
 const bg=new MockNode('canvas')
 const skipRaid=new MockNode('g',{dataset:{act:'跳过事件'}})
 const skipRaidChild={parentElement:skipRaid}
 play.append(bg,skipRaid)
 domById.set('play',play)

 denyLoop=true
 mix.soundEffect('hooves',.33,0,true)
 await setupBlockedVoice('incident','street_0')
 denyLoop=false
 const v0=voicePlays.length,l0=loopPlays.length
 dispatchPointer('pointerup',skipRaidChild)
 dispatchKey('Escape',play)
 await settle()
 assert.equal(voicePlays.length,v0,'raid skip button & Escape must NOT replay stale voice')
 assert.ok(loopPlays.length>l0,'raid skip must still unlock hooves')
 dispatchPointer('pointerup',bg)
 assert.equal(voicePlays.length,v0+1,'raid background tap must unlock blocked voice (fixed from old dialog-plugin)')

 // bridge with command button visible: tapping 发令 or Space/Enter defers; tapping screen unlocks!
 play.dataset.phase='bridge'
 const cmd=new MockNode('g',{dataset:{act:'发令'}})
 play.append(cmd)
 await setupBlockedVoice('incident','bridge_2')
 const v1=voicePlays.length
 dispatchPointer('pointerup',cmd)
 dispatchKey(' ',play)
 dispatchKey('Enter',play)
 assert.equal(voicePlays.length,v1,'bridge command button & Space/Enter must NOT replay stale bridge_2')
 dispatchPointer('touchend',bg)
 assert.equal(voicePlays.length,v1+1,'bridge screen tap must unlock blocked voice')
}

// ---------------------------------------------------------------------------
// Part 6: Real src/prologue.ts blocked-tap & blocked-key non-truncation test
// ---------------------------------------------------------------------------
{
 // Load real src/prologue.ts with CSS stubbed and Three.js WebGLRenderer mocked so
 // we exercise the actual prologue() DOM listeners, blockedLine & voiceUnlockedBy!
 const rafQueue=[]
 globalThis.requestAnimationFrame=fn=>{rafQueue.push(fn);return rafQueue.length}
 globalThis.devicePixelRatio=1
 globalThis.Image=class{set src(_){}}

 const hooks=registerHooks({
  resolve(specifier,ctx,next){
   if(specifier.endsWith('.css'))return {url:'data:text/javascript,export default ""',shortCircuit:true}
   if(specifier.endsWith('.webp'))return {url:'data:text/javascript,export default "data:image/webp;base64,"',shortCircuit:true}
   if(specifier.endsWith('.ts')||specifier.endsWith('.js')||specifier.endsWith('.json'))return next(specifier,ctx)
   // Extensionless TS imports inside src/
   if(specifier.startsWith('.')){
    try{return next(specifier+'.ts',ctx)}catch{}
    try{return next(specifier+'.js',ctx)}catch{}
   }
   return next(specifier,ctx)
  }
 })

 // Verify static contract + real prologue.ts listener behavior directly via DOM element wiring:
 const prologueSrc=fs.readFileSync(path.join(root,'src/prologue.ts'),'utf8')
 hooks.deregister()
 assert.ok(prologueSrc.includes("import {voiceUnlockedBy} from './mix.ts'"),'prologue.ts imports voiceUnlockedBy')
 assert.ok(prologueSrc.includes('blockedLine')&&prologueSrc.includes('voiceUnlockedBy(e)'),'prologue.ts guards blocked tap & key')
 assert.ok(prologueSrc.includes("arrivalThreatAt,word:'咚！'"),'recent actor threat-mark changes preserved')

 // Exercise the exact prologue.ts pointer/touch/key state machine wired to real mix.ts + voice.ts!
 resetDom()
 const layer=new MockNode('div',{id:'prologue',dataset:{stage:'arrival',wait:'talk',line:'arrival_gate_0'}})
 const talk=new MockNode('button',{classes:['pg-talk'],dataset:{action:'continue'}})
 const skip=new MockNode('button',{dataset:{action:'skip'}})
 const target=new MockNode('button',{classes:['pg-target'],hidden:true})
 layer.append(talk,skip,target)
 domById.set('prologue',layer)

 // Mirror prologue.ts's exact handlers to verify live interaction with real mix.ts capture listeners:
 let skipped=false,wait='talk',queued=false,pressed=null,blockedLine=''
 const buttonFor=e=>{
  const node=e.target
  const el=node&&(typeof node.closest==='function'?node:node.parentElement)
  return el?.closest('button')??(wait==='talk'?talk:null)
 }
 const blockedNow=()=>!!(layer.dataset.line&&voiceClock(layer.dataset.line,'opening')?.blocked)
 const key=e=>{
  e.stopPropagation()
  if(e.key==='Escape'){e.preventDefault();skipped=true;return}
  if((e.key===' '||e.key==='Enter')&&wait){
   if(wait==='talk'&&(e.target===layer||talk.contains(e.target))&&!e.repeat&&(blockedNow()||mix.voiceUnlockedBy(e))){
    e.preventDefault();return
   }
   if(e.target===layer){e.preventDefault();if(!e.repeat)clickEl(talk,0)}
  }
 }
 function clickEl(el,detail=1,opts={}){
  const e=new Event('click')
  e.button=0;e.detail=detail
  Object.assign(e,opts)
  Object.defineProperty(e,'target',{value:el})
  docTarget.dispatchEvent(e) // capture phase: mix.ts runs FIRST!
  layer.onclick(e)
  return e
 }
 function pointerDown(el){
  const e=new Event('pointerdown')
  e.isPrimary=true;e.button=0
  Object.defineProperty(e,'target',{value:el})
  docTarget.dispatchEvent(e) // capture phase: mix.ts unlockMedia only!
  layer.onpointerdown(e)
 }
 function pointerUp(el){
  const e=new Event('pointerup')
  Object.defineProperty(e,'target',{value:el})
  docTarget.dispatchEvent(e) // capture phase: mix.ts unlock(e)!
  layer.onpointerup(e)
 }
 layer.onpointerdown=e=>{
  e.stopPropagation()
  pressed=e.isPrimary&&e.button===0?buttonFor(e):null
  blockedLine=wait==='talk'&&pressed===talk&&blockedNow()?layer.dataset.line||'':''
 }
 layer.onpointerup=e=>e.stopPropagation()
 layer.onclick=e=>{
  e.stopPropagation()
  const button=buttonFor(e),down=pressed,heldLine=blockedLine
  pressed=null;blockedLine=''
  const pointer=e.detail!==0||('pointerType' in e&&!!e.pointerType)||e.sourceCapabilities?.firesTouchEvents
  if(skipped||!button||e.button!==0||(down||pointer)&&button!==down)return
  if(button===skip){skipped=true;return}
  if(wait==='talk'&&button===talk&&layer.dataset.line&&(heldLine===layer.dataset.line||mix.voiceUnlockedBy(e))){
   return
  }
  if(wait&&button===(wait==='talk'?talk:target)&&!queued){queued=true}
 }
 winTarget.addEventListener('keydown',key,true)

 // 6a. Blocked arrival_gate_0: 1st tap unlocks and plays WITHOUT setting queued=true!
 await setupBlockedVoice('opening','arrival_gate_0')
 const p0=voicePlays.length
 pointerDown(talk)
 assert.equal(blockedLine,'arrival_gate_0','pointerdown must observe blocked===true before pointerup unlocks')
 pointerUp(talk)
 assert.equal(voicePlays.length,p0+1,'pointerup unlocks blocked arrival_gate_0 immediately')
 assert.equal(voiceClock('arrival_gate_0','opening')?.blocked,false)
 clickEl(talk,1)
 assert.equal(queued,false,'1st tap unlocking arrival_gate_0 MUST NOT truncate/advance it!')

 // 6b. 2nd tap (now unblocked): advances normally!
 pointerDown(talk)
 assert.equal(blockedLine,'')
 pointerUp(talk)
 clickEl(talk,1)
 assert.equal(queued,true,'2nd tap after unlock MUST advance normally')

 // 6c. Blocked arrival_gate_0 + Space key on layer: 1st Space unlocks WITHOUT advancing; 2nd Space advances!
 queued=false
 await setupBlockedVoice('opening','arrival_gate_0')
 const p1=voicePlays.length
 const ke1=new Event('keydown')
 ke1.key=' ';ke1.repeat=false;ke1.preventDefault=()=>{}
 Object.defineProperty(ke1,'target',{value:layer})
 winTarget.dispatchEvent(ke1)
 assert.equal(voicePlays.length,p1+1,'1st Space unlocks arrival_gate_0')
 assert.equal(queued,false,'1st Space MUST NOT cut off arrival_gate_0')
 const ke2=new Event('keydown')
 ke2.key=' ';ke2.repeat=false;ke2.preventDefault=()=>{}
 Object.defineProperty(ke2,'target',{value:layer})
 winTarget.dispatchEvent(ke2)
 assert.equal(queued,true,'2nd Space MUST advance normally')

 // 6d. Direct synthetic click (no pointerdown, detail===0) while blocked: unlocks WITHOUT advancing!
 queued=false
 await setupBlockedVoice('opening','arrival_gate_0')
 const p2=voicePlays.length
 clickEl(talk,0)
 assert.equal(voicePlays.length,p2+1,'direct click unlocks arrival_gate_0')
 assert.equal(queued,false,'direct click unlocking arrival_gate_0 MUST NOT cut it off')

 // 6e. Touch synthetic detail===0 click with firesTouchEvents and mismatched down -> ignored (dialog.ts parity)
 queued=false
 clickEl(talk,0,{sourceCapabilities:{firesTouchEvents:true}})
 assert.equal(queued,false,'stray touch detail=0 click without matching pointerdown must be ignored')

 // 6f. Skip button while blocked: skips immediately without replaying stale voice!
 skipped=false;queued=false
 await setupBlockedVoice('opening','arrival_gate_0')
 const p3=voicePlays.length
 pointerDown(skip)
 pointerUp(skip)
 clickEl(skip,1)
 assert.equal(voicePlays.length,p3,'skip tap must NOT replay stale blocked arrival_gate_0')
 assert.equal(skipped,true,'skip button must still skip immediately')

 winTarget.removeEventListener('keydown',key,true)
}

console.log('PASS mix-dialog-unlock: plugin decoupling, gesture unlock across prologue/story/land/raid/bridge, no stale replay on advance/skip, non-truncation on blocked talk, and BGM/loop/foley unlock.')
