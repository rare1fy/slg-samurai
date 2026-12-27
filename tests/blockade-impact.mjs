// Verify where the baked arrowhead and the actual impact flash project.
// Replays use ordinary progression and damage. No WebGL or clock overrides.
import assert from 'node:assert/strict'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {Box3,Group,PerspectiveCamera,Vector3} from 'three'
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
const {soldier,missile}=await import('../src/battle/soldier.ts')
const {warCart}=await import('../src/battle/war-cart.ts')
const {BattleEffects,flightEnd}=await import('../src/battle/effects.ts')
const {battleScale,battleLens}=await import('../src/battle/camera.ts')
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

function sample(team){
 const sim=new Skirmish(o,team),motion=new BattleMotion(),scene=new Group(),rigs=[]
 const driver=sim.units.find(u=>!u.ally&&u.slot===3)
 const cam=new PerspectiveCamera(32.1,9/16,.1,1000),effects=new BattleEffects(scene,cam)
 const bolt=new Group(),arrow=missile(bolt,'arrow'),tip=new Box3().setFromObject(arrow).max.z
 const vertices=arrow.children[0].geometry.attributes.position,tipVertex=new Vector3()
 for(let i=0;i<vertices.count;i++){
  if(vertices.getZ(i)>tipVertex.z)tipVertex.fromBufferAttribute(vertices,i)
 }
 assert(tip>.7&&Math.abs(tip-tipVertex.z)<1e-6,'Arrow geometry changed')
 const shots=new Map(),approach=new Map(),hits=[]
 const flash=effects.flash.bind(effects)
 let centre,cart
 effects.flash=(x,y,z,...args)=>{centre=new Vector3(x,y,z);flash(x,y,z,...args)}
 const project=point=>point.clone().project(cam).multiply(new Vector3(180,320,0))
 while(sim.result===null){
  sim.tick()
  const t=sim.time,bodies=motion.sample(sim.units,t,0)
  cam.fov=battleLens(t,cam.position,cam.quaternion,true)
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  for(const body of bodies){
   const rig=rigs[body.id]??=soldier(scene,body,undefined,driver.id===body.id)
   rig.actor.root.scale.setScalar(battleScale)
   rig.draw(t,t,false,sim.result,0)
   if(driver.id===body.id){
    cart??=warCart(scene,rig.actor)
    cart.draw(body,t)
   }
  }
  for(const a of sim.arrows){
   if(shots.has(a)||a.start>t)continue
   const rig=rigs[a.from.id]
   assert.equal(rig.missileKind,'arrow')
   const origin=rig.muzzle.getWorldPosition(new Vector3())
   shots.set(a,origin)
   effects.begin(t,[],driver)
   effects.projectile(bolt,a,origin,bodies[a.from.id],bodies[a.to.id],driver,0,'arrow',tip)
   assert(origin.distanceTo(bolt.position)<1e-7,'Released off the string')
  }
  for(const e of sim.events){
   if(e.impact?.attack!=='arrow')continue
   const a=[...shots.keys()].find(a=>a.from.id===e.impact.source&&a.to===e.unit&&a.end<=t)
   assert(a,'Unmatched arrow at '+t)
   const origin=shots.get(a)
   shots.delete(a)
   assert.equal(flightEnd(a),t,'Visual landing missed the damage tick')
   assert(t>=a.end&&t-a.end<step+1e-7)
   const impact=motion.impact(e.unit,e.impact)
   effects.reset()
   effects.begin(t,[{...e,impact}],driver)
   const to=bodies[a.to.id]
   effects.projectile(bolt,a,origin,bodies[a.from.id],to,driver,1,'arrow',tip)
   const point=arrow.localToWorld(tipVertex.clone())
   assert(Math.abs(point.y-(a.to===driver?2.09:impact.blocked?1.28:1.16))<.001,'Wrong body height at '+t)
   const radius=Math.hypot(point.x-to.x,point.z-to.z)
   assert(Math.abs(radius-(impact.blocked?.59:.264))<.001,'Arrow passed through or stopped short at '+t)
   centre=undefined
   effects.end(t)
   assert(centre,'No contact flash at '+t)
   const error=project(point).distanceTo(project(centre))
   assert(error<.01,'Projected tip/flash separation '+error+' at '+t)
   const previous=approach.get(a)
   assert(previous,'Missing flight just before impact at '+t)
   const near=project(previous).distanceTo(project(centre))
   assert(near<.5,'Arrow tip jumped by '+near+' pixels on contact at '+t)
   hits.push({at:round(t),source:a.from.id,target:a.to.id,driver:a.to===driver,fromCart:a.from===driver,
    special:a.special,guard:impact.blocked,height:round(point.y),gap:round(error),approach:round(near),
    priorGapMs:round(1000*(t-a.end))})
  }
  for(const shot of shots.keys())if(shot.end<=t)shots.delete(shot)
  // The game removes the projectile when damage is applied. Sample the
  // previous simulation state just before that transition, too.
  const before=t+step-.0001
  for(const [a,origin] of shots){
   const end=flightEnd(a)
   if(end<=before||end>before+.0002)continue
   const pose=motion.sample(sim.units,before,before-t)
   effects.begin(before,[],driver)
   effects.projectile(bolt,a,origin,pose[a.from.id],pose[a.to.id],driver,(before-a.start)/(end-a.start),'arrow',tip)
   approach.set(a,arrow.localToWorld(tipVertex.clone()))
  }
  sim.events=[]
 }
 effects.dispose()
 cart.dispose()
 return {hits,won:sim.result,end:round(sim.time)}
}
const strong=structuredClone(r)
strong.slots=strong.road.slots=[3,4,170,153,-1]
strong.levels[3]=strong.levels[4]=strong.road.aya=strong.road.hunter=25
const opening=sample(r),victory=sample(strong)
assert.equal(opening.won,false)
assert.equal(victory.won,true)
assert(opening.hits.some(h=>h.guard))
assert(opening.hits.some(h=>!h.guard))
assert(opening.hits.filter(h=>h.fromCart).length>=3)
assert(victory.hits.filter(h=>h.driver&&h.special).length>=2)
if(process.env.IMPACT_RESULT)writeFileSync(process.env.IMPACT_RESULT,JSON.stringify({opening,victory},null,2)+'\n')
for(const {hits,won,end} of [opening,victory])console.log({
 won,end,arrows:hits.length,fromCart:hits.filter(h=>h.fromCart).length,toCart:hits.filter(h=>h.driver).length,
 maxFlashGap:Math.max(...hits.map(h=>h.gap)),maxApproach:Math.max(...hits.map(h=>h.approach)),
 maxPriorGapMs:Math.max(...hits.map(h=>h.priorGapMs))
})
