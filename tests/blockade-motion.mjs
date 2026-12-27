// Check the real archer and sword rigs with the same growth coefficients as Vite.
// This is a pose regression test. Browser gameplay is covered by battle-rider.
import assert from 'node:assert/strict'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {Group,Vector3} from 'three'
import {combat} from '../art/edo-ui/runtime/growth-plugin.mjs'

const where=pathToFileURL('src/battle/combat.ts')
const hook=registerHooks({
 resolve(spec,ctx,next){
  if(/^\.{1,2}\//.test(spec)&&!spec.split('/').pop().includes('.'))spec+='.ts'
  return next(spec,ctx)
 },
 load(url,ctx,next){
  const file=next(url,ctx)
  if(!url.endsWith('.ts'))return file
  let code=file.source.toString()
  if(url===where.href)code=combat(code,(s,a,b)=>{
   assert.ok(s.includes(a),'Missing hook '+a)
   return s.replace(a,b)
  }).replace("'/art","'../../art")
  return {format:'module',source:stripTypeScriptTypes(code,{mode:'transform'}),shortCircuit:true}
 }
})
const {Skirmish,step}=await import(where)
const {BattleMotion}=await import('../src/battle/motion.ts')
const {soldier}=await import('../src/battle/soldier.ts')
const {warCart}=await import('../src/battle/war-cart.ts')
const {BattleSounds}=await import('../src/battle/sounds.ts')
const {battleScale}=await import('../src/battle/camera.ts')
const {prepareRoad,roadTrain}=await import('../src/battle/road.ts')
const {forces}=await import('../src/game.ts')
const {battleResearch}=await import('../src/research.ts')
hook.deregister()
globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
const html=readFileSync(process.env.SAMURAI_ROAD_HTML||'dist/城外试玩.html','utf8')
const [s,r]=JSON.parse(html.split('const list=')[1].split(';const k=location.hash')[0]).blockade
const o={stage:13,road:true,title:'车',guided:true,boss:false,force:forces(s),study:battleResearch(s)}
prepareRoad(r,13)
while(r.road.hunter<17)assert(roadTrain(r,o,153))
const round=n=>+n.toFixed(4)
const p=new Vector3(),q=new Vector3()
function hand(rig,t,age){
 const grip=rig.actor.grip.R.getWorldPosition(p),origin=rig.muzzle.getWorldPosition(q)
 const distance=grip.distanceTo(origin)
 const draw=-rig.muzzle.position.z,loaded=rig.muzzle.children[0].visible
 if(loaded)assert(distance<.001,'Nock missed hand at '+t+' by '+distance)
 return {at:round(t),age,loaded,distance:round(distance),draw:round(draw),height:round(origin.y)}
}
function release(h){
 assert(!h.loaded&&h.draw>.54&&h.distance<.001,'Release pose mismatch at '+h.at)
}
function relaxed(h){
 assert(!h.loaded&&h.draw<.23,'String failed to spring back at '+h.at)
}
function nocked(h){
 assert(h.loaded&&h.draw>.52&&h.distance<.001,'Arrow not seated at '+h.at)
}
function checkAxe(rig){
 assert.equal(rig.actor.role,'126')
 assert.equal(rig.weapon.children.length,1,'An extra weapon is still in the hand')
 assert.equal(rig.weapon.parent,rig.actor.grip.R)
 const garment=rig.actor.nodes.Garment.geometry,tool=rig.weapon.children[0].geometry
 // The strap and axe came from the same mesh. Their rendered triangles
 // should partition it: the tool must not also be visible on his back.
 const worn=new Set(garment.index.array),held=new Set(tool.index.array)
 assert(worn.size&&held.size)
 assert([...held].every(i=>!worn.has(i)))
 assert.equal(worn.size+held.size,garment.attributes.position.count)
 return {worn:worn.size,held:held.size}
}
function contact(rig,b,foe,t){
 rig.weapon.localToWorld(p.set(0,1.147,0))
 const gap=Math.hypot(p.x-foe.x,p.z-foe.z)
 const hit={at:round(t),id:b.id,to:foe.id,gap:round(gap)}
 assert(gap<.45,'Melee missed at '+t+' by '+gap)
 if(b.role==='126'){
  const axe=rig.weapon.children[0],g=axe.geometry
  let edge=Infinity
  for(const i of g.index.array){
   p.fromBufferAttribute(g.attributes.position,i)
   if(p.y<.49)continue
   axe.localToWorld(p)
   edge=Math.min(edge,Math.hypot(p.x-foe.x,p.z-foe.z))
  }
  hit.edge=round(edge)
  assert(edge<.45,'Axe head missed at '+t+' by '+edge)
 }
 return hit
}

const wagonAges=[0,.05,.095,.105,.155,.2,.21,.26]
const hunterAges=[0,.05,.11,.12,.16,.195,.215,.22,.27]
function sample(team,mode){
 const sim=new Skirmish(o,team),untouched=new Skirmish(o,team)
 const motion=new BattleMotion(),root=new Group(),rigs=[],sound=new BattleSounds()
 const hunter=sim.units.find(u=>u.hero===153)
 const wagon=sim.units.find(u=>!u.ally&&u.slot===3)
 const chief=sim.units.find(u=>!u.ally&&u.slot===0)
 const trace={slots:team.slots,flanks:[],bows:[],cart:[],cartSounds:[],cartHits:[],skills:[],
  released:[],impacts:[],hands:[],melee:[],deaths:[],pursuit:[]}
 let cart,first,marks=0
 while(sim.result===null){
  const previous=sim.time
  sim.tick();untouched.tick()
  sound.frame(sim,previous,sim.time*1000,cue=>{
   if(cue==='bow'&&sim.arrows.some(a=>a.from===wagon&&a.start>previous&&a.start<=sim.time))trace.cartSounds.push(round(sim.time))
  })
  if(wagon.strike?.at===sim.time){
   const shots=sim.arrows.filter(a=>a.from===wagon&&a.start>=sim.time)
   const burst=trace.cart.length<3
   assert.equal(!!wagon.strike.volley,burst)
   assert.deepEqual(shots.map(a=>round(a.start-sim.time)),burst?[0,.105,.21]:[0])
   assert(shots.every(a=>!a.special&&a.to.id===wagon.strike.target),'Wagon changed target within burst')
   trace.cart.push({at:round(sim.time),target:wagon.strike.target,shots:shots.map(a=>round(a.start)),hands:[]})
  }
  if(!first&&hunter.strike?.special){
   first=hunter.strike.at
   for(const a of sim.arrows.filter(a=>a.from===hunter&&a.special))trace.released.push({at:round(a.start),target:a.to.id})
  }
  for(const {kind,unit,impact} of sim.events){
   if(kind==='skill'&&unit.ally)trace.skills.push({at:round(sim.time),id:unit.id})
   if(!impact)continue
   const event={at:round(impact.at),target:unit.id}
   if(impact.source===hunter.id&&impact.heavy&&first&&impact.at-first<1)trace.impacts.push(event)
   if(impact.source===wagon.id)trace.cartHits.push(event)
   if(unit.death===impact.at)trace.deaths.push({at:event.at,id:unit.id})
  }
  // Field.draw continues posing during the result hold. The last volley
  // may still have arrows in the air when a flank shot downs the final ally.
  const settling=sim.result!==null
  for(let sub=0;sub<(settling?60:5);sub++){
   const t=sim.time+sub*step/5,bodies=motion.sample(sim.units,t,settling?step:sub*step/5)
   for(const b of bodies){
    const rig=rigs[b.id]??=soldier(root,b,undefined,b.id===wagon.id)
    rig.actor.root.scale.setScalar(battleScale)
    rig.draw(t,t,false,sim.result,settling?t-sim.time:0)
    if(b.id===wagon.id){
     cart??=warCart(root,rig.actor)
     cart.draw(b,t)
    }
    if(b.id===chief.id)trace.axe??=checkAxe(rig)
    if(b.front&&b.strike?.at===t&&b.hp)trace.melee.push(contact(rig,b,bodies[b.strike.target],t))
    // Catch changes to reach from character rebuilds on normal attacks
    // too, including the hunter in the team that never gets a special.
    if(b.hp&&rig.missileKind==='arrow'){
     if(b.windup>0)hand(rig,t,-b.windup)
     if(b.strike?.at===t){
      const h=hand(rig,t,0)
      release(h)
      trace.bows.push({id:b.id,...h})
     }
    }
    if(!b.ally&&!b.front&&b.id!==wagon.id&&t<=.151){
     const age=round(t-.1)
     if(![-.005,0,.05].includes(age))continue
     const h=hand(rig,t,age)
     if(age<0)nocked(h)
     else if(age===0){
      release(h)
      const shot=sim.arrows.find(a=>a.from.id===b.id&&a.start===t)
      assert(shot&&shot.to.slot===(b.slot===2?0:1),'First flank arrow missed its lane')
      trace.flanks.push({slot:b.slot,target:shot.to.slot,...h})
     }else relaxed(h)
    }
    if(b.id===wagon.id){
     const seq=trace.cart.at(-1)
     if(!seq)continue
     const age=round(t-seq.at)
     if(age>.26)continue
     const h=hand(rig,t,age)
     if(!wagonAges.includes(age))continue
     h.recoil=round(rig.actor.root.position.z-b.z)
     seq.hands.push(h)
     if(age===0||seq.shots.length===3&&(age===.105||age===.21)){
      release(h)
      assert(h.height>1.6,'Wagon arrow came from ground level')
      const turn=rig.actor.root.rotation.y-b.strike.angle
      assert(Math.abs(Math.atan2(Math.sin(turn),Math.cos(turn)))<.15,'Wagon turned off target during release')
     }else if(seq.shots.length===3&&(age===.095||age===.2))nocked(h)
     else relaxed(h)
     if([.05,.155,.26].includes(age)){
      if(age===.05||seq.shots.length===3)assert(h.recoil<-.02,'Wagon did not recoil at '+t)
      else assert(Math.abs(h.recoil)<.02,'Extra recoil on a single arrow')
     }
    }
    if(mode==='hunter'&&b.id===hunter.id&&first){
     const age=round(t-first)
     if(age>.27)continue
     const h=hand(rig,t,age)
     if(hunterAges.includes(age))trace.hands.push(h)
    }
   }
  }
  if(trace.deaths.length>=3&&sim.result===null&&++marks%8===1){
   trace.pursuit.push({at:round(sim.time),walking:sim.units.filter(b=>b.walking).map(b=>b.id),winding:sim.units.filter(b=>b.windup>0&&b.hp).map(b=>b.id),arrows:sim.arrows.length})
  }
  sim.events=[];untouched.events=[]
  // This third team only needs to finish the first post-reload shot.
  if(mode==='reload'&&trace.cart.length===4&&sim.time-trace.cart[3].at>=.5)break
 }
 cart.dispose()
 assert.deepEqual(sim.units,untouched.units,'Rig sampling affected combat')
 trace.end=round(sim.time)
 trace.won=sim.result
 assert.equal(trace.flanks.length,2)
 assert(trace.bows.some(h=>h.id===hunter.id))
 assert(trace.melee.some(h=>h.id===chief.id&&h.edge!==undefined))
 assert.equal(trace.cart.length,mode==='reload'?4:3)
 for(const seq of trace.cart)assert.deepEqual(seq.hands.map(h=>h.age),wagonAges)
 const firstBurst=trace.cart[0]
 assert.equal(firstBurst.at,.725)
 assert.equal(firstBurst.target,sim.units.find(u=>u.ally&&u.slot===0).id)
 for(let i=0;i<3;i++){
  const shot=firstBurst.shots[i],hit=trace.cartHits[i]
  assert(trace.cartSounds.some(at=>at>=shot&&at-shot<step),'Missing bow cue for '+shot)
  assert(hit.at>shot&&hit.target===firstBurst.target)
  if(i)assert(Math.abs(hit.at-trace.cartHits[i-1].at-.105)<=step)
 }
 if(mode==='opening'){
  assert.equal(sim.result,false)
  assert(sim.units.filter(b=>b.ally).every(b=>!b.hp))
  assert.deepEqual(trace.skills,[])
  assert.deepEqual(trace.released,[])
  const locked={...hunter,abilityReady:false,hp:hunter.max,skill:0,windup:.12,death:0}
  let special
  const dummy=soldier(root,locked,{actor(_u,_actor,_w,_m,_age,strong){special=strong}})
  dummy.draw(6,6,false,null,0)
  trace.lockedWindup=special
  assert.equal(special,false,'Unlearned skill should not show a special windup')
 }else if(mode==='hunter'){
  assert.equal(sim.result,true)
  assert.deepEqual(trace.released,[{at:9.275,target:wagon.id},{at:9.495,target:wagon.id}])
  assert.deepEqual(trace.impacts,[{at:9.75,target:wagon.id},{at:9.975,target:wagon.id}])
  assert.deepEqual(trace.hands.map(h=>h.age),hunterAges)
  for(const h of trace.hands){
   if([0,.22].includes(h.age))release(h)
   if([.05,.27].includes(h.age))relaxed(h)
   if([.195,.215].includes(h.age))nocked(h)
  }
 }else{
  assert(trace.cart[3].at-trace.cart[2].at>=10.5)
  assert(trace.cartHits.some(e=>e.at>trace.cart[3].at&&e.target===trace.cart[3].target))
 }
 return trace
}

function lineup(level,slots){
 const team=structuredClone(r)
 team.slots=team.road.slots=slots
 team.levels[3]=team.levels[4]=team.road.aya=team.road.hunter=level
 return team
}
const results={
 opening:sample(r,'opening'),
 hunter:sample(lineup(25,[3,4,170,153,-1]),'hunter'),
 reload:sample(lineup(24,[3,4,170,-1,153]),'reload')
}
if(process.env.MOTION_RESULT)writeFileSync(process.env.MOTION_RESULT,JSON.stringify(results,null,2)+'\n')
for(const [name,t] of Object.entries(results))console.log(name,{
 end:t.end,won:t.won,cart:t.cart.map(s=>s.shots),draws:t.bows.length,melee:t.melee.length,
 gap:Math.max(...t.melee.map(h=>h.gap)),axe:t.melee.filter(h=>h.edge!==undefined).map(h=>h.edge),
 released:t.released,impacts:t.impacts
})
