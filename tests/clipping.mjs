import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {build} from 'esbuild'
import {floor,slideHall} from '../src/path.ts'
import {posts,distance} from '../src/design.ts'
import {officePose,seatedAt} from '../src/office.ts'
import {buildings,points} from '../src/campaign.ts'
import {Skirmish,auto,createRoster,step} from '../src/battle/combat.ts'
import {BattleMotion} from '../src/battle/motion.ts'

// 1. Indoor prison walkable bounds stay clear of workshop logs, discharge counter,
// SW crates, cell doors, and holding north gate while keeping every station reachable.
for(const [name,p] of Object.entries(posts)){
 if(name==='office')continue
 const [fx,fz]=floor(p.gate[0],p.gate[1],true)
 assert.ok(distance([fx,fz],p.gate)<1e-6,'post gate out of floor bounds: '+name)
}
assert.ok(floor(-6,11.5,true)[0]>=-3.31,'discharge counter excluded from walkable floor')
assert.ok(floor(-5.8,21.8,true)[0]>=-5.22,'SW crates excluded from walkable floor')
assert.ok(floor(0,-28,true)[1]>=-27.65,'workshop north log stacks excluded')
assert.ok(Math.abs(floor(2,0,true)[0])<=1.16,'corridor stays clear of closed cell doors')
assert.ok(floor(6.2,17.35,true)[0]<=4.05,'holding pen north door stays clear')

// 2. Wing & land hall slideHall blocks side walls, bay divider posts, and standing NPCs.
for(const sx of [-3,3]){
 const p=[sx,1]
 slideHall(p,0,-2,[],true)
 assert.ok(Math.hypot(p[0]-sx,p[1]+.281)>=.619,'wing bay divider post blocks player')
}
{
 const p=[0,3.17]
 slideHall(p,3,0,[[1.47,3.17,.85]],true)
 assert.ok(Math.hypot(p[0]-1.47,p[1]-3.17)>=.849,'wing attendant blocks player')
}
{
 const p=[-8,0]
 slideHall(p,-2,0,[],false)
 assert.ok(p[0]>=-8.55,'hall side wall blocks player')
}

// 3. Office handover keeps magistrate and prisoner separated throughout entry.
for(let t=0;t<=seatedAt;t+=.05){
 const pose=officePose({from:[13.58,17.14],time:t,returning:false})
 assert.ok(distance(pose.player,pose.prisoner)>=.8,'office entry actor overlap at t='+t.toFixed(2))
}

// 4. Campaign encounter 9-1 stays outside 河畔牧场 footprint.
{
 const ranch=buildings.find(b=>b.name==='河畔牧场')
 const p91=points.find(p=>p.label==='9-1')
 assert.ok(ranch&&p91)
 assert.ok(distance(p91.at,ranch.at)>2.8,'9-1 overlaps 河畔牧场')
}

// 5. Battle same-team units stay separated in both sim and display space.
for(const stage of [0,1,3,8,13]){
 const roster=createRoster();auto(roster,stage)
 const sim=new Skirmish({stage,title:'clip',force:210,guided:true,boss:stage===0||stage>=3},roster)
 const motion=new BattleMotion()
 while(sim.result===null){
  sim.tick()
  const bodies=motion.sample(sim.units,sim.time,0)
  for(let a=0;a<bodies.length;a++){
   const u=bodies[a];if(!u.hp)continue
   for(let b=a+1;b<bodies.length;b++){
    const v=bodies[b];if(!v.hp||u.ally!==v.ally)continue
    assert.ok(Math.hypot(u.x-v.x,u.z-v.z)>=.82,'battle display overlap stage='+stage+' t='+sim.time.toFixed(2))
   }
  }
  sim.events=[]
 }
}

// 6. Character hands clear torso surface in sit / kneel / restless poses even on stout/elder rigs.
const require=createRequire(import.meta.url)
const T=require('three')
const canvas=new Proxy({},{get:()=>()=>canvas})
globalThis.document={createElement:()=>({getContext:()=>canvas})}
const {outputFiles}=await build({
 stdin:{resolveDir:process.cwd(),contents:`export {Person} from './src/engine/people'`},
 bundle:true,write:false,platform:'node',format:'cjs',external:['three']
})
const api={exports:{}}
new Function('module','require',outputFiles[0].text)(api,require)
const {Person}=api.exports
const root=new T.Group(),v=new T.Vector3()
for(const role of ['lord','133','166','165','elder','126']){
 const p=new Person(root,role,1,0)
 for(const mode of ['bound','sit','kneel','restless']){
  p.pose(0,0,0,1.2,0,0,0)
  p[mode](mode==='kneel'?.2:undefined,1)
  p.root.updateMatrixWorld(true)
  const torso=p.nodes.Torso,inv=torso.matrixWorld.clone().invert()
  let frontZ=-99
  torso.children.forEach(c=>{
   if(!c.isMesh)return
   const pos=c.geometry.attributes.position
   for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i).applyMatrix4(c.matrix)
    if(Math.abs(v.x)<.19&&v.y>-.18&&v.y<.25)frontZ=Math.max(frontZ,v.z)
   }
  })
  for(const side of ['L','R']){
   const w=new T.Vector3().setFromMatrixPosition(p.nodes['Hand_'+side].matrixWorld).applyMatrix4(inv)
   if(Math.abs(w.x)<.22&&w.y>-.18&&w.y<.25){
    assert.ok(w.z>=frontZ-.015,role+' '+mode+' '+side+' hand clips torso: '+w.z.toFixed(3)+' < '+frontZ.toFixed(3))
   }
  }
 }
}
console.log('Clipping regression suite passed')
