import assert from 'node:assert/strict'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {Group,Vector3} from 'three'
import {Skirmish,auto,createRoster,step} from '../src/battle/combat.ts'
import {BattleMotion} from '../src/battle/motion.ts'
import {battleScale} from '../src/battle/camera.ts'

// Load the actual joint rig in Node. Only the flat shadow texture needs
// a canvas, and none of these checks need a renderer or a browser.
const hooks=registerHooks({
 resolve(specifier,context,next){
  if(/^\.{1,2}\//.test(specifier)&&!specifier.split('/').pop().includes('.'))specifier+='.ts'
  return next(specifier,context)
 },
 load(url,context,next){
  const file=next(url,context)
  if(!url.endsWith('.ts'))return file
  return {format:'module',source:stripTypeScriptTypes(file.source.toString(),{mode:'transform'})}
 }
})
const {soldier}=await import('../src/battle/soldier.ts')
hooks.deregister()
globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}

const p=new Vector3(),q=new Vector3()
const turn=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
let hits=0,blocks=0,plants=0,maxGap=0,maxSlip=0,maxAngle=0
for(const stage of [0,1,2,3,5,8,10,13,16,22]){
 const roster=createRoster()
 auto(roster,stage)
 const options={stage,title:'实战步法',force:210,guided:true,boss:stage===0||stage>=3}
 const sim=new Skirmish(options,roster),skip=new Skirmish(options,roster)
 const motion=new BattleMotion(),root=new Group(),rigs=[],history=[]
 while(sim.result===null){
  sim.tick()
  for(const sub of [0,step/2]){
   const t=sim.time+sub
   const bodies=motion.sample(sim.units,t,sub)
   for(const b of bodies){
    const rig=rigs[b.id]??=soldier(root,b)
    const {actor}=rig
    if(!b.boss)actor.root.scale.setScalar(battleScale)
    rig.draw(t,t,false,sim.result,0)
    if(!b.hp)continue
    const last=history[b.id]??={}
    const yaw=actor.root.rotation.y,age=t-(b.strike?.at??-10)
    if(last.yaw!==undefined)assert.ok(turn(yaw,last.yaw)<=14.21*step/2,'snapped turn')
    last.yaw=yaw
    if(b.hit?.at===t&&b.hit.blocked)blocks++
    if(actor.spear){
     actor.grip.R.getWorldPosition(p)
     actor.spear.localToWorld(q.set(0,-.389,0))
     assert.ok(p.distanceTo(q)<.001,'shaft left the rear hand')
    }
    if(b.front&&age===0){
     const foe=bodies[b.strike.target]
     const angle=Math.atan2(foe.x-b.x,foe.z-b.z)
     maxAngle=Math.max(maxAngle,turn(yaw,angle))
     maxGap=Math.max(maxGap,Math.hypot(foe.x-b.x,foe.z-b.z))
     const weapon=actor.spear??actor.grip.R.children[0]
     weapon.localToWorld(p.set(0,actor.spear?1.428:1.147,0))
     assert.ok(Math.hypot(p.x-foe.x,p.z-foe.z)<.45,'missed melee contact')
     hits++
    }
    for(const side of ['L','R']){
     actor.nodes['Foot_'+side].localToWorld(p.set(0,-.084,0))
     const height=Math.abs(p.y-actor.root.position.y)
     if(b.front&&!b.walking&&age<=.18)assert.ok(height<.001,'lifted foot during contact')
     if(height>.0001){last[side]=null;continue}
     if(last[side]){
      maxSlip=Math.max(maxSlip,p.distanceTo(last[side]))
      plants++
     }
     ;(last[side]??=new Vector3()).copy(p)
    }
   }
  }
  sim.events=[]
 }
 if(stage===2){
  // Preserve the last hit and the celebration, then sample the actual rigs
  // through the three farm replies. Neither dialogue nor IK may move a unit.
  const pair=motion.bodies.filter(b=>b.ally&&b.hp)
  assert.equal(pair.length,2)
  const soles=new Map()
  let raised=0,lowered=0,steps=0,maxTurn=0,slip=0
  for(let i=1;i<=400;i++){
   const tail=i/60,t=sim.time+tail,elapsed=tail-1
   const speaker=['lord','ronin',null][Math.floor(elapsed/1.92)]
   for(const b of pair){
    const other=pair.find(u=>u!==b)
    const rig=rigs[b.id],{actor}=rig,root=actor.root
    const yaw=root.rotation.y
    rig.draw(t,t,false,true,tail,elapsed<0?undefined:{other,elapsed,age:elapsed%1.92,speaking:b.role===speaker})
    maxTurn=Math.max(maxTurn,turn(yaw,root.rotation.y))
    assert.ok(Math.hypot(root.position.x-b.x,root.position.z-b.z)<1e-6)
    if(elapsed>1.4)assert.ok(turn(root.rotation.y,Math.atan2(other.x-b.x,other.z-b.z))<.02)
    if(b.role!=='ronin')continue
    rig.weapon.localToWorld(p.set(0,1.147,0))
    if(elapsed===0)raised=p.y
    if(elapsed>1.4){
     lowered=Math.max(lowered,p.y)
     assert.ok(p.y>0,'sword beneath ground')
    }
    for(const side of ['L','R']){
     const foot=actor.nodes['Foot_'+side]
     foot.localToWorld(p.set(0,-.084,0))
     if(Math.abs(p.y-root.position.y)>.0001){
      if(soles.delete(foot)&&elapsed>.03)steps++
     }else if(soles.has(foot))slip=Math.max(slip,soles.get(foot).distanceTo(p))
     else soles.set(foot,p.clone())
    }
   }
  }
  console.log('Farm response',{steps,raised,lowered,maxTurn,slip})
  assert.ok(steps>=2&&lowered<raised*.55&&maxTurn<.15&&slip<.001)
 }
 skip.skip()
 assert.equal(sim.result,skip.result)
 assert.equal(sim.time,skip.time)
 assert.deepEqual(sim.units,skip.units,'rendering changed simulation')
}
assert.ok(hits>100&&plants>1000&&blocks>0)
assert.ok(maxSlip<.001&&maxGap<1.96&&maxAngle<.01)
console.log('Combat motion verified',{hits,blocks,plants,maxSlip,maxGap,maxAngle})
