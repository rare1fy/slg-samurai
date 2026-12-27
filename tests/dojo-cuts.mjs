import assert from 'node:assert/strict'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {readFileSync,existsSync} from 'node:fs'
import * as T from 'three'
const hooks=registerHooks({
 resolve(name,ctx,next){
  if(name.startsWith('.')&&existsSync(new URL(name+'.ts',ctx.parentURL)))return next(name+'.ts',ctx)
  return next(name,ctx)
 },
 load(url,ctx,next){
  if(/\.(css|webp|png|mp3|ogg|wav)/.test(url))return {source:'export default ""',format:'module',shortCircuit:true}
  if(!url.endsWith('.ts'))return next(url,ctx)
  let s=readFileSync(new URL(url),'utf8')
  return {source:stripTypeScriptTypes(s,{mode:'transform'}),format:'module',shortCircuit:true}
 }
})
const canvas=new Proxy({},{get:()=>()=>canvas})
globalThis.document={createElement:()=>({getContext:()=>canvas})}
const {Person}=await import('../src/engine/people.ts')
// Run the production drill against the same elapsed seconds used by input.
// No WebGL or asset stubs are needed beyond the character shadow canvas.
const {makeSwordsman}=await import('../src/engine/dojo-swordsman.ts')
const {bladeTime,dojoHits,dojoDrillTime,dojoSetTime,dojoPractice,dojoCuts,dojoChangeTime}=await import('../src/dojo.ts')
const {dojoStage}=await import('../src/engine/dojo.ts')
const {beats}=await import('../src/landRoute.ts')
const {drop,standX,standZ,targets}=await import('../src/engine/dojo-straw.ts')
hooks.deregister()
assert.equal(dojoDrillTime-dojoSetTime,8)
assert.equal(dojoPractice,8)
const contact=dojoHits.map((time,i)=>{
 const [x,y,z]=drop(i)
 for(const delta of [-.19,0,.1])assert(Math.abs(bladeTime(time+delta)-dojoCuts[i]-delta)<1e-6)
 return new T.Vector3(x-standX,y,z-standZ)
})
const a=new T.Vector3(),b=new T.Vector3()
for(const [i,role] of ['watch-11','watch-12'].entries()){
 const root=new T.Group(),actor=new Person(root,role),draw=makeSwordsman(actor),rolls=targets(root)
 const caps=contact.map((_,k)=>root.getObjectByName('草靶上段'+k))
 const soles=[],slips=[],contacts=[]
 const frames=new Set([...Array.from({length:529},(_,n)=>n/60),...dojoHits])
 for(const time of [...frames].sort((a,b)=>a-b)){
  draw(110+time,bladeTime(time));rolls(time,0)
  actor.root.updateWorldMatrix(true,true)
  for(const [j,side] of ['R','L'].entries()){
   const d=actor.grip[side].getWorldPosition(a).distanceTo(b.set(0,-.164*j,0).applyMatrix4(draw.sword.matrixWorld))
   assert(d<.002,'grip at '+time)
   const foot=actor.nodes['Foot_'+side].localToWorld(a.set(0,-.084,.087))
   soles[j]??=foot.clone()
   slips.push(foot.distanceTo(soles[j]))
  }
  if(time<dojoSetTime)continue
  for(const [j,hit] of dojoHits.entries()){
   assert(caps[j].visible)
   if(time===hit){
    let nearest=Infinity
    for(let k=0;k<=160;k++){
     const y=.17+.97*k/160
     nearest=Math.min(nearest,b.set(0,y,-.046*(y-.16)**2).applyMatrix4(draw.sword.matrixWorld).distanceTo(contact[j]))
    }
    assert(nearest<.006);contacts.push(nearest)
   }
   if(time<=hit)assert(Math.abs(caps[j].rotation.x)<1e-6)
   if(time>=hit+.42)assert(Math.abs(caps[j].rotation.x+Math.PI/2)<1e-6)
  }
 }
 assert.equal(contacts.length,3)
 assert(Math.max(...slips)<.001)
 console.log(role,contacts,'max planted slip',Math.max(...slips))
}
const root=new T.Group(),stage=dojoStage(root)
const cursor=beats.length
beats.push({id:113})
const s={land:{active:true,done:[112],cursor,trained:[1,0,0],dojoChangeAt:10},workTime:0}
let gap=Infinity,clearance=Infinity
for(let frame=0;frame<=170;frame++){
 const elapsed=frame/60
 s.clock=10+elapsed;stage(s,s.clock)
 root.updateWorldMatrix(true,true)
 const men=[]
 root.traverseVisible(o=>{if(o.userData.castActor)men.push(o.getWorldPosition(new T.Vector3()))})
 assert.equal(men.length,2)
 for(const p of men)clearance=Math.min(clearance,Math.hypot(p.x+1.65,p.z+.9))
 gap=Math.min(gap,men[0].distanceTo(men[1]))
 if(elapsed>=dojoChangeTime)assert(men.some(p=>Math.hypot(p.x-standX,p.z-standZ-.68)<.01))
}
assert(gap>.82&&clearance>1.2)
console.log('PASS independent cut timing, 2 trainees, minimum passing gap',gap,'player gap',clearance)
