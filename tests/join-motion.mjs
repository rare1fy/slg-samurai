// Exercise the actual Three.js cast, face morphs and bubble projection in
// isolation. No story clock, browser, player save, audio or renderer required.
import assert from 'node:assert/strict'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {readFileSync} from 'node:fs'
import {Group,PerspectiveCamera} from 'three'
import {mouthLevels} from '../art/edo-cast/voice-levels.js'

const hook=registerHooks({
 resolve(id,ctx,next){
  if(id.startsWith('.')&&!id.split('/').pop().includes('.'))id+='.ts'
  return next(id,ctx)
 },
 load(url,ctx,next){
  if(!url.endsWith('.ts'))return next(url,ctx)
  return {source:stripTypeScriptTypes(readFileSync(new URL(url),'utf8'),{mode:'transform'}),format:'module',shortCircuit:true}
 }
})
const {recruitYard,recruitAnchor}=await import('../src/engine/recruit-yard.ts')
const {ridingTrial}=await import('../src/inspection/range.ts')
const {headBubbles}=await import('../src/engine/siege-bubbles.ts')
const {trialLines}=await import('../src/trial-lines.ts')
const {calls}=await import('../src/join-lines.ts')
hook.deregister()

const text=[]
const ctx=new Proxy({fillText(s){text.push(s)}},{get:(o,k)=>o[k]??(()=>ctx)})
function node(){
 return {children:[],style:{},dataset:{},append(...items){this.children.push(...items)},remove(){},setAttribute(){},
  getContext:()=>ctx,getBoundingClientRect:()=>({width:36,height:28})}
}
globalThis.document={createElement:node,createElementNS:node}
globalThis.matchMedia=()=>({matches:false})
globalThis.Image=class {naturalWidth=1}
const camera=new PerspectiveCamera(39,390/740,.065,135)
const track=new Group()
ridingTrial(track,camera,()=>{})(0)
const models=[]
track.traverseVisible(n=>{if(n.name.startsWith('Actor_'))models.push(n.name)})
assert.equal(models.length,9)
assert.equal(new Set(models).size,models.length,models.join(', '))
for(const id of [139,141,170])assert.ok(models.includes('Actor_'+id))

function check(take,lines){
 const actors=new Map(),remarks=calls.filter(c=>c.step==='pay')
 const yard=recruitYard(new Group(),camera,take,actors,remarks)
 let labels
 const bubbles=headBubbles({after(el){labels=el}},remarks,id=>recruitAnchor(actors.get(id)),16)
 const weights=id=>actors.get(id).head.getObjectByName('FaceSculpt').morphTargetInfluences
 function draw(t,id){
  camera.updateMatrixWorld()
  const before=[...weights(id)]
  bubbles.draw(camera,take,t,390,740)
  assert.equal(labels.children.at(-1)?.dataset.actor,String(id))
  assert.deepEqual(weights(id),before,'bubble overwrote '+id)
 }
 if(take==='post'){
  yard.frame(.24,0)
  assert.ok(text.includes('招募骑射好手'))
  const rule=trialLines.trial_welcome.zh.match(/“(.+?)”/)[1]
  assert.ok(text.includes(rule)&&trialLines.trial_rule.zh.includes(rule))
 }
 if(take==='pay'){
  for(const call of remarks){
   const t=call.at+.34
   yard.frame(t,.05)
   draw(t,call.actor)
   assert.equal(weights(call.actor)[1],0,'short call must not use hurt brows')
  }
 }
 for(const [id,t] of lines){
  const actor=trialLines[id].actor,face=weights(actor),curve=mouthLevels[id]
  const speech={actor,id,speaking:true,elapsed:2.4}
  remarks.push({actor,step:take,at:t-1,span:300,bubble:'…',lift:7,dx:0})
  // Hold the scene and the gesture in place as the recording passes through
  // a loud syllable, a pause, a second syllable and the end-of-line wait.
  const frame=curve.split('').findIndex((c,i)=>i>20&&parseInt(c,16)>8)
  assert.ok(frame>20)
  for(const playing of [true,false,true]){
   yard.frame(t,1/60,speech,{time:frame/30,playing})
   draw(t,actor)
   const target=playing?parseInt(curve[frame],16)/15:0
   assert.ok(Math.abs(face[2]-target)<1e-6,id+' jaw '+face[2]+' vs '+target)
   assert.equal(face[3],id==='trial_offer'?1:0,id+' expression')
   assert.equal(face[1],0,id+' brows')
  }
  speech.speaking=false
  yard.frame(t,1/60,speech)
  draw(t,actor)
  assert.equal(face[2],0)
  assert.equal(face[3],id==='trial_offer'?1:0)
  remarks.pop().span=0
  yard.frame(t,1/60)
  assert.equal(face[3],0,'expression carried over after '+id)
 }
 bubbles.dispose()
 yard.dispose()
}
check('pay',[])
check('post',[['trial_challenge',6.46],['trial_range',7.31]])
check('join',[['trial_shots',2.69],['trial_offer',4.32],['trial_welcome',6.51]])
console.log('Verified 8 distinct spectators, poster wording, 4 short calls, 5 spoken gestures, projected bubbles and jaw timing.')
