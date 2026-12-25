import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {distance,posts} from '../src/design.ts'
import {start,finishPost} from '../src/game.ts'
import {workDuration} from '../src/deposit.ts'
import {slide} from '../src/path.ts'

const require=createRequire(import.meta.url),T=require('three')
const canvas=new Proxy({},{get:()=>()=>canvas})
globalThis.document={createElement:()=>({getContext:()=>canvas}),addEventListener(){}}
globalThis.window={addEventListener(){}}
globalThis.requestAnimationFrame=()=>0
globalThis.devicePixelRatio=1
Object.defineProperty(globalThis,'localStorage',{value:{getItem(){return null}},configurable:true})
const result=await build({
 stdin:{resolveDir:process.cwd(),contents:"export {indoor} from './src/view'"},
 write:false,bundle:true,format:'cjs',platform:'node',external:['three'],
 plugins:[{name:'headless',setup(api){
  api.onLoad({filter:/[\\/]view\.ts$/},({path})=>({
   loader:'ts',contents:readFileSync(path,'utf8').replace('function indoor(','export function indoor(')
  }))
  api.onLoad({filter:/\.(?:css|png|mp3|webp)$/},()=>({loader:'empty',contents:''}))
 }}],logLevel:'silent'
})
const module={exports:{}}
new Function('module','require',result.outputFiles[0].text)(module,require)
const room=new T.Group(),draw=module.exports.indoor(room)
const gate=room.getObjectByName('工坊格扉'),bolt=room.getObjectByName('工坊回闩')
const cast=room.children.filter(child=>child.userData.castActor)
const officer=room.getObjectByName('Actor_141').parent
const pos=o=>[o.position.x,o.position.z]
const s=start(),z=gate.position.z,closed=()=>assert(Math.abs(gate.position.x)<1e-5&&Math.abs(bolt.position.x-1.676)<.001,'left open '+s.pos)
let t=0,dt=1/30,samples=0,minimum=10
function frame(working=false){
 draw(s,t+=dt,dt,working)
 for(const actor of cast){
  if(!actor.visible)continue
  const [x,y]=pos(actor)
  if(Math.abs(y-z)>.56||Math.abs(x)>1.72)continue
  samples++
  assert(x-.46>gate.position.x+1.677,'door struck '+actor.children[0].name+' at '+[x,y])
  assert(Math.abs(x)<1.17,'post struck '+actor.children[0].name+' at '+[x,y])
 }
}
function move(goal){
 const a=[...s.pos],count=Math.ceil(distance(a,goal)/(3.6*dt))
 for(let j=0;j<count;j++){
  slide(s.pos,(goal[0]-a[0])/count,(goal[1]-a[1])/count,true)
  frame()
 }
 assert(distance(s.pos,goal)<.001)
}
function idle(){for(let j=0;j<1.3/dt;j++)frame()}
Object.assign(s,{step:11,dialogue:'',pos:[...posts.lever.gate]})
frame();closed()
s.step=12;s.dialogue='12'
for(let j=0;j<90;j++){
 s.beatTime=j*dt
 frame()
 if(j===22)assert(gate.position.x<-3.4)
}
closed()
for(const step of [12,14,124]){
 const routes=[[0,-21.438],[.788,-22.26],[-.788,-22.26],[0,-23.06],[0,-22.26]].map(pad=>[[pad[0],-15.8],pad])
 routes.push([[0,-27],[0,-23.06]],[[4.1,-22.46],[0,-23.06]],[[-4.1,-22.46],[0,-23.06]])
 for(const [from,pad] of routes){
  Object.assign(s,{step,leg:step===124?0:1,duty:step===124?4:0,escorting:step!==124,dialogue:'',pos:[...from],workTime:0})
  frame()
  move(pad)
  const duration=workDuration(s,'shop'),saved=[...s.pos]
  for(let j=1;j*dt<duration;j++){
   s.workTime=j*dt
   frame(true)
   const prisoner=cast.find(a=>a!==officer&&a.visible&&Math.abs(a.position.x)<2.55&&a.position.z<-19&&a.position.z>-24.85)
   assert(prisoner,'lost prisoner')
   const gap=distance(pos(prisoner),pos(officer))
   minimum=Math.min(minimum,gap)
   assert(gap>1.03,'overlap '+[step,from,pad,j,gap])
  }
  assert.deepEqual(s.pos,saved,'handoff changed coordinates')
  assert(finishPost(s,'shop'))
  s.workTime=0
  idle();closed()
  move([pad[0],-16])
  idle();closed()
 }
}
// Returning to a save mid-threshold and reversing under sparse updates.
for(dt of [1/60,.16]){
 Object.assign(s,{step:25,leg:0,duty:0,escorting:false,dialogue:'',pos:[-1.095,z]})
 frame();idle()
 move([-1.095,-22.26])
 idle();closed()
 move([-1.095,z])
 move([-1.095,-22.26])
 idle();closed()
 move([0,-18.14])
 idle();closed()
}
assert(samples>200)
console.log('Workshop entry, both transfers, patrol, reversal and relocking verified.',{samples,minimum})
