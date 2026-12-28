// Run the same growth transform used by Vite, without building a game package.
import assert from 'node:assert/strict'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {readFileSync} from 'node:fs'
import {combat} from '../art/edo-ui/runtime/growth-plugin.mjs'
import {init,rating,roadRating} from '../art/edo-ui/runtime/progression.mjs'
import font from '../ui/font.js'
import {screens} from '../tools/pxui/road.mjs'

const source=new URL('../src/battle/combat.ts',import.meta.url)
const hook=registerHooks({
 resolve(spec,ctx,next){
  if(/^\.{1,2}\//.test(spec)&&!spec.split('/').at(-1).includes('.'))spec+='.ts'
  return next(spec,ctx)
 },
 load(url,ctx,next){
  if(url!==source.href)return next(url,ctx)
  const code=combat(readFileSync(source,'utf8'),(text,from,to)=>{
   assert(text.includes(from),from)
   return text.replace(from,to)
  }).replace("'/art","'../../art")
  return {format:'module',source:stripTypeScriptTypes(code),shortCircuit:true}
 }
})
const {Skirmish,createRoster,skillClock}=await import(source)
const {prepareRoad,roadLabels,learnRoad,canLearnRoad,roadSave,promote}=await import('../src/battle/road.ts')
const {bindRoad,showRoad}=await import('../src/pxui/road.ts')
const {start}=await import('../src/game.ts')
const {story}=await import('../src/design.ts')
const {buildings}=await import('../src/campaign.ts')
const {battleResearch}=await import('../src/research.ts')
hook.deregister()

const o={stage:13,road:true,title:'铁甲弓车',guided:true,boss:false,force:304}
const r=prepareRoad(init(createRoster()),13)
r.levels[3]=r.levels[4]=r.road.aya=15
r.road.hunter=13
r.road.shards={4:12}
const units=(r,o)=>new Skirmish(o,r).units.filter(u=>u.ally)
const sheet=(r,o)=>units(r,o).map(u=>{
 const info=roadLabels(r,o,u.hero)
 assert.deepEqual([info.slot,info.hp,info.atk,info.power],[u.slot,u.max,u.attack,roadRating(u)])
 assert.equal(info.h.front,u.front)
 return [u.hero,u.max,u.attack,info.power]
})
const reference=[[3,3288,333,3787],[4,3069,322,3707],[153,2306,339,3040],[170,2127,323,2858]]
assert.deepEqual(sheet(r,o),reference)
// Non-road rating(u) stays unchanged for city retainers and story battles.
assert.deepEqual(units(r,o).map(rating),[1043,1021,837,787])
// Stage 13 roadRating uses one shared unit for allies and enemies (~14K / ~16K vs ~15K).
{
 const s13=structuredClone(r)
 s13.road.hunter=17
 const openingSim=new Skirmish(o,s13)
 const foePow=openingSim.units.filter(u=>!u.ally).reduce((n,u)=>n+roadRating(u),0)
 const openPow=openingSim.units.filter(u=>u.ally).reduce((n,u)=>n+roadRating(u),0)
 assert.ok(Math.abs(foePow-15000)<500,'Stage 13 foe power '+foePow)
 assert.ok(Math.abs(openPow-14000)<500,'Stage 13 opening ally power '+openPow)
 s13.levels[3]=16
 s13.road.marks={3:6}
 const rematchPow=new Skirmish(o,s13).units.filter(u=>u.ally).reduce((n,u)=>n+roadRating(u),0)
 assert.ok(Math.abs(rematchPow-16000)<500,'Stage 13 rematch ally power '+rematchPow)
}
// Early road mechanics (enemy.level pressure & front-row archer exposure) stay
// limited to Area 1, Area 2 and the Area 3 roadblock (stages 4..13).
{
 const s14={stage:14,road:true,title:'3-1',guided:true,boss:false,force:304}
 const sim14=new Skirmish(s14,r)
 assert.ok(sim14.units.filter(u=>!u.ally).every(u=>u.level===undefined))
 const frontSwap=structuredClone(r)
 frontSwap.slots=frontSwap.road.slots=[153,170,3,4,-1]
 const back14=new Skirmish(s14,r),front14=new Skirmish(s14,frontSwap)
 const foeA=back14.units.find(u=>!u.ally),foeB=front14.units.find(u=>!u.ally)
 const allyA=back14.units.find(u=>u.hero===153),allyB=front14.units.find(u=>u.hero===153)
 back14.impact(foeA,allyA,1,false,false)
 front14.impact(foeB,allyB,1,false,false)
 assert.equal(allyB.taken,allyA.taken,'Stage 14 must not apply exposed or level pressure')
}
// City saves omit the two archers from the permanent roster, but retain all
// five road slots. The profile opened there must show the same deployed stats.
for(const [id,hp,atk,power] of reference){
 const card=roadLabels(roadSave(r),o,id)
 assert.deepEqual([card.hp,card.atk,card.power],[hp,atk,power])
}
const nodes=new Map()
const ui={node(id){
 if(!nodes.has(id))nodes.set(id,{id,on(){},set(attrs){Object.assign(this,attrs)}})
 return nodes.get(id)
}}
const editor=bindRoad(ui,()=>{})
const field=key=>ui.node('road_profile_'+key)
const text=key=>field(key).vars.value
function open(r,id,tab,house=true){
 showRoad({page:'profile',r,o,id,tab,team:[3,4,153,170],filter:0,turned:0,house:house?{books:r.books}:undefined})
 editor.open()
}
function checkClock(r,id){
 const unit=units(r,o).find(u=>u.hero===id)
 const format=n=>Math.round(n*100)/100+'秒'
 open(r,id,2,false)
 assert(text('bonus').includes('就绪'+format(unit.skill)))
 assert(text('bonus').includes('冷却'+format(unit.cooldown)))
 open(r,id,2)
 assert(text('bonus').includes('常规就绪'+format(skillClock(unit.slot,false,unit.front).skill)))
}
const swapped=structuredClone(r)
swapped.slots=swapped.road.slots=[153,4,3,-1,170]
for(const [id] of reference){
 checkClock(r,id)
 checkClock(swapped,id)
}
sheet(swapped,o)

// Confirm roles against a real city snapshot. The sword user's permanent
// class is ranged and neither additional archer has a city progression row.
const city=start(),academy=buildings.findIndex(b=>b.style==='institute')
city.step=story.length
city.campaign.opened=city.campaign.cleared=buildings[academy].area
city.campaign.levels[academy]=8
for(const front of [true,false]){
 city.research={levels:front?{3002:2,3004:1}:{3006:2,3007:1}}
 const withStudy={...o,study:battleResearch(city)}
 const before=units(swapped,o),after=units(swapped,withStudy)
 sheet(swapped,withStudy)
 for(const [i,u] of after.entries()){
  assert.equal(u.attack>before[i].attack,u.front===front)
  assert.equal(u.incoming<before[i].incoming,u.front===front)
  assert.equal(u.max,before[i].max)
 }
}
for(let i=0;i<6;i++){
 open(r,4,1)
 const next=['after0','after1','after2'].map(text)
 assert(promote(r,4))
 open(r,4,0)
 assert.deepEqual(['stat0','stat1','stat2'].map(text),next)
 sheet(r,o)
}

// A locked skill must neither show the red dot nor debit a book.
const locked=structuredClone(r)
locked.levels[4]=9
const unchanged=structuredClone(locked)
open(locked,4,2)
assert.equal(field('tabdot2').visible,false)
assert(field('go').disabled)
assert.equal(text('bonus'),'十级解锁')
assert(!learnRoad(locked,4))
assert.deepEqual(locked,unchanged)
locked.levels[4]=10
locked.road.marks[4]=5
assert(!learnRoad(locked,4))
locked.road.marks[4]=6
locked.books=100
assert(!canLearnRoad(locked,4,99))
assert(canLearnRoad(locked,4,100))
assert(learnRoad(locked,4))
assert.equal(locked.books,0)
assert(!learnRoad(locked,4))

// The same composite multiplier drives a hit, profile bonus and rating.
// Place a single hit directly through the engine so cast timing is independent
// of siege balance and guard windows.
r.skills[4][0]=2
r.books=900
let previous=0
for(let step=0;step<=9;step++){
 const sim=new Skirmish(o,r),a=sim.units.find(u=>u.hero===4),b=sim.units.find(u=>!u.ally&&u.slot===3)
 b.guard=0
 const card=roadLabels(r,o,4)
 assert.equal(card.power,roadRating(a))
 assert(card.power>previous)
 previous=card.power
 open(r,4,2)
 const multiplier=1.03*(1.4+.04*step)
 assert(text('bonus').includes('+'+Math.round((multiplier-1)*10000)/100+'%'))
 sim.impact(a,b,1,false,true)
 assert.equal(b.taken,Math.round(a.attack*multiplier))
 assert.equal(learnRoad(r,4),step<9)
}
assert.equal(r.books,0)
// Even a fully awakened five-star card has to fit the existing 12px row.
const peak=structuredClone(r)
peak.skills[4][0]=40
peak.stars[4]=10
peak.awake[4]=10
peak.road.marks[4]=30
open(peak,4,2)
const advances=new Map([...font.chars].map((c,i)=>[c,parseInt(font.adv[i],16)]))
const width=[...text('bonus')].reduce((total,c)=>total+advances.get(c),0)
const find=n=>n.id==='road_profile_bonus'?n:n.children?.map(find).find(Boolean)
assert(width<=find(screens.road_profile).w,text('bonus')+' '+width)
console.log('PASS road stats, class research, formation swaps, skill timers, promotion preview, book gates and damage')
