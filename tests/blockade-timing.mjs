// Match the Vite build's real progression and research coefficients, including
// the retainers' mitigation. Plain combat.ts alone uses simpler demo stats.
import assert from 'node:assert/strict'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {combat} from '../art/edo-ui/runtime/growth-plugin.mjs'
import {roadRating} from '../art/edo-ui/runtime/progression.mjs'

const where=pathToFileURL('src/battle/combat.ts')
const hook=registerHooks({load(url,ctx,next){
 if(url!==where.href)return next(url,ctx)
 const code=combat(readFileSync(where,'utf8'),(s,a,b)=>{
  assert.ok(s.includes(a),'战斗成长入口已变动 '+a)
  return s.replace(a,b)
 }).replace("'/art","'../../art")
 return {format:'module',source:stripTypeScriptTypes(code),shortCircuit:true}
}})
const {Skirmish}=await import(where)
const {prepareRoad}=await import('../src/battle/road.ts')
const {forces}=await import('../src/game.ts')
const {battleResearch}=await import('../src/research.ts')
hook.deregister()
const html=readFileSync(process.env.SAMURAI_ROAD_HTML||'dist/城外试玩.html','utf8')
const [s,r]=JSON.parse(html.split('const list=')[1].split(';const k=location.hash')[0]).blockade
const options={stage:13,road:true,title:'车',guided:true,boss:false,force:forces(s),study:battleResearch(s)}
prepareRoad(r,13)
function review(r){
 const sim=new Skirmish(options,r)
 const actors=sim.units.map(u=>({id:u.id,name:u.name,ally:u.ally,hp:u.hp,attack:u.attack,power:roadRating(u)}))
 const power=actors.filter(u=>u.ally).reduce((sum,u)=>sum+u.power,0)
 const foePower=actors.filter(u=>!u.ally).reduce((sum,u)=>sum+u.power,0)
 const events=[]
 while(sim.result===null){
  sim.tick()
  for(const {unit,kind,text,impact} of sim.events){
   if(kind!=='skill'&&!unit.ally)continue
   events.push({at:+sim.time.toFixed(3),unit:unit.name,id:unit.id,kind,text,from:impact?.source,blocked:impact?.blocked,hp:unit.hp})
  }
  sim.events=[]
 }
 const team=sim.units.filter(u=>u.ally)
 return {power,foePower,actors,events,won:sim.result,end:+sim.time.toFixed(3),
  damage:team.reduce((n,u)=>n+u.damage,0),fallen:team.map(u=>u.hp?null:+u.death.toFixed(3))}
}
const opening=review(r)
const legacy=structuredClone(r)
legacy.slots=legacy.road.slots=[3,4,-1,170,153]
legacy.road.hunter=15
const old=review(legacy)
const {roadTrain}=await import('../src/battle/road.ts')
const funds=r.experience
for(let i=r.road.hunter;i<17;i++)assert(roadTrain(r,options,153))
assert.equal(r.road.hunter,17)
const run=review(r)
const levels=[]
for(const level of [12,13,14,15,16,17,20,22,25]){
 const q=structuredClone(r)
 q.levels[3]=q.levels[4]=q.road.aya=q.road.hunter=level
 const {power,won,end,actors}=review(q)
 assert.deepEqual(actors.filter(u=>!u.ally),run.actors.filter(u=>!u.ally))
 levels.push({level,power,won,end})
}
assert.equal(levels.at(-1).won,true)
assert.ok(run.events.some(e=>e.from===7))
assert.ok(Math.abs(run.foePower-15000)<500,'Stage 13 foe power drift '+run.foePower)
assert.ok(Math.abs(run.power-14000)<500,'Stage 13 opening power drift '+run.power)
// Build order 4/5 is estimated where the recordings omit a rank panel.
const snapshots=[
 [1103,4.4,[3,4,153,170,-1]],
 [1142,5.1,[3,4,153,170,-1]],
 [1148,4.9,[3,-1,153,170,4]],
 [1348,5.1,[4,3,153,170,-1]],
 [1356,4.9,[153,170,4,3,-1]]
].map(([step,reference,slots],i)=>{
 const q=structuredClone(r)
 q.road.slots=q.slots=slots
 if(i){q.levels[3]=16;q.road.marks={3:6}}
 if(i>=3){q.road.marks[4]=5;q.road.technique={3:1}}
 const {actors,won,power,foePower,damage,fallen,end}=review(q)
 assert.deepEqual(actors.filter(u=>!u.ally),run.actors.filter(u=>!u.ally))
 assert.equal(won,false)
 assert.ok(Math.abs(end-reference)<.6,step+' pace drift '+end)
 return {step,reference,slots,estimated:i>=3,power,foePower,damage,fallen,end,delta:+(end-reference).toFixed(3)}
})
assert.ok(Math.abs(snapshots[0].power-14000)<500,'1103 power drift '+snapshots[0].power)
assert.ok(Math.abs(snapshots[1].power-16000)<500,'1142 power drift '+snapshots[1].power)
console.table(snapshots)
const summary={snapshots,formation:r.slots,force:options.force,opening,spent:funds-r.experience,run,levels,legacy:{slots:legacy.slots,run:old}}
if(process.env.TIMING_RESULT)writeFileSync(process.env.TIMING_RESULT,JSON.stringify(summary,null,2))
console.log('Original formation, Lv.15',old.power,old.end,'s')
console.log('Current formation, opening',opening.power,opening.end,'s')
console.log('Current formation, hunter Lv.17',run.power,run.end,'s',run.won?'win':'loss')
console.table(run.events.filter(e=>e.at>=4.5))
console.table(levels)
