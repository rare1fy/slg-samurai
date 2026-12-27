// Reproduce a live hire: entering directly at 29 starts the escort at the far end.
import assert from 'node:assert/strict'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {readFileSync,existsSync} from 'node:fs'
import * as T from 'three'
import {start} from '../src/game.ts'

let actor
globalThis.inspectCourtGuard=a=>{actor=a}
const hooks=registerHooks({
 resolve(name,ctx,next){
  if(name.startsWith('.')&&existsSync(new URL(name+'.ts',ctx.parentURL)))return next(name+'.ts',ctx)
  return next(name,ctx)
 },
 load(url,ctx,next){
  if(/\.(css|webp|png|mp3|ogg|wav)/.test(url))return {source:'export default ""',format:'module',shortCircuit:true}
  if(!url.endsWith('.ts'))return next(url,ctx)
  let s=readFileSync(new URL(url),'utf8')
  if(url.endsWith('/src/view.ts'))s=s.replace('const facing=new Map<Person,number>()','globalThis.inspectCourtGuard(guards[3]);const facing=new Map<Person,number>()')+'\nexport {indoor}'
  return {source:stripTypeScriptTypes(s,{mode:'transform'}),format:'module',shortCircuit:true}
 }
})
const canvas=new Proxy({},{get:()=>()=>canvas})
globalThis.document={createElement:()=>({getContext:()=>canvas})}
const {indoor}=await import('../src/view.ts')
hooks.deregister()
for(const hz of [30,60]){
 const world=new T.Group(),draw=indoor(world,()=>{})
 const s={...start(),scene:'prison',phase:'play',dialogue:'',step:28,guards:3,cells:6,pos:[1.92,21.44],clock:1127,idle:3.24,artisans:1}
 const dt=1/hz
 draw(s,s.clock,dt,false)
 s.step=29;s.guards=4
 const shoes=['L','R'].map(side=>{
  const foot=actor.nodes['Foot_'+side]
  const v=foot.geometry.attributes.position,low=[]
  for(let i=0;i<v.count;i++){const p=new T.Vector3().fromBufferAttribute(v,i);if(p.y<-.08399)low.push(p)}
  low.sort((a,b)=>a.z-b.z)
  assert.ok(low.length>1)
  return {foot,ends:[low[0],low.at(-1)],landings:0,prev:null,down:false}
 })
 let slip=0,contact=0,slack=0,moved=0,longest=0,last,held=0,lift=0,armChanges=0,prevArm
 for(let n=0;n<12*hz;n++){
  s.clock+=dt;s.idle+=dt
  draw(s,s.clock,dt,false)
  if(n<1.6*hz||n>hz*9.05)continue
  assert.ok(actor.root.visible)
  actor.root.updateWorldMatrix(true,true)
  const ground=actor.root.matrixWorld.elements[13]
  const arm=actor.nodes.Forearm_L.quaternion.clone()
  if(prevArm&&prevArm.angleTo(arm)>.001)armChanges++
  prevArm=arm
  const p=actor.root.position
  moved+=last?last.distanceTo(p):0;last=p.clone()
  let fixed=0
  for(const shoe of shoes){
   const ends=shoe.ends.map(v=>v.clone().applyMatrix4(shoe.foot.matrixWorld))
   const height=Math.min(...ends.map(v=>v.y-ground)),down=height<.0005
   lift=Math.max(lift,height);slack=Math.min(slack,height)
   if(shoe.prev&&down&&shoe.down){
    const dist=Math.max(...ends.map((v,i)=>Math.hypot(v.x-shoe.prev[i].x,v.z-shoe.prev[i].z)))
    slip=Math.max(slip,dist);contact++
   }
   if(down&&!shoe.down)shoe.landings++
   if(down)fixed++
   shoe.down=down;shoe.prev=ends
  }
  held=fixed===2?held+1:0;longest=Math.max(held,longest)
 }
 console.log({hz,moved,slip,lift,contact,slack,armChanges,longest,landings:shoes.map(s=>s.landings),end:actor.root.position.toArray()})
 assert.ok(moved>27&&moved<30)
 assert.ok(slack>-.003&&lift>.07&&slip<.008)
 assert.ok(shoes.every(f=>f.landings>15)&&longest<hz*.18)
 assert.ok(armChanges>hz*2)
 assert.ok(Math.abs(actor.root.position.z+11.32)<.01)
}
