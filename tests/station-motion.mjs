// Sample the live jail stage across changes of task, not just the walk clip.
import assert from 'node:assert/strict'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {readFileSync,existsSync} from 'node:fs'
import * as T from 'three'
import {posts,story} from '../src/design.ts'
import {contribute,workDuration} from '../src/deposit.ts'
import {beats,openStory} from '../src/land.ts'
import {start,finishPost,targetPost} from '../src/game.ts'
let cast
globalThis.inspectCast=x=>{cast=x}
const hooks=registerHooks({
 resolve(name,ctx,next){
  if(name.startsWith('.')&&existsSync(new URL(name+'.ts',ctx.parentURL)))return next(name+'.ts',ctx)
  return next(name,ctx)
 },
 load(url,ctx,next){
  if(/\.(css|webp|png|mp3|ogg|wav)/.test(url))return {source:'export default ""',format:'module',shortCircuit:true}
  if(!url.endsWith('.ts'))return next(url,ctx)
  let s=readFileSync(new URL(url),'utf8')
  if(url.endsWith('/src/view.ts'))s=s.replace('const facing=new Map<Person,number>()','globalThis.inspectCast({lord,marked,inmate:inmates[0]});const facing=new Map<Person,number>()')+'\nexport {indoor}'
  return {source:stripTypeScriptTypes(s,{mode:'transform'}),format:'module',shortCircuit:true}
 }
})
const canvas=new Proxy({},{get:()=>()=>canvas})
globalThis.document={createElement:()=>({getContext:()=>canvas})}
const {indoor}=await import('../src/view.ts')
hooks.deregister()
const point=(x,y,z)=>new T.Vector3(x,y,z)
const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
for(const hz of [15,20,30,60]){
 const world=new T.Group(),draw=indoor(world,()=>{}),dt=1/hz
 const s={...start(),scene:'prison',phase:'play',dialogue:'',step:11,guards:2,cells:2,pos:[...posts.court.gate],clock:100,idle:2}
 const tick=()=>draw(s,s.clock+=dt,dt,s.workTime>0||!!s.deposit.phase)
 function shot(name,duration,actors,frame){
  let peak=0,slip=0,turn=0,steps=0
  const last=new Map()
  for(let n=0;n<=Math.ceil(duration*hz);n++){
   frame(n*dt)
   tick()
   for(const a of actors){
    assert(a.root.visible,name+' lost actor '+a.role)
    const p=a.root.position.clone(),yaw=a.root.rotation.y
    const feet=['L','R'].map(side=>a.nodes['Foot_'+side].localToWorld(point(0,-.084,.16)))
    const prev=last.get(a)
    if(prev){
     peak=Math.max(peak,range(p,prev.p)/dt)
     const delta=yaw-prev.yaw
     turn=Math.max(turn,Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))/dt)
     feet.forEach((foot,j)=>{
      const old=prev.feet[j]
      if(foot.y-p.y<.0005){
       if(old.y-prev.p.y<.0005)slip=Math.max(slip,range(foot,old))
       else steps++
      }
     })
    }
    last.set(a,{p,yaw,feet})
   }
  }
  console.log(name,hz,{peak,slip,turn,steps})
  assert(peak<5.9&&turn<=9.001&&slip<.001&&steps>=4,name)
 }
 for(const [id,actor] of [[12,cast.inmate],[14,cast.marked]]){
  // The first man waits for the lever. The second can be fetched while
  // the officer is still getting up from the other side of the desk.
  for(const retry of [false,true]){
   Object.assign(s,{step:id,dialogue:id===14?'14':'',leg:0,escorting:false,workTime:0})
   for(let n=0;n<hz/2;n++)tick()
   s.dialogue=''
   const stop=workDuration(s,'court')
   shot('pickup '+id+(retry?' interrupted':''),retry?3.5:2,[cast.lord,actor],u=>{
    // Step off the trigger and walk back while the prisoner is turning.
    s.pos=[-6.52,-12.53+(retry?Math.max(0,1.58-3.55*Math.abs(u-1.35)):0)]
    const time=retry&&u>=1.13?Math.max(0,u-1.57):u
    if(!s.escorting){
     s.workTime=time
     if(time>=stop)finishPost(s,'court')
    }
   })
   assert(s.escorting)
  }
 }
 for(const [id,post] of [[11,'lever'],[15,'cell']]){
  Object.assign(s,{step:id,leg:0,escorting:false,workTime:0,pos:[...posts[post].gate]})
  const start=[...s.pos],duration=workDuration(s,post)
  let visited=false
  shot(post,3.5,[cast.lord],u=>{
   if(s.step===id){
    s.workTime=u
    if(u>=duration){
     const p=cast.lord.root.position
     visited=range(p,id===15?{x:-2.82,z:3.38}:{x:2.12,z:-19.176})<.01
     finishPost(s,post)
    }
   }
   if(s.step===16){s.dialogue='16';s.beatTime=(u-duration)%.53}
  })
  assert(visited)
  assert.deepEqual(s.pos,start)
  assert(range(cast.lord.root.position,{x:start[0],z:start[1]})<.001)
 }
 const broom=cast.lord.root.getObjectByName('竹扫帚')
 function sweep(key,price){
  Object.assign(s.stock,{wood:2000,coin:2000,food:2000})
  let low=1,high=-1,strokes=0,forward=false
  for(let n=0;n<hz*2;n++){
   const done=contribute(s,key,dt,()=>{},price)
   tick()
   assert.equal(broom.visible,!!s.deposit.phase)
   if(done)break
   if(!broom.visible)continue
   const {x}=broom.position
   low=Math.min(low,x);high=Math.max(high,x)
   if(x<-.38)forward=true
   if(x>.38&&forward){strokes++;forward=false}
   for(const side of ['L','R']){
    const v=broom.worldToLocal(cast.lord.grip[side].getWorldPosition(new T.Vector3()))
    assert(Math.hypot(v.x,v.z)<.001,'hand missed broom')
   }
  }
  assert(strokes===2&&high-low>1&&!broom.visible,key)
 }
 s.dialogue=''
 for(s.step of [3,7,9,22,23,24,25,26]){
  const post=targetPost(s)
  s.pos=[...posts[post].gate]
  sweep(post)
 }
 s.step=story.length;openStory(s);s.scene='room'
 for(const [cursor,b] of beats.entries()){
  if(![45,46,94,95].includes(b.id))continue
  Object.assign(s.land,{cursor,hall:b.hall})
  s.pos=[...b.at]
  sweep('plot-'+cursor,b.cost)
 }
 console.log('Sweeps and both grips checked at',hz,'Hz')
}
delete globalThis.inspectCast
