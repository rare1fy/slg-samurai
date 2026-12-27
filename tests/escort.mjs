import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {build} from 'esbuild'
import {distance,posts} from '../src/design.ts'
import {EscortTrail,floor,slide,walkRoute} from '../src/path.ts'

const require=createRequire(import.meta.url)
const T=require('three')
const canvas=new Proxy({},{get:()=>()=>canvas})
globalThis.document={createElement:()=>({getContext:()=>canvas})}
const {outputFiles}=await build({
 stdin:{resolveDir:process.cwd(),contents:`
  export {Person} from './src/engine/people'
  export {tether} from './src/engine/tether'
 `},
 bundle:true,write:false,platform:'node',format:'cjs',external:['three']
})
const api={exports:{}}
new Function('module','require',outputFiles[0].text)(api,require)
const {Person,tether}=api.exports
const world=new T.Group(),room=new T.Group()
world.add(room)
room.position.set(1.46,.02,-5.36)
room.rotation.y=.74;room.scale.setScalar(.82)
const front=new Person(room,'lord',1.05),guard=new Person(room,'147',.872)
const plain=new Person(room,'149-held',.934),bound=new Person(room,'145',.92)
const line=tether(room,'line'),mesh=room.getObjectByName('line')
let minGap=10,maxGap=0,maxLength=0,maxError=0,samples=0
const local=g=>room.worldToLocal(g.getWorldPosition(new T.Vector3()))
function checkCarry(person,side){
 const n=person.nodes,sign=side==='R'?-1:1
 const at=o=>n.Torso.worldToLocal(o.getWorldPosition(new T.Vector3()))
 const shoulder=at(n['Arm_'+side]),elbow=at(n['Forearm_'+side]),fist=at(person.grip[side])
 assert(fist.z>elbow.z+.14&&fist.z>0,'hand twisted behind the elbow or back')
 assert(sign*fist.x>.32&&Math.abs(fist.y)<.21,'grip must stay outside the belt')
 const angle=shoulder.sub(elbow).angleTo(fist.clone().sub(elbow))
 assert(angle>1.1&&angle<2.25,'collapsed or locked elbow')
 return fist
}
function frame(leader,tail,dt){
 line()
 line(leader,tail)
 line.draw(dt)
 assert(mesh.visible)
 checkCarry(leader,'R')
 const attr=mesh.geometry.attributes.position
 const a=local(leader.grip.R),b=local(tail.grip.R).lerp(local(tail.grip.L),.5)
 let previous,length=0
 for(let i=0;i<attr.count;i+=7){
  const p=new T.Vector3()
  for(let j=0;j<7;j++)p.add(new T.Vector3().fromBufferAttribute(attr,i+j))
  p.divideScalar(7)
  const u=i/(attr.count-7)
  // Wrists can overhang a wall. The rope may sag, but its horizontal
  // projection must not detour all the way to the central aisle.
  const tension=a.clone().lerp(b,u)
  maxError=Math.max(maxError,Math.hypot(p.x-tension.x,p.z-tension.z))
  if(u===0||u===1)maxError=Math.max(maxError,p.distanceTo(tension))
  assert(p.y>.21&&p.y<=tension.y+.00001)
  if(previous)length+=p.distanceTo(previous)
  previous=p
 }
 maxLength=Math.max(maxLength,length)
 samples++
}

for(const dt of [1/60,1/15,.16]){
 const trail=new EscortTrail()
 const lead=[...posts.gate.gate]
 trail.reset([1.43,22.18],lead)
 let last=trail.follow(lead),clock=0
 const stops=['intake','fetch','record','cell','court','shop','court2','bench','exit','gate']
 for(const key of stops){
  const path=walkRoute(lead,posts[key].gate)
  for(const goal of path.slice(1)){
   const x=goal[0]-lead[0],z=goal[1]-lead[1],n=Math.ceil(Math.hypot(x,z)/(3.6*dt))
   for(let i=0;i<n;i++){
    const from=[...lead]
    slide(lead,x/n,z/n,true)
    const rear=trail.follow(lead)
    assert(distance(rear,floor(...rear))<1e-5)
    assert(distance(rear,last)<=distance(lead,from)*1.91+1e-5)
    assert.deepEqual(trail.follow(lead),rear,'oscillation while standing')
    minGap=Math.min(minGap,distance(lead,rear))
    maxGap=Math.max(maxGap,distance(lead,rear))
    const tail=key==='record'?plain:bound
    clock+=dt
    front.pose(...lead,Math.atan2(x,z),clock,1)
    tail.pose(...rear,Math.atan2(lead[0]-rear[0],lead[1]-rear[1]),clock,1)
    frame(front,tail,dt)
    last=rear
   }
  }
 }
}
for(const p of [[-8.55,-9.11],[8.55,-9.04],[8.51,15.9],[1.24,-19.02],[-7.24,-22.03]]){
 const trail=new EscortTrail()
 trail.reset(posts.fetch.gate,p)
 const back=trail.follow(p)
 assert(distance(p,back)>1.1&&distance(p,back)<1.73,'resuming at a distant gate')
 for(let i=0;i<120;i++){
  const t=i/60
  guard.pose(...p,t*Math.PI,t,1)
  plain.pose(...back,Math.atan2(p[0]-back[0],p[1]-back[1]),t,1)
  frame(guard,plain,1/60)
 }
}
line();line.draw(1/60)
assert(!mesh.visible)

// Both ropes are held through a quick reversal. The wrists turn with the
// torso while the prisoners catch up, even on the very first frame.
const second=tether(room,'second','L')
for(const dt of [1/60,1/30,1/15]){
 let prior
 for(let i=0;i<90;i++){
  const t=i*dt,yaw=i<30?0:i<60?Math.PI:-Math.PI/2
  front.pose(0,0,yaw,t,i<75?1:0)
  plain.pose(.7,-1.42,0,t,1)
  bound.pose(-.7,-1.42,0,t,1)
  line(front,bound);second(front,plain)
  line.draw(dt);second.draw(dt)
  const fists=['R','L'].map(side=>checkCarry(front,side))
  if(prior)fists.forEach((p,j)=>assert(p.distanceTo(prior[j])<.22,'grip snapped on turn'))
  prior=fists
 }
}

// Hold the hand-off, then walk a straight run and turn a right angle.
// The target is measured on the travelled path, not on the new heading.
const track=new EscortTrail()
track.reset([0,1.3],[0,0],true)
assert.deepEqual(track.follow([0,-.25]),[0,1.3])
for(let i=6;i<=200;i++)track.follow([0,-i*.05])
assert(distance(track.follow([0,-10]),[0,-8.5])<.0001)
for(let i=1;i<=12;i++)track.follow([i*.05,-10])
assert(distance(track.follow([.6,-10]),[0,-9.1])<.06)
const moved=track.follow([7,-22.5])
assert(distance(moved,[7,-22.5])<1.72&&distance(moved,floor(...moved))<1e-5)
console.log('Escort in model units',{samples,minGap,maxGap,maxLength,maxError})
assert(minGap>.9&&maxGap<1.8)
assert(maxError<.00001&&maxLength<2.3)

