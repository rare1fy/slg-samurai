// Pass a directory of the normal 21–38 session checkpoints as argv[2]
// to repeat the checks on the full saves rather than their projections.
import assert from 'node:assert/strict'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import * as T from 'three'
import {start,tick} from '../src/game.ts'
import {roster} from '../art/edo-cast/roster.js'

// Use the actual prison actors and animation clocks, without a GPU.
const hooks=registerHooks({
 resolve(specifier,ctx,next){
  if(specifier.startsWith('.')&&existsSync(new URL(specifier+'.ts',ctx.parentURL)))return next(specifier+'.ts',ctx)
  return next(specifier,ctx)
 },
 load(url,ctx,next){
  if(/\.(css|webp|png|mp3|ogg|wav)/.test(url))return {source:'export default ""',format:'module',shortCircuit:true}
  if(!url.endsWith('.ts'))return next(url,ctx)
  let source=readFileSync(new URL(url),'utf8')
  if(url.endsWith('/src/view.ts'))source+='\nexport {indoor}'
  return {source:stripTypeScriptTypes(source,{mode:'transform'}),format:'module',shortCircuit:true}
 }
})
const canvas=new Proxy({},{get:()=>()=>canvas})
globalThis.document={createElement:()=>({getContext:()=>canvas})}
const {indoor}=await import('../src/view.ts')
const {openStory,beats}=await import('../src/land.ts')
hooks.deregister()

const snapshots={
 22:['cell3',2,2,[-.73,5.46],1061.8575,1.7614],
 27:['cell',2,6,[6.2,-12.33],1093.0521,3.4626],
 29:['court',4,6,[1.92,21.44],1127.587,3.2474],
 31:['exit',7,6,[-.23,-16.26],1174.8994,10.7472],
 34:['claim',8,6,[-2.74,11.34],1306.1351,5.4478]
}
function resume(step){
 const [target,guards,cells,pos,clock,idle]=snapshots[step]
 if(process.argv[2]){
  const old=join(process.argv[2],step+'-prison-play-'+target+'-0.json')
  const f=existsSync(old)?old:join(process.argv[2],'step-'+step+'-talk-prison-0-0.json')
  const saved=JSON.parse(JSON.parse(readFileSync(f,'utf8'))['akamatsu-story-v2'])
  assert(saved.scene==='prison'&&saved.step===step&&!saved.dialogue,'wrong checkpoint '+f)
  return saved
 }
 return {...start(),scene:'prison',phase:'talk',dialogue:'',step,guards,cells,pos:[...pos],clock,idle,released:step===34?3:2,artisans:1}
}
const room=new T.Group(),draw=indoor(room,()=>{})
let frames=0
function frame(s,dt){
 tick(s,dt)
 draw(s,s.clock,dt,false)
 const seen=new Map()
 room.traverseVisible(node=>{
  if(!node.name.startsWith('Actor_'))return
  const id=node.name.slice(6),base=id.split('-')[0]
  if(!/-(cell|work|wood|held)$/.test(id)&&!['119','146'].includes(id))return
  const name=roster.get(base).fullName
  assert(!seen.has(name),s.step+' @'+s.clock+' '+name+' seen as '+seen.get(name)?.id+' and '+id)
  seen.set(name,{id,at:node.parent.position})
 })
 frames++
 return [...seen.values()]
}
function verifyDesk(){
 const s=resume(34)
 const window=[],departures=[]
 for(let n=1;n<=960;n++){
  const actors=frame(s,1/30)
  assert.equal(actors.find(a=>a.id.startsWith('115'))?.id,'115-work','Oda must stay at the hiring counter')
  const waiting=actors.find(a=>Math.hypot(a.at.x+3.38,a.at.z-13.48)<.01)
  if(waiting&&window.at(-1)!==waiting.id)window.push(waiting.id)
  if(actors.some(a=>a.id==='119'&&a.at.z>29)&&departures.length<Math.ceil(n/480))departures.push(n)
 }
 assert.deepEqual(window,['119-cell','119','119-cell','119'])
 assert.equal(departures.length,2)
 assert.equal(s.step,34)
}
for(const step of [22,27,29,31]){
 const actors=frame(resume(step),1/30)
 assert(actors.some(a=>a.id==='131-work'))
 if(step>=27)assert(actors.some(a=>a.id==='171-wood'))
 if(step===31)assert(actors.some(a=>a.id==='115-cell'))
}
verifyDesk()
// Reload the old holding pen after the discharge loop was already created.
assert(!frame(resume(27),1/30).some(a=>a.id.startsWith('119')))
assert(frame(resume(34),1/30).some(a=>a.id==='119-cell'))
const s=start()
s.step=38
openStory(s)
Object.assign(s,{scene:'prison',pos:[0,-19.5],cells:6,guards:8,step:98,phase:'play',dialogue:''})
s.land.done=Array.from({length:60},(_,i)=>39+i)
s.land.cursor=beats.findIndex(b=>b.id===99)
for(let n=0;n<420;n++)frame(s,.1)
console.log('No duplicate residents across holding, cells, benches, both annexes and release in',frames,'frames')
