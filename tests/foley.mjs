// Run with node tests/foley.mjs. Only the effects bank reaches the muted browser.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {chromium} from 'playwright-core'
import ts from 'typescript'
import {audioSource} from '../audio-source.mjs'
import {Skirmish,createRoster,auto} from '../src/battle/combat.ts'
import {BattleSounds} from '../src/battle/sounds.ts'

const all=JSON.parse(audioSource().slice('export const bank='.length))
const bank=Object.fromEntries(Object.entries(all).filter(([key])=>key.startsWith('fx/')))
const files=readdirSync('src/audio/fx').filter(f=>f.endsWith('.ogg'))
assert.deepEqual(Object.keys(bank).sort(),files.map(f=>'fx/'+f.slice(0,-4)).sort())
for(const key of ['uiTap','slash','block','hammer','boss'])assert.ok(bank['fx/'+key],key)
// Sample at normal and double speed, matching the event drain in bars().
const battleCues=new Set()
for(const speed of [1,2])for(let stage=1;stage<=42;stage++){
 const options={stage,title:'test',force:105,boss:stage>3}
 const roster=createRoster()
 auto(roster,stage)
 const sim=new Skirmish(options,roster),skip=new Skirmish(options,roster),sound=new BattleSounds()
 skip.skip()
 while(sim.result===null){
  const previous=sim.time
  for(let j=0;j<speed;j++)sim.tick()
  let voices=0
  sound.frame(sim,previous,sim.time*1000/speed,key=>{voices++;battleCues.add(key)})
  assert.ok(voices<=2)
  sim.events=[]
 }
 assert.deepEqual(sim.units,skip.units)
}
for(const key of ['spear','armorHit','arrowHit','slash','crit','bow','block','fall','skillRush','impact','katana','bomb','heal','boss','assist']){
 assert.ok(battleCues.has(key)&&bank['fx/'+key],key)
}
const js=ts.transpileModule(readFileSync('src/foley.ts','utf8'),{
 compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext}
}).outputText
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
 const p=await browser.newPage(),errors=[]
 p.setDefaultTimeout(5000)
 p.on('pageerror',err=>errors.push(err.message))
 await p.route('**/*',r=>{
  const path=new URL(r.request().url()).pathname
  if(path==='/')return r.fulfill({contentType:'text/html',body:'<button>Unlock audio</button>'})
  if(path==='/foley.ts')return r.fulfill({contentType:'text/javascript',body:js})
  if(path==='/audio-bank.ts')return r.fulfill({contentType:'text/javascript',body:'export const bank='+JSON.stringify(bank)})
  return r.abort()
 })
 await p.goto('http://127.0.0.1/')
 await p.evaluate(async()=>{
  const {bank}=await import('./audio-bank.ts')
  const decoder=new OfflineAudioContext(1,1,48000)
  for(const [id,url] of Object.entries(bank)){
   const bytes=Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0))
   const buffer=await decoder.decodeAudioData(bytes.buffer).catch(e=>{throw Error(id+' '+e.message)})
   const data=buffer.getChannelData(0)
   const peak=data.reduce((max,sample)=>Math.max(max,Math.abs(sample)),0)
   if(!(peak>.01&&peak<=1&&buffer.duration>.02))throw Error(id+' silent, clipped or truncated, peak '+peak)
   const onset=data.findIndex(sample=>Math.abs(sample)>=peak*.05)/buffer.sampleRate
   if(onset>.1)throw Error(id+' slow onset '+onset+'s')
  }
  const edges=new WeakMap(),nodes=AudioBufferSourceNode.prototype
  const connect=AudioNode.prototype.connect,start=nodes.start,stop=nodes.stop
  window.started=[];window.stopped=[]
  AudioNode.prototype.connect=function(to,...args){edges.set(this,to);return connect.call(this,to,...args)}
  window.level=node=>{
   let gain=1
   for(let n=edges.get(node);n;n=edges.get(n))if(n instanceof GainNode)gain*=n.gain.value
   return gain
  }
  nodes.start=function(...args){
   start.apply(this,args)
   started.push({node:this,time:this.context.currentTime})
  }
  nodes.stop=function(...args){stopped.push(this);return stop.apply(this,args)}
  window.api=await import('./foley.ts')
 })
 await p.click('button')
 const heard=count=>p.waitForFunction(n=>started.length>=n,count)
 await p.evaluate(()=>{
  api.fx('uiTap',.2,500)
  api.fx('uiTap',.2,500)
  api.fx('slash')
  api.fx('block')
 })
 await heard(3)
 const stops=await p.evaluate(()=>{
  api.stopFx('battle')
  const count=started.filter(s=>stopped.includes(s.node)).length
  api.enableFx(false)
  api.fx('hammer')
  return count
 })
 assert.equal(stops,2,'battle stop should affect slash and block only')
 await p.waitForTimeout(150)
 assert.equal(await p.evaluate(()=>started.length),3,'debounce and mute')
 // Chromium can leave idle GainNodes unevaluated. Measure both ramps on the
 // audio clock, while one long effect is actually passing through the bus.
 await p.evaluate(()=>{api.enableFx(true);api.duckFx(true);api.fx('boss',.4)})
 await heard(4)
 await p.waitForFunction(()=>started[3].node.context.currentTime>=started[3].time+.18)
 const [quiet,release]=await p.evaluate(()=>{
  const {node}=started[3],gain=level(node)
  api.duckFx(false)
  return [gain,node.context.currentTime]
 })
 await p.waitForFunction(t=>started[3].node.context.currentTime>=t+.4,release)
 const normal=await p.evaluate(()=>level(started[3].node))
 assert.ok(Math.abs(quiet-.4*.46)<.01,'dialogue gain '+quiet)
 assert.ok(Math.abs(normal-.4)<.01,'restored gain '+normal)
 assert.deepEqual(errors,[])
 console.log(files.length,'embedded effects decoded. Input cooldown, battle stop, mute and dialogue levels passed.')
}finally{await browser.close()}
