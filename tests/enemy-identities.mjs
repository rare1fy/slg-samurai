import assert from 'node:assert/strict'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {readFileSync,existsSync} from 'node:fs'
import * as T from 'three'
import {ids,roster} from '../art/edo-cast/roster.js'
import {points,battleStage,newCampaign} from '../src/campaign.ts'
import {Skirmish,auto,createRoster,attackType,step} from '../src/battle/combat.ts'
import {prepareRoad} from '../src/battle/road.ts'
import {BattleMotion} from '../src/battle/motion.ts'

const hooks=registerHooks({
 resolve(specifier,ctx,next){
  if(specifier.startsWith('.')&&existsSync(new URL(specifier+'.ts',ctx.parentURL)))return next(specifier+'.ts',ctx)
  return next(specifier,ctx)
 },
 load(url,ctx,next){
  if(/\.(css|webp|png|mp3|ogg|wav)/.test(url))return {source:'export default ""',format:'module',shortCircuit:true}
  if(!url.endsWith('.ts'))return next(url,ctx)
  const source=stripTypeScriptTypes(readFileSync(new URL(url),'utf8'),{mode:'transform'})
  return {source,format:'module',shortCircuit:true}
 }
})
const canvas=new Proxy({},{get:()=>()=>canvas})
globalThis.document={createElement:()=>({getContext:()=>canvas})}
const {opponents}=await import('../src/engine/districts.ts')
const {soldier}=await import('../src/battle/soldier.ts')
const {Field}=await import('../src/battle/field.ts')
hooks.deregister()

const id=role=>String(ids[role]??role)
const keys=['role','slot','front','boss','hp','max','attack','damage','period','guard','windup','target','swing','death','x','z']
const state=sim=>sim.units.map(u=>[...keys.map(k=>u[k]),attackType(u),u.strike,u.hit])
const changed=[]
let battles=0,frames=0,contacts=0
function check(o){
 const r=createRoster()
 if(o.road)prepareRoad(r,o.stage,true)
 else auto(r,o.stage)
 const sim=new Skirmish(o,r),enemies=sim.units.filter(u=>!u.ally)
 const lead=enemies.find(u=>u.boss)??enemies[0]
 const actors=enemies.map(u=>id(u.model??u.role))
 assert.equal(new Set(actors).size,actors.length,o.title+' '+actors)
 assert.equal(id(lead.role),id(o.opponent),o.title+' commander')
 assert(!lead.model)
 battles++
 const spare=enemies.find(u=>u.model)
 if(!spare)return
 changed.push(o.title)
 assert.equal(roster.get(id(spare.model)).build,roster.get(id(spare.role)).build)
 const baseline=new Skirmish(o,r)
 for(const u of baseline.units)delete u.model
 const motion=new BattleMotion(),bodies=motion.sample(sim.units,0,0)
 const root=new T.Group(),rigs=new Map()
 for(const u of enemies){
  const body=bodies[u.id]
  rigs.set(u,{...soldier(root,body),body})
 }
 const oldBody={...bodies[spare.id],model:undefined}
 const original=soldier(root,oldBody),replacement=rigs.get(spare)
 assert.equal(replacement.actor.role,spare.model)
 assert.equal(replacement.missileKind,original.missileKind)
 assert.equal(replacement.weapon.scale.y,original.weapon.scale.y)
 assert.equal(!!replacement.actor.spear,!!original.actor.spear)
 const head=Field.prototype.speakerHead.call({rigs,headPosition:h=>h},+id(lead.role))
 assert.equal(head,rigs.get(lead).actor.head,'speech must follow the commander')
 const tip=rig=>spare.front?rig.weapon.localToWorld(new T.Vector3(0,1.147,0)):rig.muzzle.getWorldPosition(new T.Vector3())
 const before=contacts
 while(sim.result===null){
  sim.tick();baseline.tick()
  assert.deepEqual(state(sim),state(baseline),o.title+' t='+sim.time)
  motion.sample(sim.units,sim.time,step)
  Object.assign(oldBody,bodies[spare.id],{model:undefined})
  original.draw(sim.time,sim.time,false,sim.result,0)
  replacement.draw(sim.time,sim.time,false,sim.result,0)
  assert(tip(original).distanceTo(tip(replacement))<1e-6,'weapon path changed at '+sim.time)
  if(spare.strike?.at===sim.time)contacts++
  frames++
 }
 assert(contacts>before)
 assert.equal(sim.result,baseline.result)
 assert.equal(sim.time,baseline.time)
}
for(const [i,p] of points.entries()){
 if(p.kind==='chest')continue
 const stages=[0,1,3].includes(i)?[4,5,6]:[5,6,7].includes(i)?[8,9,10]:[battleStage(newCampaign(),i)]
 for(const stage of stages)check({title:p.label,stage,road:i<=14,boss:p.kind==='boss'||p.kind==='loss',
  guided:true,force:0,scriptedLoss:p.kind==='loss',opponent:opponents[p.label]})
}
assert.equal(opponents['2-3'],'163')
assert(!Object.values(opponents).includes('171'),'Sasuke is already in custody')
assert.deepEqual(changed,['6-2','6-4','7-4','9-3'])
// A legacy party with Sasuke in front still needs its duplicate masked archer replaced.
for(const stage of [8,9,10])check({title:'legacy-2-3',stage,road:true,boss:false,guided:true,force:0,opponent:'171'})
assert.deepEqual(changed.slice(-3),['legacy-2-3','legacy-2-3','legacy-2-3'])
console.log({battles,changed,frames,contacts})
