import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {build} from 'esbuild'

const require=createRequire(import.meta.url)
const T=require('three')
const canvas=new Proxy({},{get:()=>()=>canvas})
globalThis.document={createElement:()=>({getContext:()=>canvas})}
const result=await build({
 stdin:{resolveDir:process.cwd(),contents:`
  export {Person} from './src/engine/people'
  export {workbench} from './src/engine/workshop'
  export {prisonActions,register,releaseWindow} from './src/engine/prison-actions'
 `},
 bundle:true,write:false,platform:'node',format:'cjs',external:['three']
})
const api={exports:{}}
new Function('module','require',result.outputFiles[0].text)(api,require)
const {Person,workbench,prisonActions,register,releaseWindow}=api.exports
const world=new T.Group(),vec=()=>new T.Vector3()
const local=(obj,base)=>base.worldToLocal(obj.getWorldPosition(vec()))
const frame=new T.Group()
frame.rotation.y=.59;frame.position.set(8,2,2);frame.scale.setScalar(.81)
world.add(frame)
let error=0,sole=0,blade=0,clearance=1
for(const [j,role] of ['149-work','142-work','146','171-wood','131-work','165-work'].entries()){
 const cast=new T.Group()
 frame.add(cast)
 const station=workbench(cast,j%2?1:-1)
 const saw=cast.getObjectByName('木工手锯'),bench=saw.parent
 const actor=new Person(cast,role,.92,j*1.37)
 station.sawWood(undefined,0,0)
 const parked=saw.position.clone()
 let near=1,far=-1
 for(let i=0;i<360;i++){
  const t=i/60
  actor.pose(...station.at,station.yaw,t,0,0,.029)
  if(i<25){
   station.sawWood(actor,t,t)
   assert(parked.distanceTo(saw.position)<.022)
   continue
  }
  if(i%13===0)actor.reply(t)
  station.sawWood(actor,t,1,i%13===0)
  near=Math.min(near,saw.position.z);far=Math.max(far,saw.position.z)
  blade=Math.max(blade,Math.abs(saw.position.x+.307))
  error=Math.max(error,local(actor.grip.R,saw).length(),local(actor.grip.L,bench).distanceTo(vec().set(.296,.976,-.282)))
  for(const side of ['L','R']){
   const ankle=actor.nodes['Foot_'+side]
   sole=Math.max(sole,Math.abs(local(ankle,actor.nodes.Hips.parent).y-.084))
   for(const key of ['Leg_','Shin_','Foot_']){
    const joint=actor.nodes[key+side]
    joint.updateWorldMatrix(true,false)
    // Test actual vertices, including the lip above the otherwise open bay.
    const m=bench.matrixWorld.clone().invert().multiply(joint.matrixWorld)
    const p=vec(),vertices=joint.geometry.attributes.position
    for(let k=0;k<vertices.count;k++){
     p.fromBufferAttribute(vertices,k).applyMatrix4(m)
     clearance=Math.min(clearance,Math.max(-.401-p.z,.621-p.y),.22-p.z,.92-Math.abs(p.x))
    }
   }
  }
 }
 assert(far-near>.28,role+' short stroke')
 station.sawWood(undefined,7,1)
 assert(parked.equals(saw.position),'unattended saw')
}
const hero=new Person(frame,'lord',1.05),draw=prisonActions(frame,hero)
const stationState={cells:6,guards:8,levels:{prison:1}}
const lever=frame.getObjectByName('工坊铜闩')
let latch=0
for(let i=0;i<=90;i++){
 const t=i/60
 hero.pose(1.2,-18.55,2.5,t)
 draw({...stationState,pos:[1.2,-18.55],step:11,leverTime:t,workTime:t},t,1/60,2,true)
 if(t<.46)continue
 for(const hand of ['L','R']){
  const target=vec().set(hand==='L'?-.216:.216,.58,0)
  latch=Math.max(latch,local(hero.grip[hand],lever).distanceTo(target))
 }
}
console.log('Workshop and latch, model units',{error,blade,sole,clearance,latch})
assert(error<.002,'palm contact')
assert(blade<.003,'blade outside slot')
assert(sole<.002,'sliding foot')
assert(clearance>0,'knees intersect bench')
assert(latch<.002,'hand lost lever')

// Check reach limits at the counter, on the pipe and with the upper hand
// following the moving broom. Vary the clerk's independent idle clock.
const elder=new Person(frame,'elder',.932),stamp=releaseWindow(frame,elder)
const inmates=[new Person(frame,'145',.92),new Person(frame,'genji',.947)]
const print=register(frame),contacts={}
let task=''
for(const actor of [hero,elder,...inmates]){
 const solve=actor.reach.bind(actor)
 actor.reach=(side,point,space=actor.nodes.Torso)=>{
  solve(side,point,space)
  const key=task+side
  contacts[key]=Math.max(contacts[key]||0,local(actor.grip[side],space).distanceTo(point))
 }
}
for(let i=0;i<=120;i++){
 const t=i/120
 task='sweep'
 hero.pose(1.2,-18.55,2.5,t)
 draw({...stationState,pos:[1.2,-18.55],step:3,deposit:{dwell:t},workTime:t},t,1/120,2,true)
 task='pipe'
 hero.pose(-2.1,5.3,-1.2,t)
 draw({...stationState,pos:[-2.1,5.3],step:15,workTime:.46+t*1.04},t,1/120,2,true)
 task='stamp'
 for(let j=0;j<9;j++)stamp(t+j*1.41,true,t*3)
 task='print'
 for(const a of inmates){
  a.pose(4.351,11.92,Math.PI,t,0,0,.056)
  print(a,2.32+t*.59)
 }
}
for(const name of ['sweep','pipe','stamp','print']){
 for(const side of ['L','R'])assert(contacts[name+side]<.002,name+' lost '+side+' contact')
}
console.log('Two-handed interactions, maximum error',Math.max(...Object.values(contacts)))
