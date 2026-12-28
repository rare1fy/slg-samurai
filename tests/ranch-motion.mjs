import assert from 'node:assert/strict'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {stories} from '../src/land-lines.ts'
import {blows,breakOut,homeRide,lobbyWarning} from '../src/ranch-timing.ts'
import {Pursuit} from '../src/pursuit.ts'
import {start} from '../src/game.ts'

// Sample the production joints and shared return route, without a renderer.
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
const {Person}=await import('../src/engine/people.ts')
const {mount}=await import('../src/engine/edo-scenes/procession.ts')
const {ranchReturn}=await import('../src/engine/ranch-return.ts')
const {streetCues}=await import('../src/street-cues.ts')
const {createPrisonIdle}=await import('../src/engine/prison-idle.ts')
const {constable,archer}=await import('../src/engine/mounted-actions.ts')
hook.deregister()
const canvas=new Proxy({},{get:()=>()=>canvas})
globalThis.document={createElement:()=>({getContext:()=>canvas})}

const chase=new Pursuit()
for(let i=0;i<90;i++)chase.step(.2)
assert.equal(chase.time,0)
assert(chase.waiting&&chase.nearest()===0&&chase.cast())
assert(!chase.waiting&&!chase.cast())
assert.equal(chase.step(.33),'擒获')
assert.equal(chase.count,1)
assert(!chase.cast())
chase.step(1.1)
assert(chase.cast())
assert.equal(chase.step(.34),'落空')
chase.step(31)
assert.equal(chase.time,30)
assert(!chase.cast())

const root=new T.Group(),people=[]
const player=role=>{
 const actor=new Person(root,role,1,.32*people.length)
 people.push(actor)
 return actor
}
const hero=player('141')
const horse=mount(root,p=>new T.Group())
const home=ranchReturn(root,hero,horse,player)
const lintel=root.getObjectByName('奉行所南门门楣')
assert(lintel&&root.getObjectByName('羁押室侧门')&&root.getObjectByName('提人格扇'))
assert(!root.getObjectByName('奉行所门前及牢廊'))
assert(Math.abs(lintel.getWorldPosition(new T.Vector3()).z+24.18-2.35)<.001)
const doors=['cell','cell2','cell3','cell4','cell5','cell6'].map(name=>root.getObjectByName(name))
assert(doors.every(Boolean),'all six playable cell doors')
const calls=streetCues('ranch')
const guards=people.filter(p=>p.role.startsWith('watch-'))
const mob=people.filter(p=>p.role.startsWith('escape-'))
assert.deepEqual(guards.map(p=>p.role),Array.from({length:8},(_,i)=>'watch-'+(11+i)))
assert.deepEqual(mob.map(p=>p.role),Array.from({length:12},(_,i)=>'escape-'+i))
assert(mob.every(p=>p.root.scale.equals(new T.Vector3(1,1,1))))
assert.deepEqual(calls.map(c=>people[c.actor].role),['elder','watch-11','141','141'])
const moods=new Map()
for(const p of people){
 const face=p.face
 p.face=(mood,t)=>{moods.set(p,mood);face(mood,t)}
}
// The idle gallery and the return shot use two rows of three. A held
// resident must not be a released retainer, an escapee, or a second copy
// of someone sitting across the aisle.
const seated=people.filter(p=>p.role.endsWith('-cell')).map(p=>p.role)
assert.equal(seated.length,6)
assert.equal(new Set(seated).size,6)
assert(seated.every(role=>!/^(137|142|143|145|149|160|162)-/.test(role)))
{
 const station=new T.Group(),s=start()
 s.scene='room'
 s.land={hall:'west',done:[44,45,46,47,48,93,94,95,96,97],counts:{}}
 const idle=createPrisonIdle(station,{guards:[],clerks:[],inmates:[],ropeCourt(){},ropeRelease(){},ropeJailer(){}})
 for(let i=0;i<=210;i++){
  idle(s,.2*i,.2,i===0)
  const rows=[[],[]]
  station.traverseVisible(o=>{
   if(/^Actor_\d+-cell$/.test(o.name))rows[+(o.parent.position.x>17.7)].push(o.name.slice(6))
  })
  for(const [side,actors] of rows.entries())assert.deepEqual(actors,seated.filter((_,j)=>j%2===side))
 }
}
const V=()=>new T.Vector3(),head=V(),hips=V(),prev=V(),floor=.058
const feet=['L','R'].map(k=>hero.nodes['Foot_'+k])
const aim=new T.Vector3()
let clock=0,frames=0
const trend={}
function sample(label,n,at,low=true){
 assert(Number.isFinite(n),label+' '+at)
 if(!trend[label]||(low?n<trend[label].n:n>trend[label].n))trend[label]={n:+n.toFixed(4),at}
}
const cue=[]
// Project the moving shot with the same 9/s camera lag as the stage.
const cam=new T.PerspectiveCamera(37.85,9/16,.08,169),look=V(),eye=V(),goal=V()
const previous=V(),crossings=[],departed=new Set(),speaking=new Set()
let galleryTime=0
const visible=p=>{
 const h=p.head.getWorldPosition(aim).project(cam)
 return p.root.visible&&Math.abs(h.x)<.98&&Math.abs(h.y)<.98&&Math.abs(h.z)<1
}
for(const [step,,duration] of stories.ranch.slice(1)){
 if(step==='swing')break
 cue.push(step)
 const ticks=Math.ceil(duration*30)
 for(let i=0;i<=ticks;i++){
  const t=duration*i/ticks,at=step+'+'+t.toFixed(2)
  previous.copy(hero.root.position)
  moods.clear()
  const shot=home.pose(step,i/ticks,clock+t)
  assert(shot.every(Number.isFinite))
  const [x,y,z,r,pitch,yaw]=shot,rad=Math.PI/180
  const a=pitch*rad,d=yaw*rad,f=frames?1-Math.exp(-9*duration/ticks):1
  look.lerp(goal.set(x,y,z),f)
  eye.set(Math.sin(d)*Math.cos(a),Math.sin(a),Math.cos(d)*Math.cos(a)).multiplyScalar(r).add(goal)
  cam.position.lerp(eye,f);cam.lookAt(look);cam.updateMatrixWorld()
  if(step==='signal'&&i&&people.filter(p=>p.role.endsWith('-cell')&&visible(p)).length>=2)galleryTime+=duration/ticks
  const call=calls.find(c=>c.step===step&&t>=c.at&&t<c.at+c.span)
  if(call){
   speaking.add(step)
   assert(visible(people[call.actor]),at+' speaker off screen')
  }
  assert.deepEqual(people.filter(p=>moods.get(p)==='talk').map(p=>p.role),call?[people[call.actor].role]:[],at)
  const loc=hero.root.position
  if(step==='warning'&&i===0){
   assert(mob.every(p=>Math.abs(p.root.position.x)<1.6&&p.root.position.z+24.18<7.86))
   for(const [j,p] of people.filter(p=>p.role.endsWith('-cell')).entries()){
    assert.equal(p.root.position.z,doors[j].getWorldPosition(aim).z)
   }
  }
  for(const p of mob)if(p.root.position.z>=0&&!departed.has(p)){
   crossings.push(p.role)
   departed.add(p)
  }
  if(step==='signal'&&Math.abs(mob.at(-1).root.position.z-loc.z)<.36)
   assert(loc.x>1.6,at+' did not make way for the last row')
  if(step==='order'){
   assert(Math.abs(loc.x)<.51&&Math.cos(hero.root.rotation.y)>.91,at+' still facing the cells')
   assert(mob.at(-1).root.position.z>loc.z,at+' passed the runner')
   if(call){
    const count=mob.filter(visible).length
    sample('runnersInView',count,at)
    assert(count>0,at+' no fugitives ahead')
   }
  }
  if(i&&(step==='order'||step==='prepare'&&t<=1.44)){
   const dx=loc.x-previous.x,dz=loc.z-previous.z,yaw=hero.root.rotation.y
   const dot=(Math.sin(yaw)*dx+Math.cos(yaw)*dz)/Math.hypot(dx,dz)
   sample('forward',dot,at)
   assert(dz>.001&&dot>.87,at+' running backwards')
  }
  hero.nodes.Hips.getWorldPosition(hips)
  hero.head.getWorldPosition(head)
  if(frames)sample('hipStep',hips.distanceTo(prev),at,false)
  prev.copy(hips)
  const grounded=step==='homeRide'?t>2.33:step==='prepare'?t<1.65:true
  if(grounded){
   const lowest=Math.min(...feet.map(f=>f.getWorldPosition(aim).y))
   const ground=floor-.074*T.MathUtils.smoothstep(loc.z,0,.37)
   sample('ankleLow',lowest-ground,at)
   sample('ankleHigh',lowest-ground,at,false)
  }
  for(const [j,p] of people.entries()){
   if(!p.root.visible)continue
   const loc=p.root.position
   if(Math.abs(loc.z)<.32)sample('doorClearance',1.76-Math.abs(loc.x),at+' #'+j)
   if(!j)continue
   const dist=loc.distanceTo(hero.root.position)
   sample(guards.includes(p)?'guardGap':p.role==='elder'?'clerkGap':'inmateGap',dist,at+' #'+j)
   if(mob.includes(p)){
    sample('horseGap',loc.distanceTo(horse.body.position),at+' #'+j)
    for(const guard of guards)sample('laneGap',loc.distanceTo(guard.root.position),at+' '+p.role+' '+guard.role)
   }
  }
  frames++
 }
 clock+=duration
}
assert.deepEqual(cue,['homeRide','warning','signal','order','prepare'])
assert.deepEqual([...speaking],['warning','signal','order','prepare'])
assert.equal(crossings.length,12)
assert(galleryTime>.6,'signal should show both sides of the real cell block, visible seconds '+galleryTime)
assert.deepEqual(home.fugitives.map(p=>p.role),crossings.reverse())
assert(home.fugitives.every(p=>mob.includes(p)))
assert.equal(guards.filter(p=>p.root.position.z>0).length,3)
assert(trend.laneGap.n>.8)
// Check the eight actual contacts, before/after recoil, and the centre
// of the seven tapered strokes in the live BrushFX geometry.
for(const [i,t] of blows.entries()){
 const target=mob[[0,2,3,5][i%4]]
 const hit=dt=>home.pose('signal',(t+dt)/breakOut,homeRide+lobbyWarning+t+dt)
 const hurt=()=>people.filter(p=>moods.get(p)==='hurt').map(p=>p.role)
 hit(-.04)
 assert.deepEqual(hurt(),[])
 hit(.00001)
 const baton=guards[i%4].grip.R.getObjectByName('捕棍')
 const tip=baton.localToWorld(V().set(0,.975,0))
 const chest=target.nodes.Torso.localToWorld(V().set(0,.2,.035))
 sample('contactError',tip.distanceTo(chest),'signal+'+t,false)
 assert(tip.distanceTo(chest)<.09,'baton missed '+target.role)
 let flash
 root.traverseVisible(o=>{if(o.userData.noCut&&o.geometry?.getAttribute('color')?.itemSize===4)flash=o.geometry})
 assert.equal(flash.drawRange.count,7*9)
 const centre=V()
 for(let j=0;j<7;j++)centre.add(aim.fromBufferAttribute(flash.attributes.position,9*j))
 assert(centre.divideScalar(7).distanceTo(chest)<.035,'misplaced flash at '+t)
 hit(.11)
 assert.deepEqual(hurt(),[target.role])
 hit(.44)
 assert.deepEqual(hurt(),[])
}
home.onRoad()
assert.equal(hero.root.parent,horse.trunk)
assert(people.slice(1).every(p=>!p.root.visible))
assert(trend.guardGap.n>1&&trend.clerkGap.n>1)
assert(trend.inmateGap.n>.72&&trend.horseGap.n>.8)
assert(trend.doorClearance.n>.4&&trend.hipStep.n<.44)
assert(trend.ankleLow.n>.075&&trend.ankleHigh.n<.1)
console.log(JSON.stringify({frames,seconds:+clock.toFixed(2),trend},null,2))

// The capture props are constructed before the officer reaches the gate.
// Identity transforms on a visible but unfilled instance buffer put white
// cubes at the door. Require an empty stage until the first mounted pose.
const run=new Pursuit(),runner=player('160')
const netPose=constable(root,hero,run,[runner])
const nets=root.children.filter(n=>n.name==='捕网')
assert.equal(nets.length,4)
assert(nets.every(n=>!n.visible))
assert(run.cast())
const dist=new T.Matrix4(),knot=new T.Vector3()
for(let i=0;i<91;i++){
 const t=run.time,r=run.runners[0],s=Math.min(1,Math.max(0,(t-r.fall)/.44)),f=s*s*(3-2*s)
 runner.pose(run.x(0)-.63*f,-run.range(0),Math.PI,t,1-f,.02,.089+.15*f,'idle',3.66*Math.min(r.fall,t))
 runner.rig.rotation.x=1.49*f;runner.rig.rotation.z=.36*f
 runner.root.userData.hitAt=r.fall
 netPose(0)
 const grid=t<.32?nets[0]:nets[1]
 assert(grid.visible&&grid.instanceMatrix.array.every(Number.isFinite))
 if(t>=.32){
  runner.head.getWorldPosition(head)
  let top=-Infinity
  for(let j=0;j<grid.count;j++){
   grid.getMatrixAt(j,dist);knot.setFromMatrixPosition(dist)
   if(Math.hypot(knot.x-head.x,knot.z-head.z)<.32)top=Math.max(top,knot.y)
  }
  assert(top>head.y+.32,'net below head at '+t)
 }
 run.step(1/60)
}
const course=new T.Group(),road=new T.Group(),shooting=new Pursuit(true)
course.add(road)
const bowPose=archer(course,road,hero,shooting)
const stuck=road.children.find(g=>g.name==='矢')
for(let i=0;i<1800&&shooting.count<10;i++){
 if(shooting.nearest()>=0&&!shooting.cooldown)shooting.cast()
 const event=shooting.step(1/60)
 road.position.z=6.6*shooting.time
 hero.pose(0,-.125,0,shooting.time,0,0,.79);hero.sit();bowPose()
 if(event==='命中'){
  const j=shooting.target
  assert(stuck.visible)
  assert.equal(stuck.position.x,shooting.x(j))
  assert(Math.abs(stuck.getWorldPosition(aim).z-.24+shooting.range(j))<.001)
  road.position.z+=2.5;bowPose(.5)
  assert(Math.abs(stuck.getWorldPosition(aim).z-.24+shooting.range(j)-2.5)<.001)
 }
}
assert.equal(shooting.count,10)
console.log('Gate empty, 91 net frames, ten fixed targets and embedded arrows checked.')
