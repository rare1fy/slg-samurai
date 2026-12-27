import assert from 'node:assert/strict'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {readFileSync,existsSync} from 'node:fs'
import * as T from 'three'
import {Pursuit} from '../src/pursuit.ts'
import {start} from '../src/game.ts'
import {story} from '../src/design.ts'
import {beats,landSceneEnd,openStory} from '../src/land.ts'

// Use the live cast and rope meshes. No renderer or saved account is needed.
const hook=registerHooks({
 resolve(id,ctx,next){
  if(id.startsWith('.')&&existsSync(new URL(id+'.ts',ctx.parentURL)))id+='.ts'
  return next(id,ctx)
 },
 load(url,ctx,next){
  if(/\.(css|mp3|png|webp|wav|ogg)(\?|$)/.test(url))return {source:'export default ""',format:'module',shortCircuit:true}
  if(!url.endsWith('.ts'))return next(url,ctx)
  let code=readFileSync(new URL(url),'utf8')
  if(url.endsWith('/src/view.ts'))code+='\nexport {returnToGaol}'
  return {source:stripTypeScriptTypes(code,{mode:'transform'}),format:'module',shortCircuit:true}
 }
})
const canvas=new Proxy({},{get:()=>()=>canvas})
globalThis.document={createElement:()=>({getContext:()=>canvas})}
const {Person}=await import('../src/engine/people.ts')
const {mount}=await import('../src/engine/edo-scenes/procession.ts')
const {ranchReturn}=await import('../src/engine/ranch-return.ts')
const {capturedRioters}=await import('../src/engine/land-stage.ts')
const {returnToGaol}=await import('../src/view.ts')
hook.deregister()

const yard=new T.Group(),player=role=>new Person(yard,role)
const home=ranchReturn(yard,player('141'),mount(yard,()=>new T.Group()),player)
const run=new Pursuit()
const mob=run.runners.map((_,i)=>home.fugitives[i]??player('escape-'+i))
const captured=()=>capturedRioters(run,mob)
const screen=new T.Group(),draw=returnToGaol(screen)
function replay(total,ids){
 const s=start()
 s.step=story.length
 openStory(s)
 s.land.cursor=beats.findIndex(b=>b.scene==='ranch')
 assert(landSceneEnd(s,'ranch',String(total),ids))
 const saved=JSON.parse(JSON.stringify(s))
 assert.equal(saved.land.rioters,total)
 assert.deepEqual(saved.land.rioterIds,ids)
 return saved
}
function verify(s,expected,beatTime=4.4,dialogue='drill'){
 draw({...s,beatTime,dialogue},beatTime,1/30)
 const actors=[]
 let ropes=0
 screen.traverseVisible(o=>{
  if(o.name.startsWith('Actor_'))actors.push(o.name.slice(6))
  if(o.name==='平乱押送绳')ropes++
 })
 assert.equal(ropes,expected.length)
 assert.deepEqual(actors.sort(),expected.flatMap((id,i)=>['watch-'+(17+i),'escape-'+id]).sort())
}
assert.deepEqual(captured(),[])
verify(replay(0,[]),[])
assert(run.cast())
assert.equal(run.step(.33),'擒获')
const first=Number(mob[0].role.slice(7))
assert.notEqual(first,0,'The first road runner no longer tests a reordered departure')
assert.deepEqual(captured(),[first])
verify(replay(1,captured()),[first])
run.step(1.1)
assert(run.cast())
assert.equal(run.step(.34),'落空')
assert.deepEqual(captured(),[first])
// Let the second runner get away. Do not substitute him for a later catch.
const hits=[first]
for(const t of [6.5,9,27.4]){
 run.step(t-run.time)
 assert(run.cast()&&run.target>1)
 assert.deepEqual(captured(),hits)
 hits.push(Number(mob[run.target].role.slice(7)))
 assert.equal(run.step(.33),'擒获')
 assert.deepEqual(captured(),hits)
 const saved=replay(run.count,captured())
 verify(saved,hits.slice(0,1),2)
 verify(saved,hits.slice(0,2),2.1)
 verify(saved,[],4.4,'')
}
// A reused scene must also clear stale guards and ropes for old saves.
verify(replay(3),[0,1])
verify(replay(1),[0])
verify(replay(0),[])
verify(replay(0,[]),[])
const archery=new Pursuit(true)
archery.step(1)
assert(archery.cast())
assert.equal(archery.step(.33),'命中')
assert.deepEqual(capturedRioters(archery,[]),[])
console.log('Road → gaol identities, ropes and legacy counts verified',hits)
