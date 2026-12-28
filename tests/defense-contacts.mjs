import assert from 'node:assert/strict'
import {blows,locate} from '../src/engine/defense-blocking.ts'
import {cityAt,cityUnit,landmarks} from '../src/city-plan.ts'
import {stories} from '../src/land-lines.ts'
import {createRequire} from 'node:module'
import {build} from 'esbuild'
const require=createRequire(import.meta.url)
const T=require('three')
const canvas=new Proxy({},{get:()=>()=>canvas})
globalThis.document={createElement:()=>({getContext:()=>canvas})}
const {outputFiles}=await build({
 stdin:{resolveDir:process.cwd(),contents:`
  export {Person} from './src/engine/people'
  export {townDefense} from './src/engine/town-defense'
 `},
 bundle:true,write:false,platform:'node',format:'cjs',external:['three']
})
const api={exports:{}}
new Function('module','require',outputFiles[0].text)(api,require)
const {Person,townDefense}=api.exports
for(const live of [false,true]){
const root=new T.Group(),actors=[]
if(live){
 const [gx,gz]=landmarks[600], [x,z]=cityAt(gx+8.3,gz)
 root.position.set(x,0,z);root.rotation.y=Math.PI/2;root.scale.setScalar(cityUnit)
 root.updateMatrixWorld(true)
}
const inStage=p=>root.worldToLocal(p)
function player(role){const p=new Person(root,role,1,.32*actors.length);actors.push(p);return p}
const frame=townDefense(root,player('141'),player,new T.Vector3(),()=>new T.Group())

const pt=()=>new T.Vector3()
const spans=[]
let clock=0
for(const [id,,duration] of stories.heir.slice(1)){
 if(id==='pursuit')clock=0
 if(duration){spans.push({id,start:clock,duration});clock+=duration}
}
spans.shift() // The opening reverse angle precedes the gong.
assert.equal(actors.length,28)
let maxGap=0,minDistance=Infinity,maxSpeed=0,hits=0,contacts=0
const lamps=root.children.filter(o=>o.isPointLight)
assert.equal(lamps.length,2)
let peak=0
const old=[]
const times=Array.from({length:Math.floor(clock*24)},(_,i)=>i/24)
for(const b of blows)times.push(b.at)
times.sort((a,b)=>a-b)
for(const t of new Set(times)){
 const {id,start,duration}=spans.find(q=>t<q.start+q.duration)
 frame(id,(t-start)/duration,t+4)
 for(const light of lamps)peak=Math.max(peak,light.intensity/(root.scale.x**2))
 for(const [i,a] of actors.entries()){
  const route=locate(i,t)
  assert.equal(a.root.visible,route.visible)
  if(!route.visible)continue
  const p=a.root.position
  if(old[i]&&t-old[i].t>.0001)maxSpeed=Math.max(maxSpeed,old[i].p.distanceTo(p)/(t-old[i].t))
  old[i]={p:p.clone(),t}
  for(let j=0;j<i;j++)if(actors[j].root.visible)minDistance=Math.min(minDistance,actors[j].root.position.distanceTo(p))
  if(i===0&&t>.59&&t<1.28){
   const forward=a.root.getWorldDirection(pt()).applyQuaternion(root.quaternion.clone().invert())
   assert.ok(forward.x>.58,'The magistrate must face down the path after leaving the gong')
  }
 }
 // At a parry two actual weapons must meet. For an unblocked hit the
 // attacking blade or shaft must reach the target, even on a stout rig.
 for(const b of blows)if(t===b.at){
  hits++
  const attacker=actors[b.from],defender=actors[b.to]
  const point=pt().copy(attacker.root.position).lerp(defender.root.position,b.block?.48:.82)
  point.y=b.block?1.31:b.heavy?1.08:1.22
  for(const a of b.block?[attacker,defender]:[attacker]){
   assert(a.root.visible)
   const grip=a.grip.R
   const tip=grip.children[0].name==='katana'?1.12:grip.children[0].name==='hoe'?1.31:1.72
   const seg=new T.Line3(inStage(grip.getWorldPosition(pt())),inStage(grip.localToWorld(pt().set(0,tip,0))))
   const gap=seg.closestPointToPoint(point,true,pt()).distanceTo(point)
   maxGap=Math.max(maxGap,gap)
   assert(gap<.08,'No contact at '+t+' for '+a.role+' ('+gap+' m)')
   contacts++
  }
 }
}
assert(peak>18&&peak<19.71)
assert(hits===blows.length&&hits>60)
assert(minDistance>.7&&maxSpeed<6.5)
console.log(live?'City west gate':'West gate',{hits,contacts,maxGap,minDistance,maxSpeed})
}
