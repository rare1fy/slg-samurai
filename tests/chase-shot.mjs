// Scrub the actual opening cast and post road, without booting a saved game.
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
  export {chase,mountAt,disarmAt,arrestAt,bindDoneAt} from './src/engine/edo-scenes/postroad'
  export {looseAt,hitAt,crashAt,splashAt} from './src/engine/edo-scenes/chase-shot'
 `},
 write:false,bundle:true,format:'cjs',platform:'node',external:['three'],loader:{'.css':'empty','.png':'empty'},
 plugins:[{name:'cast',setup(api){
  api.onLoad({filter:/prologue\.ts$/},({path})=>({
   loader:'ts',contents:readFileSync(path,'utf8').replace('function company(','export function company(')
  }))
 }}]
})
const api={exports:{}}
new Function('module','require',outputFiles[0].text)(api,require)
const {company,chase,mountAt,disarmAt,arrestAt,bindDoneAt,looseAt,hitAt,crashAt,splashAt}=api.exports
const root=new T.Group(),{actor,performers}=company('chase'),stage=chase(root,actor)
const object=name=>root.getObjectByName(name),world=node=>node.getWorldPosition(new T.Vector3())
const hero=object('hero'),thief=object('bandit'),bow=object('长弓'),arrow=object('截路箭')
const arm=object('挡木'),knot=object('绳结')
const lens=new T.PerspectiveCamera(38,360/780,.08,850)
function frame(t){
 const shot=stage.frame(t)
 for(const p of performers)p.update(t)
 lens.fov=shot.fov
 lens.updateProjectionMatrix()
 lens.rotation.set(-shot.pitch*Math.PI/180,shot.yaw*Math.PI/180,0,'YXZ')
 lens.position.set(0,0,shot.distance).applyQuaternion(lens.quaternion).add(new T.Vector3(...shot.at))
 lens.updateMatrixWorld()
}
function visible(node,t){
 const p=world(node).project(lens)
 assert(node.visible&&Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1,node.name+' off camera at '+t)
}
assert(mountAt<looseAt&&looseAt<hitAt&&hitAt<crashAt&&crashAt<splashAt&&splashAt<disarmAt&&disarmAt<arrestAt&&arrestAt<bindDoneAt)
frame(mountAt)
assert(!arrow.visible)
const stowed=world(bow).y
frame(looseAt)
assert.equal(hero.userData.motion,'ride')
const palm=hero.getObjectByName('Hand_L').localToWorld(new T.Vector3(.006,-.084,.005))
assert(world(bow).y>stowed+.6&&palm.distanceTo(world(bow))<.04,'bow not lifted with left hand')
const open=arm.rotation.z,target=world(knot),launch=world(arrow)
assert(open>.5&&target.z<thief.position.z&&launch.distanceTo(world(bow))<.7)
let distance=Infinity
for(let i=0;i<=30;i++){
 const t=looseAt+(hitAt-looseAt)*i/30
 frame(t)
 for(const o of [hero,thief,arrow,knot])visible(o,t)
 assert(hero.position.z>thief.position.z+3,'rider overtook the fugitive')
 assert(hero.position.x<thief.position.x&&arrow.position.x<thief.position.x-.85,'arrow crosses the fugitive')
 const gap=world(arrow).distanceTo(target)
 assert(gap<distance&&arm.rotation.z===open&&!thief.userData.fall,'premature impact at '+t)
 distance=gap
}
assert(distance<.001,'arrow missed the knot')
const before=thief.position.clone()
frame((hitAt+crashAt)/2)
assert(arm.rotation.z<open&&arm.rotation.z>0&&!thief.userData.fall)
assert(world(arrow).distanceTo(world(knot))<.001,'arrow did not follow the falling barrier')
frame(crashAt)
assert(arm.rotation.z<.001&&!thief.userData.fall)
const barrier=new T.Box3().setFromObject(arm,true)
let passed=false
for(let i=0;i<26;i++){
 const t=crashAt+i/60
 frame(t)
 visible(thief,t)
 if(Math.abs(thief.position.z-arm.parent.position.z)<.4){
  passed=true
  assert(thief.position.x>before.x+.7&&thief.position.x>barrier.max.x+.43,'did not dodge clear of the barrier')
 }
}
assert(passed)
frame(splashAt)
assert(thief.userData.fall>.55&&!thief.userData.detained&&thief.position.z<barrier.min.z)
frame(arrestAt)
assert(!thief.userData.detained&&!thief.userData.fall)
frame((arrestAt+bindDoneAt)/2)
assert(!thief.userData.detained,'bound too early before wraps complete')
frame(bindDoneAt+.15)
assert(thief.userData.detained&&hero.position.x>thief.position.x+.6,'guard did not close in on the other side')
const mouth=thief.getObjectByName('FaceSculpt')
assert.equal(mouth.geometry.userData.grin,false,'arrested suspect still wears the carpenter grin')
const suspect=performers.find(p=>p.body===thief)
suspect.update(bindDoneAt+.15,'bandit',Math.PI/34)
const weights=mouth.morphTargetInfluences
assert.ok(weights[1]>0&&weights[2]>.5&&weights[3]<0,'suspect must protest with a tense brow and downturned mouth')
suspect.update(bindDoneAt+.15,'bandit',Math.PI/17)
assert.ok(weights[2]<.01,'mouth stays open between words')
frame(looseAt)
assert(world(arrow).distanceTo(launch)<.001&&arm.rotation.z===open,'shot depends on playback order')
console.log('Chase OK: mounted shot, catch pin, barrier, dodge, mud and arrest.')
