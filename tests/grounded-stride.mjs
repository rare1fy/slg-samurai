import assert from 'node:assert/strict'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {readFileSync} from 'node:fs'
import * as T from 'three'

// Load the same joints used on the field, without loading a browser or renderer.
const hooks=registerHooks({
 resolve(specifier,ctx,next){
  if(specifier==='./kit'||specifier==='./custody')return next(specifier+'.ts',ctx)
  return next(specifier,ctx)
 },
 load(url,ctx,next){
  if(!url.endsWith('.ts'))return next(url,ctx)
  const source=stripTypeScriptTypes(readFileSync(new URL(url),'utf8'),{mode:'transform'})
  return {source,format:'module',shortCircuit:true}
 }
})
const {Person}=await import('../src/engine/people.ts')
const {GroundedStride}=await import('../src/engine/grounded-stride.ts')
const {locate}=await import('../src/engine/defense-blocking.ts')
hooks.deregister()
const canvas=new Proxy({},{get:()=>()=>canvas})
globalThis.document={createElement:()=>({getContext:()=>canvas})}

const summary={routes:0,frames:0,contactPairs:0,maxSlip:0,maxPenetration:0}
function track(name,path,{hz=60,role='lord',seconds=2.4}={}){
 const world=new T.Group(),parent=new T.Group()
 world.add(parent)
 parent.position.set(6,.12,-3.5);parent.rotation.y=.6;parent.scale.setScalar(.87)
 const person=new Person(parent,role,1.12,.81),stride=new GroundedStride(person)
 const n=person.nodes,base=.045
 const soles=['L','R'].map(side=>{
  const foot=n['Foot_'+side]
  // Read real sandal vertices. Keeping both ends down also detects pirouetting on one heel.
  const vertices=foot.geometry.attributes.position
  const bottom=[]
  for(let j=0;j<vertices.count;j++){
   const v=new T.Vector3().fromBufferAttribute(vertices,j)
   if(v.y<-.08399)bottom.push(v)
  }
  bottom.sort((a,b)=>a.z-b.z)
  assert.ok(bottom.length&&bottom.at(-1).z-bottom[0].z>.24)
  return {foot,ends:[bottom[0],bottom.at(-1)],previous:null,down:false,contacts:0}
 })
 let slip=0,plants=0,low=1,high=0,airborne=0,hips=1,maxTravel=0,maxHop=0,lastY
 let frames=0
 for(let i=0;i<=Math.round((seconds+.72)*hz);i++){
  const time=i/hz,t=Math.min(time,seconds)
  const [x,z,yaw,push,wrap,locked=false,cut=false]=path(t)
  if(cut){
   stride.reset()
   for(const f of soles)f.previous=null
  }
  if(wrap!==undefined){parent.rotation.y=.6+wrap;parent.position.x=6+wrap}
  const planted=push!==undefined
  person.pose(x,z,yaw,time,time>seconds||planted?0:1,0,base,'battle')
  if(planted)person.plant(.116+.135*push,-.134,.706-.068*push,.152*push,.049+.03*push,.078*Math.sin(Math.PI*push))
  const torso=n.Torso.quaternion.clone()
  stride.update(time,planted,locked)
  assert.deepEqual(n.Torso.quaternion.toArray(),torso.toArray())
  assert.equal(person.root.position.x,x)
  assert.equal(person.root.position.z,z)
  world.updateMatrixWorld(true)
  const floor=person.root.matrixWorld.elements[13]
  hips=Math.min(hips,n.Hips.position.y)
  if(i)maxHop=Math.max(maxHop,Math.abs(n.Hips.position.y-lastY))
  lastY=n.Hips.position.y
  for(const foot of soles){
   const ends=foot.ends.map(v=>v.clone().applyMatrix4(foot.foot.matrixWorld))
   const level=Math.min(...ends.map(v=>v.y-floor))
   const down=level<.0005
   low=Math.min(low,level); high=Math.max(high,level)
   if(foot.previous){
    const delta=Math.max(...ends.map((v,k)=>Math.hypot(v.x-foot.previous[k].x,v.z-foot.previous[k].z)))
    maxTravel=Math.max(maxTravel,delta)
    if(down&&foot.down){slip=Math.max(slip,delta);plants++}
    if(down&&!foot.down)foot.contacts++
   }
   foot.previous=ends;foot.down=down
  }
  if(!soles.some(s=>s.down))airborne++
  if(locked||cut)assert.ok(soles.every(f=>f.down),name+' stepped during brace or cut')
  frames++
 }
 summary.routes++
 summary.frames+=frames
 summary.contactPairs+=plants
 summary.maxSlip=Math.max(summary.maxSlip,slip)
 summary.maxPenetration=Math.max(summary.maxPenetration,-low)
 assert.ok(soles.every(f=>f.down),name+' did not settle')
 assert.ok(airborne===0&&plants>=frames-1,name+' lost supporting foot')
 assert.ok(low>-.00001,name+' penetrated floor')
 assert.ok(slip<.001,name+' planted heel or toe moved '+slip+' m')
 assert.ok(hips>.54&&maxHop<.18,name+' pelvis jumped or collapsed')
 assert.ok(maxTravel<.8,name+' foot jumped between ticks')
 return {contacts:soles.map(f=>f.contacts),high}
}
const forward=track('forward',t=>[0,3.2*t,0])
const backward=track('backward',t=>[0,-1.8*t,0],{role:'elder'})
const side=track('side',t=>[2*t,0,0],{role:'132'})
const turn=track('turn',t=>[0,0,Math.min(1,t/.41)*Math.PI])
for(const {contacts,high} of [forward,backward,side,turn]){
 assert.ok(Math.min(...contacts)>=2&&Math.abs(contacts[0]-contacts[1])<=1&&high>.05)
}
const fast=track('sprint',t=>[0,6.4*t,0],{hz:30})
assert.ok(fast.contacts[0]>forward.contacts[0]&&forward.contacts[0]>backward.contacts[0])
const duplicate=track('repeated ticks',t=>[0,3.2*Math.floor(t*30)/30,0])
assert.deepEqual(duplicate.contacts,forward.contacts)
assert.deepEqual(track('jitter',t=>[Math.sin(5*t)*.002,0,.045*Math.sin(6*t)]).contacts,[0,0])
track('zigzag',t=>[Math.sin(t*3)*.82,t*1.7,1.2*Math.sin(t*2)],{role:'boss',hz:30})
track('snap',t=>[0,2.8*(1.12-Math.abs(t-1.12)),0])
const attack=track('attack',t=>[0,0,0,Math.sin(Math.PI*t/.8)**2])
assert.ok(attack.contacts[0]>=3&&!attack.contacts[1]&&attack.high>.06)
track('brace on impact',t=>[0,2.8*Math.min(.65,t),0,t<.65?undefined:1,0,t>=.65&&t<=.84])
track('cut',t=>[t<.5?0:.34,1.8*t,0,undefined,0,false,t===.5])
track('parent',t=>[.02,0,0,undefined,t*.36])
for(let i=0;i<28;i++){
 track('defense '+i,t=>{
  const r=locate(i,t)
  return [r.x,r.z,r.yaw]
 },{hz:30,seconds:37.7})
}
console.log('Grounded stride (world metres)',summary)
