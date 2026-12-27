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
for(const {id} of script){
 bank['akamatsu/ja/'+id]='data:audio/ogg;base64,AA=='
 bank['akamatsu/zh/'+id]='data:audio/ogg;base64,AA=='
}
const hooks=registerHooks({resolve(path,ctx,next){
 if(path==='./story'&&ctx.parentURL.endsWith('/dialog.ts'))return next('./story.ts',ctx)
 if(ctx.parentURL?.endsWith('/incident.ts')&&path.endsWith('.mp3'))return {url:'data:text/javascript,export default ""',shortCircuit:true}
 if(ctx.parentURL?.endsWith('/judgment.ts')){
  if(path==='./judgment.css')return {url:'data:text/javascript,export{}',shortCircuit:true}
  if(path==='./hud.js')return {url:'data:text/javascript,export const pict=()=>""',shortCircuit:true}
  if(path==='./cast-art.ts')return {url:'data:text/javascript,export const busts={}',shortCircuit:true}
 }
 return next(path,ctx)
}})
const {paint,nextLine}=await import('../src/dialog.ts')
const {scenes,residents}=await import('../src/story.ts')
const {dialogue:localized}=await import('../src/lines.ts')
const {incidentOverlay,streetAt,stopSounds,toggleSound}=await import('../src/incident.ts')
const {openCase,newCase}=await import('../src/judgment.ts')
hooks.deregister()

let count=0
function check(id){
 if(!enabled){assert.equal(active,'',id);return}
 assert.match(active,/^blob:/,id)
 count++
}
for(const [dialogue,beat] of Object.entries(scenes)){
 const state={dialogue,line:0,seen:[]}
 for(const line of beat.lines.keys()){
  const id=dialogue+'_'+line
  for(let i=0;i<4;i++)paint(state,1)
  if(beat.lines[line][0] in residents){
   assert.equal(active,'','No old voice under a town reaction')
   assert.equal(elements.say.textContent,beat.lines[line][1])
  }else{
   check(id)
   assert.equal(elements.say.textContent,subs==='zh'?localized(id,beat.lines[line][1]):script.find(c=>c.id===id)[subs])
  }
  if(line<beat.lines.length-1)nextLine(state,false)
 }
 nextLine(state,true)
 assert.equal(active,'')
}
const events={
 street:[[.5,'street_0',false],[3,'street_1',false],[6,'street_2',false],[8,'street_3',false],[12,'street_4',false]],
 bridge:[[.4,'bridge_0',false],[3,'bridge_1',false],[5,'bridge_2',false],[5.5,'bridge_3',true],[7.5,'bridge_4',true],[10,'bridge_5',true]],
 rescue:[[.6,'rescue_1',false],[1.6,'rescue_2',false],[.6,'rescue_0',true]]
}
for(const [kind,cases] of Object.entries(events)){
 for(const [time,id,command] of cases){
  const incident=kind==='street'?{time:time+streetAt}:{time,[kind]:true,command}
  for(let j=0;j<60;j++)incidentOverlay({incident})
  check(id)
 }
 stopSounds()
 assert.equal(active,'')
}
const stages=[
 [{phase:'inspect',page:0},'trial_arrival'],
 [{phase:'inspect',page:3,evidence:1},'trial_match'],
 [{phase:'inspect',page:3,evidence:2},'trial_poster'],
 [{phase:'judge',page:0},'trial_verdict'],
 [{phase:'pledge',page:0},'trial_pay'],
 [{phase:'scout',page:6,ruling:'escort',wrong:true},'trial_retry'],
 [{phase:'scout',page:6,ruling:'escort'},'trial_bridge'],
 [{phase:'scout',page:6,ruling:'decoy'},'trial_tunnel'],
 [{phase:'fight',page:2,lost:true},'trial_retreat'],
 [{phase:'fight',page:2},'trial_chief'],
 [{phase:'repair',page:0},'trial_caught'],
 [{phase:'recruit',page:0},'trial_miner'],
 [{phase:'assign',page:0},'trial_assign'],
 [{phase:'collect',page:0},'trial_weigh'],
 [{phase:'settled',page:0},'trial_harvest']
]
for(const [state,id] of stages){
 let layer
 openCase({appendChild(el){layer=el}},{trial:{...newCase(),...state}},()=>{},()=>{},()=>{})
 check(id)
 const key=state.phase==='fight'?'battle':'exit'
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
