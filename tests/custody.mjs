import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {build} from 'esbuild'
import {deck,lip,road,surface,transfer} from '../src/engine/custody.ts'
import {floor,slide,walkRoute,EscortTrail} from '../src/path.ts'
import {distance,posts} from '../src/design.ts'

// Exercise the scene factories directly, with the GPU and canvas drawing
// stubbed out. No game build, saves, Chrome or preview server are needed.
const require=createRequire(import.meta.url)
const T=require('three')
const canvas=new Proxy({},{get:()=>()=>canvas})
const element=()=>({style:{},dataset:{},getContext:()=>canvas,getBoundingClientRect:()=>({width:84,height:36}),setAttribute(){},append(){},remove(){},querySelector:element,querySelectorAll:()=>[]})
globalThis.document={createElement:element,createElementNS:element,addEventListener(){}}
globalThis.matchMedia=()=>({matches:false})
globalThis.window={addEventListener(){}}
globalThis.requestAnimationFrame=()=>0
globalThis.devicePixelRatio=1
Object.defineProperty(globalThis,'localStorage',{value:{getItem(){return null}},configurable:true})
globalThis.SceneProbe=class {
 domElement={width:390,height:740,dataset:{}}
 shadowMap={}
 setClearColor(){}
 setPixelRatio(){}
 setSize(){}
 render(scene){if(this.autoClear!==false)globalThis.shot=scene}
 dispose(){}
 forceContextLoss(){}
}
const files=await build({
 stdin:{resolveDir:process.cwd(),contents:`
  export {Person} from './src/engine/people'
  export {escort} from './src/engine/edo-scenes/postroad'
  export {arrival} from './src/engine/edo-scenes/street'
  export {boarding,escortActing} from './src/engine/edo-scenes/escort-acting'
  export {disembark,stepDown} from './src/engine/edo-scenes/disembark'
  export {landStage} from './src/engine/land-stage'
  export {wolfOfficeSet} from './src/engine/wolf-office-set'
  export {playDojoBriefing} from './src/dojo-briefing'
  export {rescue} from './src/engine/rescue'
  export {indoor} from './src/view'
  export {wash} from './src/inspection/wash'
  export {start} from './src/game'
  export {openStory,beats} from './src/land'
 `},
 write:false,bundle:true,format:'cjs',platform:'node',external:['three'],
 plugins:[{name:'headless',setup(build){
  build.onLoad({filter:/[\\/](land-stage|wolf-office-set|dojo-briefing)\.ts$/},({path})=>({
   loader:'ts',contents:readFileSync(path,'utf8').replace('new T.WebGLRenderer','new globalThis.SceneProbe')
  }))
  build.onLoad({filter:/[\\/]view\.ts$/},({path})=>({
   loader:'ts',contents:readFileSync(path,'utf8').replace('function indoor(','export function indoor(')
  }))
  build.onLoad({filter:/\.(?:css|png|mp3|webp)$/},()=>({loader:'empty',contents:''}))
 }}],logLevel:'silent'
})
const api={exports:{}}
new Function('module','require',files.outputFiles[0].text)(api,require)
const {Person,escort,arrival,landStage,indoor,start,rescue}=api.exports

// Both cutaways occur long after Yashichi and Genji left custody.
{
 const background=()=>{
  const roles=[]
  shot.traverseVisible(o=>{if(o.name.startsWith('Actor_'))roles.push(o.name.slice(6))})
  assert(!roles.some(role=>/^(142|143|145|149)(-|$)/.test(role)))
  const residents=roles.filter(role=>role.endsWith('-cell'))
  assert.equal(residents.length,1)
  return residents[0]
 }
 const scene=new T.Scene(),prison=new T.Group(),sun=new T.DirectionalLight()
 scene.add(prison,sun)
 const perspective=new T.PerspectiveCamera(40,390/844,.1,120)
 const view={scene,root:{prison},renderer:new SceneProbe(),sun,perspective}
 const office=api.exports.wolfOfficeSet({clientWidth:390,clientHeight:844,after(){}},view)
 office.draw(1,1,0,0)
 assert.equal(shot,scene)
 assert.ok(prison.getObjectByName('奉行间交赏'))
 const witness=background()
 office.dispose()
 assert.equal(prison.getObjectByName('奉行间交赏'),undefined)
 const layers=element(),oldRAF=globalThis.requestAnimationFrame
 const attached={...element(),focus(){},addEventListener(){},isConnected:true}
 let tick
 const oldCreate=document.createElement
 document.createElement=()=>attached
 globalThis.requestAnimationFrame=fn=>{tick=fn;return 1}
 globalThis.cancelAnimationFrame=()=>{}
 try{
  const close=api.exports.playDojoBriefing(layers,()=>{},()=>{},view)
  tick(50)
  assert.equal(shot,scene)
  assert.ok(prison.getObjectByName('南门点卯')?.visible)
  assert.notEqual(background(),witness)
  close()
  assert.equal(prison.getObjectByName('南门点卯').visible,false)
  assert.equal(scene.children.some(c=>c.isCamera),false)
 }finally{
  document.createElement=oldCreate
  globalThis.requestAnimationFrame=oldRAF
  delete globalThis.cancelAnimationFrame
 }
}

// Run the same aim path at a slow mobile frame rate and at 60 fps. A
// miss, and the last drops after release, must never advance the task.
for(const fps of [10,60]){
 const root=new T.Group(),camera=new T.PerspectiveCamera(40,9/16,.025,70)
 let time=0,progress=0,finished=0
 const activity=api.exports.wash({root,camera,scene:new T.Scene(),hint(){},
  progress(n){progress=n},finish(){finished++}})
 const frame=()=>activity.frame(1/fps,time+=1/fps)
 const hold=(x,y)=>{activity.pointer('move',x,y);for(let j=0;j<fps*.35;j++)frame()}
 frame()
 activity.pointer('down',.04,.2)
 hold(.04,.2)
 assert.equal(progress,0)
 hold(.42,.37)
 const partial=progress
 assert(partial>0&&partial<50)
 activity.pointer('cancel',.42,.37)
 for(let i=0;i<fps;i++)frame()
 assert.equal(progress,partial)
 activity.pointer('down',.42,.37)
 hold(.64,.38);hold(.32,.38)
 assert(progress<80,'cleaning the sleeves also washed the feet')
 hold(.43,.57);hold(.53,.61);hold(.57,.70);hold(.39,.70)
 assert.equal(finished,1,'a complete sweep should wash off the mud at '+fps+' fps')
 activity.dispose()
}

let lowest=Infinity,highest=-Infinity,overhang=0
for(const role of ['149-held','133-held','166-held']){
 const root=new T.Group(),man=new Person(root,role)
 assert.equal(man.root.userData.castActor,true)
 const model=man.root.children[0]
 for(const enter of [true,false])for(let i=0;i<=120;i++){
  const u=i/120,f=transfer(u,enter)
  man.pose(0,f.z,f.yaw,u,0,0,f.y,'hurt')
  man.passage(f)
  root.updateMatrixWorld(true)
  const box=new T.Box3().setFromObject(model,true)
  if(box.max.z>=-1.89){
   highest=Math.max(highest,box.max.y)
   overhang=Math.max(overhang,box.max.x,-box.min.x)
  }
  if(box.min.z<=-1.63&&box.max.z>=-1.63)assert.equal(f.open,1)
  if(f.z>=-3.405&&f.z<=-1.785)assert.equal(f.ramp,1)
  for(const side of ['L','R']){
   const shoe=man.nodes['Foot_'+side],v=new T.Vector3()
   const vertices=shoe.geometry.attributes.position
   for(let j=0;j<vertices.count;j++){
    v.fromBufferAttribute(vertices,j).applyMatrix4(shoe.matrixWorld)
    lowest=Math.min(lowest,v.y-surface(v.z))
   }
  }
 }
}
console.log('Cart clearance in metres', {lowest,highest,overhang})
assert(Number.isFinite(highest)&&highest<2.517,'head through roof')
assert(overhang<.79,'body through side rails')
assert(lowest>-.004,'foot through ramp')

// Forced boarding and jumping down do not use the ramp. Check the actual
// shoes (heel and toe) through the turn, shove, crouched steps and landing.
const {boarding,escortActing,disembark,stepDown}=api.exports
let worstSlip=0
for(const role of ['149-held','133-held','166-held'])for(const enter of [true,false]){
 const root=new T.Group(),a=new Person(root,role)
 const van={body:new T.Group(),hatch:new T.Group(),ramp:new T.Group()}
 const board=boarding(van),strain=escortActing.prisoner(a.root,a)
 const soles=['L','R'].map(side=>{
  const shoe=a.nodes['Foot_'+side],p=shoe.geometry.attributes.position,points=[]
  for(let i=0;i<p.count;i++)if(p.getY(i)<-.08399)points.push(new T.Vector3().fromBufferAttribute(p,i))
  points.sort((a,b)=>a.z-b.z)
  return {shoe,ends:[points[0],points.at(-1)],previous:null,steps:0}
 })
 const v=new T.Vector3()
 for(let j=0;j<=165;j++){
  const u=j/165,t=5.43+3.75*u,frame=enter?board(t):disembark(van,u)
  a.pose(frame.x,frame.z,frame.yaw,t,0,0,frame.y,'hurt')
  a.passage(frame.step)
  if(enter)strain(t)
  else stepDown(a,u)
  root.updateMatrixWorld()
  const grounded=enter?t<=7.12||t>=7.85:u<=.52||u>=.697
  for(const name of ['Foot_L','Foot_R','Shin_L','Shin_R']){
   const mesh=a.nodes[name],p=mesh.geometry.attributes.position
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld)
    if(v.z>=-lip)assert(v.y>=deck-.004,role+' '+name+' through floor at '+u)
   }
  }
  let support=0
  for(const f of soles){
   const ends=f.ends.map(p=>p.clone().applyMatrix4(f.shoe.matrixWorld))
   if(grounded&&Math.min(...ends.map(p=>p.y))<frame.y+.0005){
    if(f.previous)for(const [i,p] of ends.entries()){
     worstSlip=Math.max(worstSlip,Math.hypot(p.x-f.previous[i].x,p.z-f.previous[i].z))
    }else f.steps++
    support++
    f.previous=ends
   }else f.previous=null
  }
  if(grounded)assert(support>0,role+' lost support at '+u)
 }
 assert(soles.every(f=>f.steps>=3),'missing steps '+role)
}
assert(worstSlip<.001,'cart shoe slid '+worstSlip+' m')
console.log('Worst planted shoe slip in both transfers (m)',worstSlip)

for(const [factory,a,b] of [[escort,4.5,19.5],[arrival,15,47.63]]){
 const root=new T.Group()
 const actor=(parent,role,x,y,z,yaw=0)=>{
  const g=new T.Group()
  parent.add(g);g.position.set(x,y,z);g.rotation.y=yaw;g.name=role
  return g
 }
 const stage=factory(root,actor)
 const body=root.getObjectByName('竹笼押车').parent
 const person=root.getObjectByName('prisoner')
 const lens=new T.PerspectiveCamera(38,360/780,.08,850)
 let last
 for(let frame=0;frame<=Math.floor((b-a)*60);frame++){
  const t=a+frame/60
  const shot=stage.frame(t)
  const p=body.worldToLocal(person.position.clone())
  const step=person.userData.passage
  if((factory===escort&&t>=6.7&&t<8.76)||(factory===arrival&&t>41.46&&t<43.11)){
   const hero=root.getObjectByName('hero')
   const dir=person.position.clone().sub(hero.position).setY(0).normalize()
   assert(Math.sin(hero.rotation.y)*dir.x+Math.cos(hero.rotation.y)*dir.z>.98,'escort faces away at '+t)
  }
  assert(!person.userData.hide)
  if(step){
   assert(Math.abs(p.x)<.001)
   assert(Math.abs(p.y-step.y)<.001)
   assert(Math.abs(p.z-step.z)<.001)
   if(Math.abs(p.z+1.63)<.55)assert(body.getObjectByName('押车后扉').parent.rotation.y>1.8)
  }else assert(Math.abs(p.x)>1.44||Math.abs(p.z)>2.16,'rail at '+t+' '+p.toArray())
  if(factory===escort&&t>5.9&&t<8.55||factory===arrival&&t>40.61&&t<47.6){
   lens.fov=shot.fov
   lens.updateProjectionMatrix()
   lens.rotation.set(-shot.pitch*Math.PI/180,shot.yaw*Math.PI/180,0,'YXZ')
   lens.position.set(0,0,shot.distance).applyQuaternion(lens.quaternion).add(new T.Vector3(...shot.at))
   lens.updateMatrixWorld()
   const focus=person.position.clone().add(new T.Vector3(0,.81,0)).project(lens)
   assert(Math.abs(focus.x)<.89&&Math.abs(focus.y)<.72,'out of frame at '+t+' '+focus.toArray())
  }
  if(last)assert(last.distanceTo(person.position)<.17,'teleport at '+t)
  last=person.position.clone()
 }
}
{
 const root=new T.Group(),sample=rescue(root)
 const actor=root.getObjectByName('Actor_151').parent
 let last
 for(let frame=0;frame<=120;frame++){
  sample(frame/60,true)
  const p=actor.position
  if(p.z>.56&&p.z<1.64){
   assert(p.x>.54&&p.x<.81,'side door or wheel')
   if(p.z<1.12)assert(p.y>.96,'dropped through side sill')
  }
  if(last)assert(last.distanceTo(p)<.2)
  last=p.clone()
 }
}
for(const id of ['escort','return']){
 const scene=landStage({clientWidth:390,clientHeight:844,after(){}},id)
 let last
 for(const [part,n] of [['warrant',90],['board',120],['depart',1],['inbound',600],['arrive',120]]){
  for(let i=0;i<=n;i++){
   scene.draw(part,i/n,i/50,0,'',1/50,{hidden:true},i/50)
   const van=shot.getObjectByName('竹笼押车').parent
   const person=shot.getObjectByName('Actor_'+(id==='escort'?'133':'166')+'-held').parent
   const p=van.worldToLocal(person.position.clone())
   const u=i/n
   // At the first warrant the prisoner steps away from the magistrate
   // before joining the centre line of the cart.
   if(id==='escort'&&part==='warrant'&&u<.69)assert(p.z<-lip-.32,'warrant staging overlaps the rear door '+p.toArray())
   else assert(Math.abs(p.x)<.001,id+' '+part+' '+i+' '+p.toArray())
   assert.equal(van.getObjectByName('伸缩踏板').parent.visible,false)
   if(part==='warrant'||part==='board'&&u<.45||part==='arrive'&&u>=.70)
    assert(Math.abs(p.y-road)<.001,'not grounded at '+part+' '+u)
   else if(part==='board'&&u>=.64||part==='depart'||part==='inbound'||part==='arrive'&&u<.52)
    assert(Math.abs(p.y-deck)<.001,'not on wagon at '+part+' '+u)
   else assert(p.y>=road-.001&&p.y<=deck+.14)
   if(part==='board'){
    if(p.z>=-lip)assert(p.y>=deck-.001,'clipped sill')
    if(u>.54&&u<.58)assert(p.y>deck,'missing lift')
   }
   if(Math.abs(p.z+1.63)<.55)assert(van.getObjectByName('押车后扉').parent.rotation.y>1.8)
   if(last)assert(last.distanceTo(person.position)<.14,id+' '+part+' '+i)
   last=person.position.clone()
  }
 }
 scene.dispose()
}

const leader=[...posts.gate.gate],trail=new EscortTrail()
trail.reset([1.43,22.18],leader)
let samples=0
let previous=trail.follow(leader)
for(const key of ['intake','fetch','record','cell','court','shop','court2','bench','exit','claim','cell2','gate']){
 const route=walkRoute(leader,posts[key].gate)
 for(let i=1;i<route.length;i++){
  const a=[...leader],b=route[i],n=Math.max(1,Math.ceil(distance(a,b)/.06))
  for(let j=0;j<n;j++){
   slide(leader,(b[0]-a[0])/n,(b[1]-a[1])/n,true)
   const tail=trail.follow(leader)
   assert(distance(leader,floor(...leader))<1e-5)
   assert(distance(tail,floor(...tail))<1e-5)
   assert(distance(tail,leader)>.9,'overlap at '+tail)
   assert(distance(previous,tail)<.12,'follower jumped at '+tail)
   previous=tail
   samples++
  }
 }
 assert(distance(leader,posts[key].gate)<.01,'blocked '+key)
}
const edge=[7,16]
slide(edge,0,7,true);assert(edge[1]<17.38)
slide(edge,0,-39,true);assert(edge[1]>11.91)
const locked=[0,-12]
slide(locked,0,-40,false);assert.equal(locked[1],-19.54)
const room=new T.Group(),draw=indoor(room),s=start()
// The cut opens inside the south door. Only the muddy escort should add
// prints, including the scripted walk through the office after input stops.
{
 const opening=start()
 const tick=()=>draw(opening,opening.clock+=.05,.05,false)
 tick()
 const marks=room.getObjectByName('弥七的泥脚印'),entry=marks.count
 assert(entry>=3,'missing approach from the door')
 for(let j=0;j<24;j++)tick()
 assert.equal(marks.count,entry,'standing still stamped new tracks')
 opening.dialogue=''
 for(let j=1;j<=34;j++){opening.pos=[0,21.58-5.46*j/34];tick()}
 for(let j=1;j<=67;j++){opening.pos=[11.6*j/67,16.12];tick()}
 assert(marks.count>entry+12,'missing prints along the escort route')
 const hall=marks.count
 opening.office={time:0,from:opening.pos,returning:false}
 for(let j=0;j<91;j++){opening.office.time=j*.05;tick()}
 assert(marks.count>hall+6,'tracks stopped at the office door')
 const end=marks.count
 opening.office.returning=true
 for(let j=0;j<55;j++){opening.office.time=j*.05;tick()}
 assert.equal(marks.count,end,'clean shoes left tracks')
 assert(marks.material.opacity<1,'old tracks did not fade')
 draw(s,0,.05,false)
 assert.equal(marks.parent,null,'tracks leaked into a new game')
}
function people(step,leg=0,escorting=false){
 Object.assign(s,{step,leg,escorting,dialogue:'',idle:1,beatTime:1})
 draw(s,1,1/60,false)
 const cast=[]
 room.traverseVisible(o=>{if(o.name.startsWith('Actor_'))cast.push(o.name.slice(6))})
 return cast
}
assert(people(1).includes('149-held'))
const first=people(2)
assert(first.includes('147')&&!first.includes('132'))
assert(people(4,1,true).includes('149-held'))
assert(people(4,2,true).includes('145'))
assert(people(5).includes('147'))
assert(people(7).includes('147-patrol')&&!people(7).includes('132'))
assert.equal(people(29).filter(id=>id==='147').length,1)
// Exercise the handoff itself, after the follower trail reaches the holding pen.
const lord=room.getObjectByName('Actor_141').parent,held=room.getObjectByName('Actor_149-held').parent
const gate=room.getObjectByName('羁押室侧门')
const pose=obj=>[obj.position.x,obj.position.z]
for(const [sx,sz,x,z] of [[0,19.72,3.86,19.72],[0,21.58,3.2,20.05],[0,21.58,4,19.37],[3.7,16.5,3.7,19.02],[3.96,21.95,4,20.42],[1,17,3.3,19.42],[1,22,3.95,19.72],[0,21.58,3.08,19.7]]){
 Object.assign(s,{step:0,leg:0,escorting:false,dialogue:'',idle:1,beatTime:1,workTime:0,pos:[sx,sz]})
 draw(s,0,1/60,false)
 s.step=1
 for(let j=1;j<=70;j++){s.pos=[sx+(x-sx)*j/70,sz+(z-sz)*j/70];draw(s,j/60,1/60,false)}
 const startPosition=pose(held)
 let min=Infinity,door=Infinity,frame=0,peak=0,last=pose(held)
 for(let i=0;i<=48;i++){
  s.workTime=i/60
  draw(s,2+s.workTime,1/60,true)
  const a=pose(lord),b=pose(held),d=distance(a,b)
  if(d<min){min=d;frame=i}
  peak=Math.max(peak,distance(last,b));last=b
  if(Math.abs(b[0]-5.015)<.46)door=Math.min(door,b[1]-19.205,20.336-b[1],gate.position.z-.823-b[1])
 }
 assert(min>1.1,'officer overlap at '+[x,z]+' frame '+frame+' from '+startPosition)
 assert(Number.isFinite(door)&&door>.49,'gate did not clear the entrance at '+[x,z])
 assert(peak<.16,'handoff jumped at '+[x,z])
 assert.deepEqual(s.pos,[x,z],'moving aside changed the player controls')
 assert(distance(pose(lord),s.pos)<.001)
 console.log('Intake',x,z,'minimum separation',min.toFixed(3))
}
const guard=room.getObjectByName('Actor_147').parent,crook=room.getObjectByName('Actor_142-held').parent
Object.assign(s,{step:5,dialogue:'5',pos:[.07,17.7],idle:1,beatTime:4,workTime:0})
draw(s,0,1/60,false)
s.step=6;s.dialogue='6';draw(s,0,1/60,false);s.dialogue=''
const min=[20,20,20]
for(let j=0;j<125;j++){
 draw(s,j/60,1/60,false)
 for(const [idx,[a,b]] of [[guard,crook],[guard,lord],[crook,lord]].entries()){
  const d=distance(pose(a),pose(b))
  if(min[idx]>d)min[idx]=d
 }
}
assert(min.every(x=>x>1.1),'Soji and Genji overlapped during handoff '+min)
console.log('Second arrest clearance',min)

// When the sixth resident is brought to work, the camera can see his
// escort and all four occupied benches. Check the actual visible rigs.
{
 const state=start(),{openStory,beats}=api.exports
 state.step=38
 openStory(state)
 Object.assign(state,{scene:'prison',pos:[0,-19.5],cells:6,guards:8,step:98,phase:'play',dialogue:''})
 state.land.done=Array.from({length:60},(_,i)=>39+i)
 state.land.cursor=beats.findIndex(b=>b.id===99)
 // The cross passage can also show the near gallery and the workbenches.
 const lenses=[[320,568],[390,844]].flatMap(([w,h])=>[state.pos,[0,-14.5],[7.8,-11]].map(([x,z])=>{
  const c=new T.PerspectiveCamera(2*Math.atan(45/228.34474*h/w)*180/Math.PI,w/h,.1,120)
  const pitch=55*Math.PI/180
  c.position.set(x,1+23.8*Math.sin(pitch),z+23.8*Math.cos(pitch))
  c.lookAt(x,1,z);c.updateMatrixWorld()
  return c
 }))
 const arrivals=new Set(),discharges=new Set()
 for(let n=0;n<=1100;n++){
  draw(state,n*.2,.2,false)
  const faces=lenses.map(()=>new Map())
  room.traverseVisible(o=>{
   if(!o.name.startsWith('Actor_'))return
   const head=o.getObjectByName('Head')?.getWorldPosition(new T.Vector3())
   if(!head)return
   const role=o.name.slice(6),id=role.split('-')[0]
   const resident=id==='146'||/-(held|cell|wood|work)$/.test(role)
   // The two routes share the passage beside the benches. Identify its
   // outbound occupant by the real stamp window, not a story farmer's id.
   if(role.endsWith('-cell')){
    if(head.x>0&&head.x<1&&head.z< -17)arrivals.add(id)
    if(Math.hypot(o.parent.position.x+3.38,o.parent.position.z-13.48)<.01)discharges.add(id)
   }
   for(const [i,camera] of lenses.entries()){
    const p=head.clone().project(camera)
    if(Math.abs(p.x)>1||Math.abs(p.y)>1)continue
    if(resident||faces[i].get(id)||id==='150'||id==='163')assert(!faces[i].has(id),'duplicate resident '+id+' in workshop shot at '+n*.2)
    faces[i].set(id,resident)
   }
  })
 }
 assert.equal(discharges.size,1)
 for(const id of discharges)arrivals.delete(id)
 assert.deepEqual(arrivals,new Set(['164','127','155','159','160','162']))
 console.log('Six distinct workshop arrivals',Array.from(arrivals))
}
console.log('Passed both prologue transfers, both land convoys, first two shifts and',samples,'escort samples.')
