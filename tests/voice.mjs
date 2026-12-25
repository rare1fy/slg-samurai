// Run with node tests/voice.mjs. No browser, audio files or save data are needed.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {registerHooks} from 'node:module'
import {fileURLToPath} from 'node:url'
import original from '../voice/recording/script.json' with {type:'json'}
import pickups from '../voice/recording/playback.json' with {type:'json'}
const script=[...pickups,...original]
const changed=new Set(pickups.map(p=>p.id))

const lang=process.argv[2]
if(!lang){
 for(const choice of ['default','invalid','off','zh','ja']){
  execFileSync(process.execPath,[fileURLToPath(import.meta.url),choice],{stdio:'inherit'})
 }
 process.exit(0)
}
const enabled=lang==='zh'||lang==='ja'||lang==='default'
const query=lang==='default'?'':lang==='off'?'voice=zh':'voice='+lang
const subs=lang==='zh'?'ja':'zh'
const url=new URL('file:///game/dist/index.html?'+query+'&subtitles='+subs)
globalThis.location=url
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>lang==='off'?'off':null,setItem(){}}})
const elements={}
const make=()=>({setAttribute(){},remove(){},dataset:{},classList:{toggle(){}}})
globalThis.document={baseURI:url.href,getElementById:id=>elements[id]??=make(),createElement:make}
const played=[]
let active=''
globalThis.Audio=class {
 dataset={}
 play(){
  assert.equal(active,'','a previous voice is still playing')
  active=this.src
  played.push(this.src)
  return Promise.resolve()
 }
 pause(){active=''}
 removeAttribute(){this.src=''}
 load(){}
}
const {bank}=await import('../src/audio-bank.ts')
for(const {id} of script)bank['ja/'+id]='data:audio/mpeg;base64,AA=='
const hooks=registerHooks({resolve(path,ctx,next){
 if(path==='./story'&&ctx.parentURL.endsWith('/dialog.ts'))return next('./story.ts',ctx)
 if(ctx.parentURL?.endsWith('/incident.ts')&&path.endsWith('.mp3'))return {url:'data:text/javascript,export default ""',shortCircuit:true}
 if(ctx.parentURL?.endsWith('/judgment.ts')){
  if(path==='./judgment.css')return {url:'data:text/javascript,export{}',shortCircuit:true}
  if(path==='./hud.js')return {url:'data:text/javascript,export const pict=()=>""',shortCircuit:true}
 }
 return next(path,ctx)
}})
const {paint,nextLine}=await import('../src/dialog.ts')
const {scenes,sourceScenes,residents}=await import('../src/story.ts')
const {dialogue:localized}=await import('../src/lines.ts')
const {incidentOverlay,streetAt,stopSounds,toggleSound}=await import('../src/incident.ts')
const {openCase,newCase}=await import('../src/judgment.ts')
hooks.deregister()

let count=0
function check(id){
 if(!enabled||lang==='zh'&&changed.has(id)){assert.equal(active,'',id);return}
 if(lang==='zh')assert.equal(active,'file:///game/voice/recording/wav/'+id+'_zh.wav',id)
 else assert.match(active,/^blob:/,id)
 count++
}
for(const [dialogue,beat] of Object.entries(scenes)){
 assert.equal(beat.lines.length,dialogue==='11'?4:sourceScenes[dialogue].lines.length,'No inserted lines after '+dialogue)
 const state={dialogue,line:0,seen:[]}
 for(const line of beat.lines.keys()){
  const id=dialogue+'_'+line
  for(let i=0;i<4;i++)paint(state,1)
  if(beat.lines[line][0] in residents){
   assert.equal(active,'','No old voice under a town reaction')
   assert.equal(elements.say.textContent,beat.lines[line][1])
  }else{
   check(id)
   assert.equal(elements.say.textContent,subs==='zh'?localized(id,''):script.find(c=>c.id===id)[subs])
  }
  if(line<beat.lines.length-1)nextLine(state,false)
 }
 nextLine(state,true)
 assert.equal(active,'')
}
const events={street:[.5,3,6,8,12],bridge:[.4,3,5,5.5,7.5,10],rescue:[.6,.7,2]}
for(const [kind,times] of Object.entries(events)){
 for(const [i,time] of times.entries()){
  const incident=kind==='street'?{time:time+streetAt}:{time,[kind]:true,command:kind==='bridge'?i>2:!i}
  for(let j=0;j<60;j++)incidentOverlay({incident})
  check(kind+'_'+i)
 }
 stopSounds()
 assert.equal(active,'')
}
const stages=[
 {phase:'inspect',evidence:1},{phase:'inspect',evidence:2},{phase:'inspect'},{phase:'judge'},
 {phase:'scout',ruling:'escort',wrong:true},{phase:'scout',ruling:'escort'},{phase:'scout',ruling:'decoy'},
 {phase:'fight',lost:true},{phase:'fight'},{phase:'repair'},{phase:'recruit'},{phase:'assign'},
 {phase:'collect'},{phase:'settled'},{phase:'scout',ruling:'decoy',wrong:true}
]
for(const [i,state] of stages.entries()){
 let layer
 openCase({appendChild(el){layer=el}},{trial:{...newCase(),...state}},()=>{},()=>{},()=>{})
 check('trial_'+(i===14?'retry_guard':i))
 const key=i===8?'battle':'exit'
 layer.onclick({stopPropagation(){},target:{closest:()=>({dataset:{case:key}})}})
 assert.equal(active,'')
}
assert.equal(played.length,count,'one request per line')
if(enabled){
 incidentOverlay({incident:{time:streetAt+1}})
 check('street_0')
 incidentOverlay({incident:{time:streetAt+2}})
 assert.equal(active,'','caption gap')
 incidentOverlay({incident:{time:streetAt+3}})
 toggleSound()
 assert.equal(active,'','muted while playing')
 incidentOverlay({incident:{time:streetAt+6}})
 assert.equal(active,'')
}
console.log(lang,enabled?count+' spoken lines, no repeats, stop on cut/skip/close/mute':'no spoken lines')
