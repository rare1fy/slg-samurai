// Exercise the opening cast and the actual path, animation and horse rigs.
// Measure relative to the moving barrel so an actor crossing the far side
// of the horse cannot pass simply because the camera hides the trailing leg.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {build} from 'esbuild'
const require=createRequire(import.meta.url),T=require('three')
const canvas=new Proxy({},{get:()=>()=>canvas})
globalThis.document={createElement:()=>({getContext:()=>canvas}),addEventListener(){}}
globalThis.window={addEventListener(){}}
globalThis.requestAnimationFrame=()=>0
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null},configurable:true})
const {outputFiles}=await build({
 stdin:{resolveDir:process.cwd(),contents:`
  export {company} from './src/prologue'
  export {chase,escort} from './src/engine/edo-scenes/postroad'
  export {openingArrival} from './src/engine/edo-scenes/opening-arrival'
  export {blackSteed} from './src/battle/black-steed'
  export {battleScale} from './src/battle/camera'
  export {takeWolf} from './src/battle/wolf-relief'
  export {Person} from './src/engine/people'
 `},
 write:false,bundle:true,format:'cjs',platform:'node',external:['three'],logLevel:'silent',
 loader:{'.css':'empty','.png':'empty','.mp3':'empty','.webp':'empty'},
 plugins:[{name:'cast',setup(api){
  api.onLoad({filter:/prologue\.ts$/},({path})=>({
   loader:'ts',contents:readFileSync(path,'utf8').replace('function company(','export function company(')
  }))
 }}]
})
const api={exports:{}}
new Function('module','require',outputFiles[0].text)(api,require)
const {company,chase,escort,openingArrival,blackSteed,battleScale,takeWolf,Person}=api.exports
const frames=[
 ['chase',9.4,11,'hero'],['chase',18.17,19.21,'hero'],
 ['escort',1.11,2.18,'hero'],['escort',13.05,16.7,'hero'],
 ['arrival',17.39,18.47,'hero'],['arrival',17.39,18.47,'guard'],
 ['battle',0,1,'137']
]
function scene(part,role){
 if(part==='battle'){
  // The black horse and Araki have different scales in battle.
  const root=new T.Group(),man=new Person(root,role,battleScale),mount=blackSteed(root,man)
  return {root,rider:man.root,draw(t){mount.draw({x:1.68,z:-5.8},takeWolf+t,takeWolf+t,t,false)}}
 }
 const {actor,performers}=company(part),root=new T.Group()
 const stage=part==='arrival'?openingArrival(root,actor,()=>{},true):part==='escort'?escort(root,actor):chase(root,actor)
 const rider=performers.find(p=>p.body.name===role).body
 return {root,rider,draw(t){
  stage.frame(t)
  for(const p of performers)p.update(t)
 }}
}
for(const [part,at,end,role] of frames){
 const {root,rider,draw}=scene(part,role)
 const horses=[]
 root.traverse(n=>{if(n.name==='驿马')horses.push(n)})
 const v=new T.Vector3()
 let lowest=Infinity,ground=false,seated=false,over=false
 for(let t=at;t<=end;t+=1/90){
  draw(t)
  const horse=horses.sort((a,b)=>a.parent.position.distanceTo(rider.position)-b.parent.position.distanceTo(rider.position))[0]
  const {saddle}=rider.userData
  if(saddle===0)ground=true
  if(saddle===1){
   seated=true
   const hips=horse.worldToLocal(rider.getObjectByName('Hips').getWorldPosition(v))
   assert.ok(Math.abs(hips.y-1.455)<.015&&Math.abs(hips.z+.133)<.015,part+' rider off saddle')
  }
  for(const leg of ['L','R'])for(const [node,len,radius] of [
   ['Foot_',0,.092],['Shin_',0,.105],['Shin_',-.18,.094],['Leg_',-.18,.097]
  ]){
   const m=rider.getObjectByName(node+leg)
   const {x,y,z}=horse.worldToLocal(m.localToWorld(v.set(0,len,0)))
   // Rounded envelope through the back and haunches in horse.ts.
   const gap=Math.hypot(x,Math.max(0,y-1.028,.96-y),Math.max(0,Math.abs(z+.09)-.526))-.311
   lowest=Math.min(lowest,gap-radius)
   assert.ok(gap>radius,part+' '+role+' '+node+leg+' in horse at '+t)
   if(node==='Foot_'&&Math.abs(x)<.07&&y>1.48&&z<-.32)over=true
  }
 }
 assert(ground&&seated&&over,part+' '+role+' incomplete sweep from '+at)
 console.log(part,role,at,'minimum limb clearance',lowest.toFixed(3))
}
