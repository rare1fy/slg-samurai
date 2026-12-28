// node tests/hall-cast.mjs .local replays the saved annex, report and clinic states.
import assert from 'node:assert/strict'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import * as T from 'three'
import {start,tick} from '../src/game.ts'

const hooks=registerHooks({
 resolve(specifier,ctx,next){
  if(specifier.startsWith('.')&&existsSync(new URL(specifier+'.ts',ctx.parentURL)))return next(specifier+'.ts',ctx)
  return next(specifier,ctx)
 },
 load(url,ctx,next){
  if(/\.(css|webp|png|mp3|ogg|wav)/.test(url))return {source:'export default ""',format:'module',shortCircuit:true}
  if(!url.endsWith('.ts'))return next(url,ctx)
  let source=readFileSync(new URL(url),'utf8')
  if(url.endsWith('/src/engine/prison-idle.ts'))source+='\nexport {walkPath,pace}'
  if(url.endsWith('/src/view.ts'))source+='\nexport {indoor}'
  return {source:stripTypeScriptTypes(source,{mode:'transform'}),format:'module',shortCircuit:true}
 }
})
const canvas=new Proxy({},{get:()=>()=>canvas})
globalThis.document={createElement:()=>({getContext:()=>canvas})}
const {indoor}=await import('../src/view.ts')
const {landHall}=await import('../src/engine/land-hall.ts')
const {Person}=await import('../src/engine/people.ts')
const {walkPath,pace}=await import('../src/engine/prison-idle.ts')
const {openStory,beats,current}=await import('../src/land.ts')
hooks.deregister()

function checkpoint(path,next,hall,age=0,offset=0){
 if(process.argv[2]){
  const save=JSON.parse(readFileSync(join(process.argv[2],path+'.json'),'utf8'))
  const s=JSON.parse(save['akamatsu-story-v2'])
  assert.equal(current(s)?.id,next,path)
  assert.equal(s.land.hall,hall,path)
  return s
 }
 const s=start()
 s.step=38;openStory(s)
 const cursor=beats.findIndex(b=>b.id===next)+offset
 const done=beats.slice(0,cursor).filter(b=>b.id&&!b.part).map(b=>b.id)
 Object.assign(s,{step:38+done.length,phase:'talk',dialogue:'',scene:hall==='east'?'prison':'room',
  pos:[18.32,-26.22],guards:10,cells:12,artisans:5,released:14,clock:196.741,idle:2.74})
 Object.assign(s.land,{cursor,done,hall,clinicAt:s.clock-age,annexCells:[0,2,1]})
 if(hall==='office')s.land.commendationUse='heir'
 if(next===65)s.land.counts[65]=offset
 return s
}

const prison=new T.Group(),hall=new T.Group(),draw=indoor(prison,()=>{}),visit=landHall(hall)
const cast=new WeakMap(),pose=Person.prototype.pose
Person.prototype.pose=function(...args){cast.set(this.root,this);return pose.apply(this,args)}
let frames=0
function frame(s,dt=0){
 if(dt)tick(s,dt)
 const main=s.scene==='prison'||s.land.hall==='west'
 if(main)draw(s,s.clock,dt,false)
 else visit(s,s.clock)
 const people=new Map()
 ;(main?prison:hall).traverseVisible(node=>{
  if(!node.name.startsWith('Actor_'))return
  const id=node.name.slice(6).replace(/-(cell|held|work|wood)$/,'')
  assert(!people.has(id),s.step+' @'+s.clock+' repeats '+id)
  const person=cast.get(node.parent)
  people.set(id,person)
  if(id.startsWith('watch-'))assert.equal(!!person.spear?.visible,id==='watch-0'||id==='watch-1','spear on '+id)
 })
 frames++
 return people
}
const watches=people=>[...people.keys()].filter(key=>key.startsWith('watch-')).sort()
const role=(people,name)=>[...people.values()].find(a=>a?.head.name===name)?.role
function gap(people,id,other){
 const a=people.get(id).root.position,b=people.get(other).root.position
 return Math.hypot(a.x-b.x,a.z-b.z)
}

const east=checkpoint('qa-annex-keepers/after-hire',53,'east')
assert.deepEqual(watches(frame(east)),['watch-0','watch-8'])
const s=checkpoint('qa-row/after/ready',98,'west')
const guardPosts=['watch-0','watch-1','watch-8','watch-9']
const aisles=[
 {x:15.99,side:1,rope:'旧舍押送绳',inmates:['103','154','175'],walk:[],tied:0},
 {x:19.48,side:-1,rope:'对侧押送绳',inmates:['105','109','107'],walk:[],tied:0}
]
let escortGap=Infinity
// One complete 14-second hearing for each of the three cells on both sides.
for(let n=0;n<42*30;n++){
 const people=frame(s,1/30)
 assert.deepEqual(watches(people),guardPosts)
 for(const id of ['147','147-jailer'])assert(people.has(id))
 assert(!people.has('132'),'hero Chiyo must not work inside the precinct')
 for(const [i,aisle] of aisles.entries()){
  const id='watch-'+i
  aisle.walk.push(people.get(id).root.position.z)
  for(const other of aisle.inmates)escortGap=Math.min(escortGap,gap(people,id,other))
  assert(gap(people,id,'141')>.96,'guard ran through the player at the examiner desk')
  const rope=prison.getObjectByName(aisle.rope)
  if(!rope.visible)continue
  aisle.tied++
  const points=rope.geometry.getAttribute('position')
  for(let j=0;j<points.count;j++)assert((aisle.x-points.getX(j))*aisle.side<1.5,'rope entered the grille')
 }
}
assert(escortGap>1.08,'guard blocked the turn at the door')
for(const {walk,tied} of aisles){
 assert(Math.max(...walk)-Math.min(...walk)>8,'guard did not cover the aisle')
 assert(tied>360,'missing escort rope')
}
s.scene='prison'
const returned=frame(s,.1)
assert.deepEqual(watches(returned),guardPosts)
// The connected office owns the queue even when the camera is in the lobby.
visit(s,s.clock)
for(const [i,id] of ['130','108','136','135','149'].entries()){
 const guest=hall.getObjectByName('office-visitor-'+(i+1))
 assert.ok(guest)
 let actor=guest
 while(actor&&!cast.has(actor))actor=actor.parent
 assert.equal(cast.get(actor)?.role,id)
 assert.ok(actor.visible)
}
assert(!returned.has('114'))

const pair=['watch-2','watch-3']
const report=checkpoint('qa-escort-final/use',102,'office')
assert.deepEqual(watches(frame(report)),pair)
delete report.land.commendationUse
for(const id of [64,108]){
 for(const phase of ['report','letter']){
  report.land.cursor=beats.findIndex(b=>b.id===id&&(b.transfer===phase||b.kind===phase))
  assert(current(report))
  assert.deepEqual(watches(frame(report)),id===64?pair:[])
 }
}
assert.deepEqual(watches(frame(checkpoint('qa-escort-final/clinic',102,'clinic'))),pair)
for(const i of [0,1]){
 const patient=checkpoint('clinic-flow/final/'+(i+1)+'-carrying',65,'clinic',i?3.69:4.85,i)
 const people=frame(patient)
 assert.deepEqual(watches(people),pair)
 assert.equal(role(people,'clinic-patient'),pair[i])
}
const hire=checkpoint('clinic-flow/final/hire',66,'clinic',5.83)
assert.deepEqual(watches(frame(hire)),['watch-4','watch-5'])
hire.clock=hire.land.clinicAt
let gateGap=Infinity
for(let i=0;i<5*30;i++){
 const people=frame(hire,1/30)
 for(const guest of ['watch-4','watch-5'])gateGap=Math.min(gateGap,gap(people,'watch-3',guest))
}
assert(gateGap>1,'departing patient crossed the queue at the clinic gate')
const waitingAt=frame(hire).get('watch-5').root.position.clone()
const care=checkpoint('clinic-flow/final/town',69,'clinic',16.36)
care.scene='room'
care.clock=care.land.clinicAt
assert.ok(waitingAt.distanceTo(frame(care).get('watch-5').root.position)<.01,'queue jumped when physician arrived')
const treated=[]
for(let i=0;i<525;i++){
 const people=frame(care,1/30)
 assert.equal(role(people,'clinic-doctor'),'114')
 const seated=role(people,'clinic-patient')
 if(seated&&seated!==treated.at(-1))treated.push(seated)
}
assert.deepEqual(treated,['watch-4','watch-5'])
assert.deepEqual(watches(frame(care)),[])
const hunt=checkpoint('hunter-flow/aid/carrying',356,'clinic',8.14)
assert.equal(role(frame(hunt),'clinic-hunter'),'153')
// Old bed slots must not produce a second copy of the injured hunter.
hunt.land.opened.push(67,68)
hunt.land.done=hunt.land.done.filter(id=>id!==67&&id!==68)
const legacy=frame(hunt)
assert.deepEqual(watches(legacy),['watch-6','watch-7'])
assert.equal(role(legacy,'clinic-hunter'),'153')
// Reproduce the fetch gate with the player standing just outside it. The
// animation must follow the actual detour even when the floor width changes.
const lane=[[6.11,17.73],[6.11,16.5],[5.45,12.38]]
for(const hz of [30,60,120]){
 const actor={root:{},pose(x,z,yaw,t,gait,work,y,mood,travel){this.sample={x,z,yaw,travel}}}
 let distance=0,maxStep=0
 for(let i=0;i<=hz*2.4;i++){
  const prev=actor.sample
  walkPath(actor,lane,i/(hz*2.4),i/hz,[6.11,16.5],.06,2.4)
  const {x,z,travel}=actor.sample
  if(prev){
   const step=Math.hypot(x-prev.x,z-prev.z)
   maxStep=Math.max(maxStep,step)
   distance+=step
   assert.ok(step<=4.3/hz,'sideways jump at the gate')
  }
  assert.ok(Math.abs(travel-distance)<1e-6,'stride must include sidestep')
 }
 assert.ok(distance>5.41,'missing bypass')
 assert.deepEqual([actor.sample.x,actor.sample.z],lane.at(-1))
 for(let i=0;i<=hz*8;i++){
  const prev=actor.sample
  pace(actor,i/hz)
  if(i){
   assert.ok(Math.abs(actor.sample.yaw-prev.yaw)<8/hz,'instant about-face')
   assert.ok(actor.sample.travel>=prev.travel,'reset at the rail')
  }
 }
 console.log('Gate crossing',hz,'Hz, max displacement',maxStep.toFixed(4),'path',distance.toFixed(3))
}
console.log('Annex, report, clinic and hunter verified across',frames,'frames',process.argv[2]?'with checkpoints':'with projected states',
 'minimum escort and clinic gate gaps',escortGap.toFixed(3),gateGap.toFixed(3))
