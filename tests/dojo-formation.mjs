import assert from 'node:assert/strict'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {readFileSync} from 'node:fs'
import * as T from 'three'

// Production bodies, door clearance and sight lines during the assembly.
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
const {muster,briefingTime,drillPair}=await import('../src/engine/dojo-formation.ts')
hook.deregister()
const canvas=new Proxy({},{get:()=>()=>canvas})
globalThis.document={createElement:()=>({getContext:()=>canvas})}
const root=new T.Group(),squad=muster(root)
const {men,passer}=squad
assert.equal(men.length,10)
assert.deepEqual(men.slice(0,2).map(a=>a.role),drillPair.map(id=>'watch-'+id))
assert.equal(new Set([...men,passer].map(a=>a.role)).size,11)
let nearest=Infinity,stopped=0
const last=men.map(()=>new T.Vector3()),previous=men.map(()=>0)
const target=new T.Vector3(0,0,-1.47)
let frames=0
for(let k=0;k<=5*60;k++){
 const t=k/60
 squad.pose(t,t+briefingTime.title);frames++
 for(const [i,p] of men.entries()){
  const {position:v,rotation:{y:yaw}}=p.root
  if(k){
   const dx=v.x-last[i].x,dz=v.z-last[i].z
   const delta=yaw-previous[i]
   assert.ok(Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))<.27,'turn '+[i,t])
   if(Math.hypot(dx,dz)>.013)assert.ok(Math.sin(yaw)*dx+Math.cos(yaw)*dz>0,'direction '+[i,t])
  }
  previous[i]=yaw;last[i].copy(v)
  if(t>=briefingTime.form){
   assert.ok(Math.abs((i%5-2)*1.39-v.x)<1e-6&&Math.abs(v.z-(i<5?2.38:4.24))<1e-6)
   const to=target.clone().sub(v).normalize()
   assert.ok(to.x*Math.sin(yaw)+to.z*Math.cos(yaw)>.91,'order '+[i,t])
   assert.ok(!p.spear.visible)
   stopped++
  }
 }
 const pos=[...men,passer].filter(a=>a.root.visible).map(a=>a.root.position)
 pos.push(target,new T.Vector3(-1.16,0,-1.76))
 for(const [i,v] of pos.entries())for(let j=i+1;j<pos.length;j++){
  const d=v.distanceTo(pos[j])
  nearest=Math.min(nearest,d)
  assert.ok(d>.82,'proximity '+[i,j,t,d])
 }
}
assert.ok(stopped&&passer.root.visible===false)
console.log('muster',frames,'frames, 10 assigned actors + 1 passer, min gap',nearest.toFixed(3))
