// Sample the actual opening rigs and camera without a running browser.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {build} from 'esbuild'
const require=createRequire(import.meta.url),T=require('three')
const context=new Proxy({},{get:()=>()=>context})
globalThis.document={createElement:()=>({getContext:()=>context}),addEventListener(){}}
globalThis.window={addEventListener(){}}
globalThis.requestAnimationFrame=()=>0
Object.defineProperty(globalThis,'localStorage',{value:{getItem(){return null}},configurable:true})
const source=await build({
 stdin:{resolveDir:process.cwd(),contents:`
  export {company} from './src/prologue'
  export {escort} from './src/engine/edo-scenes/postroad'
 `},write:false,bundle:true,platform:'node',format:'cjs',external:['three'],logLevel:'silent',
 plugins:[{name:'cast',setup(b){
  b.onLoad({filter:/[\\/]prologue\.ts$/},({path})=>({
   loader:'ts',contents:readFileSync(path,'utf8').replace('function company(','export function company(')
  }))
  b.onLoad({filter:/\.(?:css|png|mp3|webp)$/},()=>({loader:'empty',contents:''}))
 }}]
})
const api={exports:{}}
new Function('module','require',source.outputFiles[0].text)(api,require)
const {actor,performers,prepareMud}=api.exports.company('escort')
const root=new T.Group(),stage=api.exports.escort(root,actor)
const find=name=>root.getObjectByName(name)
const mud=prepareMud(root),tracks=find('弥七的泥脚印')
let beforeBoarding
const van=find('竹笼押车').parent,door=find('押车后扉').parent,bolt=find('押车门闩')
const hero=find('hero'),prisoner=find('prisoner'),knot=find('押绳'),lead=find('牵押绳')
const hand=hero.getObjectByName('Hand_L')
const latchHand=hero.getObjectByName('Hand_R'),doorman=find('guard').getObjectByName('Hand_R')
const handle=find('后扉握柄')
const mounts=root.children.filter(o=>o.getObjectByName('驿马'))
assert.equal(mounts.length,2)
let minGap=Infinity,maxHeight=0,minFoot=Infinity,maxPushGap=0,minHead=Infinity
const p=new T.Vector3(),q=new T.Vector3(),toCart=new T.Matrix4()
const camera=new T.PerspectiveCamera(38,360/780,.08,850)
for(let i=0;i<=1182;i++){
 const t=i/60,shot=stage.frame(t)
 for(const actor of performers)actor.update(t)
 mud.draw(t)
 if(t>=6.48){
  beforeBoarding??=tracks.count
  assert(beforeBoarding>8,'missing tracks to the cart')
  assert.equal(tracks.count,beforeBoarding,'tracks continued under the cart')
 }
 root.updateMatrixWorld()
 assert.equal(find('伸缩踏板').parent.visible,false)
 assert(knot.visible)
 assert.equal(lead.visible,t<7.16)
 if(t>=5.47&&t<=8.78){
  const grip=doorman.localToWorld(p.set(-.006,-.084,.005))
  assert(grip.distanceTo(handle.getWorldPosition(q))<.03,'unattended door at '+t)
 }
 if(t>=8.79&&t<=8.98){
  const grip=latchHand.localToWorld(p.set(-.006,-.084,.005))
  assert(grip.distanceTo(bolt.localToWorld(q.set(.02,0,-.09)))<.03,'unattended bolt at '+t)
 }
 // All three rows of rice tubs are north of z=-1.49. Test the nose,
 // hooves and tail of each horse, even on the final departure frames.
 for(const o of [prisoner,hero,...mounts]){
  const extent=mounts.includes(o)?1.2:.47
  minGap=Math.min(minGap,o.position.z-extent+1.49)
 }
 if(t<9.1){
  camera.fov=shot.fov;camera.updateProjectionMatrix()
  camera.rotation.set(-shot.pitch*Math.PI/180,shot.yaw*Math.PI/180,0,'YXZ')
  camera.position.set(0,0,shot.distance).applyQuaternion(camera.quaternion).add(new T.Vector3(...shot.at))
  camera.updateMatrixWorld()
  for(const o of [prisoner,hero]){
   p.copy(o.position);p.y+=.9;p.project(camera)
   assert(Math.abs(p.x)<.89&&Math.abs(p.y)<.72,'missed actor at '+t)
  }
 }
 if(t>=6.5&&t<8.53){
  if(t<8.32)assert.equal(door.rotation.y,1.82)
  const target=knot.localToWorld(p.set(.177,.204,-.175))
  const contact=hand.localToWorld(q.set(.006,-.084,.005))
  if(t>=6.81&&t<7.24)maxPushGap=Math.max(maxPushGap,contact.distanceTo(target))
  toCart.copy(van.matrixWorld).invert()
  p.copy(prisoner.position).applyMatrix4(toCart)
  assert(Math.abs(p.x)<.001)
  prisoner.getObjectByName('Actor_149-held').traverseVisible(mesh=>{
   if(!mesh.isMesh)return
   const positions=mesh.geometry.attributes.position
   const local=new T.Matrix4().multiplyMatrices(toCart,mesh.matrixWorld)
   for(let j=0;j<positions.count;j++){
    p.fromBufferAttribute(positions,j).applyMatrix4(local)
    if(p.z< -1.785)continue
    maxHeight=Math.max(maxHeight,p.y)
    minFoot=Math.min(minFoot,p.y-.931)
    assert(Math.abs(p.x)<.79,'side rail at '+t)
   }
  })
  const face=prisoner.getObjectByName('Head')
  const head=hero.getObjectByName('Head')
  minHead=Math.min(minHead,face.getWorldPosition(p).distanceTo(head.getWorldPosition(q)))
 }
 if(t>=8.99){
  assert.equal(door.rotation.y,0)
  assert(Math.abs(bolt.position.x-1.45)<.001)
 }
}
mud.dispose()
assert.equal(tracks.parent,null)
console.log('Forced boarding (metres)',{minGap,maxHeight,minFoot,maxPushGap,minHead})
assert(minGap>.5,'column too close to rice')
assert(maxHeight<2.517,'head through roof')
assert(minFoot>-.004,'foot through sill')
assert(maxPushGap<.12,'hands missed the restraint')
assert(minHead>.31,'faces overlapped during push')
