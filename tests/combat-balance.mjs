// Independent, reproducible verification of battle balance, power formulas,
// positioning effects, Areas 1-2 progression, Stage 13 (3-0) blockade wall,
// reasonable-growth breakthrough, and legacy save compatibility.
// Runs directly with Node (no dist/ package needed) under both Vite growth
// transforms and raw combat.ts.
import assert from 'node:assert/strict'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {combat} from '../art/edo-ui/runtime/growth-plugin.mjs'
import {init,roadRating as rating,roadScale} from '../art/edo-ui/runtime/progression.mjs'

const sourceUrl=pathToFileURL('src/battle/combat.ts').href
const rawUrl=sourceUrl+'?raw=1'
const hook=registerHooks({
 resolve(spec,ctx,next){
  if(/^\.{1,2}\//.test(spec)&&!spec.split('/').at(-1).includes('.'))spec+='.ts'
  return next(spec,ctx)
 },
 load(url,ctx,next){
  if(url===sourceUrl){
   const code=combat(readFileSync('src/battle/combat.ts','utf8'),(s,a,b)=>{
    assert.ok(s.includes(a),'Missing growth hook: '+a)
    return s.replace(a,b)
   }).replace("'/art","'../../art")
   return {format:'module',source:stripTypeScriptTypes(code),shortCircuit:true}
  }
  if(url===rawUrl){
   return {format:'module',source:stripTypeScriptTypes(readFileSync('src/battle/combat.ts','utf8')),shortCircuit:true}
  }
  return next(url,ctx)
 }
})
const {Skirmish,createRoster,cost,wolfShards}=await import(sourceUrl)
const rawCombat=await import(rawUrl)
const {prepareRoad,roadParty,roadLevel,roadTrain,roadLabels,roadSave,roadCap}=await import('../src/battle/road.ts')
const {points,zones,battleStage,newCampaign,reveal,mayMarch,resolvePoint}=await import('../src/campaign.ts')
const {beats,openStory}=await import('../src/land.ts')
const {demonstration,forces,start}=await import('../src/game.ts')
const {battleResearch}=await import('../src/research.ts')
const {arakiId,challengeAt,takeWolf}=await import('../src/battle/wolf-relief.ts')
hook.deregister()

function buildStateAt(beatId){
 const s=demonstration()
 openStory(s)
 const l=s.land,c=s.campaign
 s.trial={phase:'settled',done:true,evidence:3,ruling:'escort',lost:false,wrong:false}
 l.cursor=beats.findIndex(b=>b.id===beatId)
 assert(l.cursor>=0,'Unknown beat '+beatId)
 const past=beats.slice(0,l.cursor)
 l.done=past.filter(b=>b.id&&!b.part).map(b=>b.id)
 l.members=[170]
 s.levels.castle=3;s.levels.mill=s.levels.farm=2
 s.assigned.mill=s.assigned.farm=true
 s.guards=8;s.cells=9;s.artisans=5
 for(const b of past){
  if(b.id)l.counts[b.id]=(l.counts[b.id]??0)+1
  if(b.kind==='battle'){c.won.push(b.index);c.party=points[b.index].at}
  if(b.kind==='explore')c.opened=b.index
  if(b.kind==='flag')l.seals.push(b.index)
  if(b.kind==='upgrade'&&b.lot)s.levels[b.lot]=b.level
  if(b.kind==='build')c.levels[b.index]=b.level
  if(b.kind==='assign')c.workers.push(b.index)
  if(b.kind==='summon'||b.id===356)l.members.push(b.actor)
 }
 s.step=38+l.done.length
 c.cleared=l.done.includes(106)?2:l.done.includes(83)?1:0
 if(l.done.includes(94))s.cells=12
 if(l.done.includes(97))s.guards=10
 c.levels[0]=1;c.fixed=Object.keys(c.levels).map(Number)
 if(l.done.includes(111)){l.camp=[13,14];for(const n of l.camp){c.workers.push(n);c.levels[n]=1}}
 return s
}

function makeRoster(levels,slots,marks={},technique={},withGrowth=true){
 const r=withGrowth?init(createRoster()):createRoster()
 if(levels[3]!=null)r.levels[3]=levels[3]
 if(levels[4]!=null)r.levels[4]=levels[4]
 r.road={slots:slots.slice(),aya:levels[170]??1,hunter:levels[153]??1,marks:{...marks},technique:{...technique}}
 r.slots=slots.slice()
 return r
}

function runFight(o,r,Sim=Skirmish){
 const sim=new Sim(o,r)
 const a0=sim.units.filter(u=>u.ally),f0=sim.units.filter(u=>!u.ally)
 const allyPower=a0.reduce((n,u)=>n+rating(u),0)
 const foePower=f0.reduce((n,u)=>n+rating(u),0)
 const foePowerPlain=f0.reduce((n,u)=>n+Math.round((u.max*.15+u.attack*1.45)*roadScale),0)
 const enemySpec=f0.map(u=>({slot:u.slot,hp:u.max,attack:u.attack,level:u.level,guard:u.guard,period:u.period}))
 const wagon=f0.find(u=>u.slot===3)
 let allySkills=0,cartVolleys=0,frontDiedWhileBackAlive=false,oneAlive=false,maxPostGuardEnemyHit=0
 while(sim.result===null){
  sim.tick()
  if(wagon?.strike?.at===sim.time&&wagon.strike.volley)cartVolleys++
  for(const e of sim.events){
   if(e.kind==='skill'&&e.unit.ally)allySkills++
   if(o.stage===13&&sim.time>5.3&&e.unit.ally&&e.impact){
    const hit=Number(e.text.replace(/[^\d]/g,''))
    if(hit>maxPostGuardEnemyHit)maxPostGuardEnemyHit=hit
   }
  }
  const curA=sim.units.filter(u=>u.ally)
  if(curA.length===4){
   if(curA.slice(0,2).every(u=>!u.hp)&&curA.slice(2).every(u=>u.hp>0))frontDiedWhileBackAlive=true
   if(curA.filter(u=>u.hp>0).length===1)oneAlive=true
  }
  sim.events=[]
 }
 const skip=new Sim(o,r);skip.skip()
 assert.deepEqual(skip.units,sim.units,'skip and tick must match identically')
 assert.equal(skip.result,sim.result)
 const allies=sim.units.filter(u=>u.ally),foes=sim.units.filter(u=>!u.ally)
 return {
  won:sim.result,time:+sim.time.toFixed(3),allyPower,foePower,foePowerPlain,
  ratio:+(allyPower/foePower).toFixed(3),
  damage:allies.reduce((n,u)=>n+u.damage,0),
  taken:allies.reduce((n,u)=>n+u.taken,0),
  allyAlive:allies.filter(u=>u.hp>0).length,
  foeAlive:foes.filter(u=>u.hp>0).length,
  foeHpLeftPct:Math.round(100*foes.reduce((n,u)=>n+u.hp,0)/foes.reduce((n,u)=>n+u.max,0)),
  allySkills,cartVolleys,frontDiedWhileBackAlive,oneAlive,maxPostGuardEnemyHit,enemySpec,
  byHero:Object.fromEntries(allies.map(u=>[u.hero,{name:u.name,slot:u.slot,hp:u.max,atk:u.attack,dmg:u.damage,tkn:u.taken,death:u.hp?null:+u.death.toFixed(3)}]))
 }
}

const report={areas12:{},stage13Snapshots:[],breakthrough:{},formations:{},area3Post:{},oldSaves:{}}

// =========================================================================
// 1. Area 1 & Area 2 Progression, Promotion Prerequisites & Out-of-Order Posts
// =========================================================================
{
 assert.deepEqual(zones.slice(0,3).map(z=>z.gate),[3,4,5])
 // Castle gate blocks early reveal
 const g=start();g.step=38;g.levels.castle=2
 assert.equal(reveal(g),'')
 g.levels.castle=3
 assert.ok(reveal(g).includes('宿场街'))
 assert.equal(g.campaign.opened,1)
 // Area 1 out-of-order posts still advance stage 4->5->6->7
 const c1=newCampaign();c1.opened=1
 assert.equal(battleStage(c1,3),4)
 c1.won.push(3)
 assert.equal(battleStage(c1,0),5)
 c1.won.push(0)
 assert.equal(battleStage(c1,1),6)
 c1.won.push(1)
 assert.equal(battleStage(c1,4),7)
 // Area 2 out-of-order posts advance stage 8->9->10->11->12
 const c2=newCampaign();c2.opened=2;c2.cleared=1;c2.won=[0,1,3,4]
 assert.equal(battleStage(c2,7),8)
 c2.won.push(7)
 assert.equal(battleStage(c2,5),9)
 c2.won.push(5)
 assert.equal(battleStage(c2,6),10)
 c2.won.push(6)
 assert.equal(battleStage(c2,9),11)
 assert.equal(battleStage(c2,10),12)
 assert.equal(battleStage(c2,11),13)

 // Area 1 (Stages 4..7): normal guided leveling clears all 4 smoothly
 const area1Cases=[
  ['1-1',80,4,false,{3:5,170:1},[3,-1,170,-1,-1]],
  ['1-2',81,5,false,{3:5,170:6},[3,-1,-1,170,-1]],
  ['1-3',82,6,false,{3:8,170:6},[3,-1,-1,170,-1]],
  ['1-4',83,7,true,{3:8,170:10},[3,-1,-1,170,-1]],
 ]
 for(const [label,beat,stage,boss,lv,slots] of area1Cases){
  const s=buildStateAt(beat)
  const o={stage,road:true,guided:true,boss,force:forces(s),study:battleResearch(s),title:label}
  const res=runFight(o,makeRoster(lv,slots))
  assert.equal(res.foePower,res.foePowerPlain,label+' enemy power display mismatch')
  assert.equal(res.won,true,label+' should clear smoothly under normal guided growth')
  report.areas12[label]={stage,won:res.won,time:res.time,allyPower:res.allyPower,foePower:res.foePower,alive:res.allyAlive}
 }

 // Area 2 (Stages 8..10): Lv.10x3 clears smoothly
 for(const [label,beat,stage] of [['2-1',100,8],['2-2',101,9],['2-3',104,10]]){
  const s=buildStateAt(beat)
  const o={stage,road:true,guided:true,boss:false,force:forces(s),study:battleResearch(s),title:label}
  const res=runFight(o,makeRoster({3:10,4:10,170:10},[3,4,-1,170,-1]))
  assert.equal(res.foePower,res.foePowerPlain,label+' enemy power display mismatch')
  assert.equal(res.won,true,label+' should clear smoothly at Lv.10x3')
  report.areas12[label]={stage,won:res.won,time:res.time,allyPower:res.allyPower,foePower:res.foePower,alive:res.allyAlive}
 }

 // Area 2 (Stage 11 / 2-4 Rescue Hunter): Lv.10x3 loses (stat check), Lv.13-15x3 wins cleanly
 {
  const s=buildStateAt(105)
  const o={stage:11,road:true,guided:true,boss:true,force:forces(s),study:battleResearch(s),title:'2-4'}
  const lose10=runFight(o,makeRoster({3:10,4:10,170:10},[3,4,-1,170,-1]))
  const win13=runFight(o,makeRoster({3:13,4:13,170:13},[3,4,-1,170,-1]))
  const win15=runFight(o,makeRoster({3:15,4:15,170:15},[3,4,-1,170,-1]))
  assert.equal(lose10.foePower,lose10.foePowerPlain)
  assert.equal(lose10.won,false,'2-4 at Lv.10x3 should be a genuine stat-check loss (matching notes #821-825)')
  assert.equal(win13.won,true,'2-4 at Lv.13x3 should win cleanly')
  assert.equal(win15.won,true,'2-4 at Lv.15x3 should win cleanly (matching notes #830-843)')
  assert.deepEqual(lose10.enemySpec,win15.enemySpec,'2-4 enemy stats must not scale dynamically')
  report.areas12['2-4_Lv10']={stage:11,won:lose10.won,time:lose10.time,allyPower:lose10.allyPower,foePower:lose10.foePower,foeHpLeftPct:lose10.foeHpLeftPct}
  report.areas12['2-4_Lv13']={stage:11,won:win13.won,time:win13.time,allyPower:win13.allyPower,foePower:win13.foePower,alive:win13.allyAlive}
  report.areas12['2-4_Lv15']={stage:11,won:win15.won,time:win15.time,allyPower:win15.allyPower,foePower:win15.foePower,alive:win15.allyAlive}
 }

 // Area 2 (Stage 12 / 2-5 Wolf Boss): survives to Araki relief at 9.0s, wins at 10.1s, Araki 8.9K
 {
  const s=buildStateAt(106)
  const o={stage:12,road:true,guided:true,boss:true,force:forces(s),study:battleResearch(s),title:'2-5'}
  const r=makeRoster({3:15,4:15,170:15,153:13},[3,4,153,170,-1])
  const sim=new Skirmish(o,r)
  while(sim.time<challengeAt)sim.tick()
  assert(sim.units.filter(u=>u.ally&&u.hero!==arakiId).every(u=>u.hp>0),'All 4 allies survive until Araki arrives')
  while(sim.result===null)sim.tick()
  const rider=sim.units.find(u=>u.hero===arakiId)
  assert.equal(sim.result,true)
  assert(Math.abs(sim.time-takeWolf)<.001)
  assert.equal((rider.damage/1000).toFixed(1),'8.9')
  report.areas12['2-5']={stage:12,won:true,time:+sim.time.toFixed(3),arakiDmg:rider.damage}
 }
}

// =========================================================================
// 2. Stage 13 (3-0 Ironclad War Cart) Empirical Snapshots #1103..#1356
// =========================================================================
const s118=buildStateAt(118)
const o13={stage:13,road:true,guided:true,boss:false,force:forces(s118),study:battleResearch(s118),title:'铁甲弓车'}
let baselineEnemySpec=null

const snapshotDefs=[
 {step:1103,refTime:4.4,label:'初上阵 Hunter Lv17 (14K vs 15K)',lv:{3:15,4:15,170:15,153:17},slots:[3,4,153,170,-1],marks:{},tech:{}},
 {step:1142,refTime:5.1,label:'重信一星+Lv16 (16K vs 15K)',lv:{3:16,4:15,170:15,153:17},slots:[3,4,153,170,-1],marks:{3:6},tech:{}},
 {step:1148,refTime:4.9,label:'重信单前排',lv:{3:16,4:15,170:15,153:17},slots:[3,-1,153,170,4],marks:{3:6},tech:{}},
 {step:1348,refTime:5.1,label:'玄次5段+重信技能+双前排换位',lv:{3:16,4:15,170:15,153:17},slots:[4,3,153,170,-1],marks:{3:6,4:5},tech:{3:1}},
 {step:1356,refTime:4.9,label:'两名远程调至前排',lv:{3:16,4:15,170:15,153:17},slots:[153,170,4,3,-1],marks:{3:6,4:5},tech:{3:1}},
]
const byStep={}
for(const d of snapshotDefs){
 const res=runFight(o13,makeRoster(d.lv,d.slots,d.marks,d.tech))
 if(!baselineEnemySpec)baselineEnemySpec=res.enemySpec
 else assert.deepEqual(res.enemySpec,baselineEnemySpec,'Stage 13 enemy must stay strictly static across tries')
 assert.equal(res.foePower,res.foePowerPlain,'Map enemy card and deploy screen enemy power must match')
 assert.equal(res.won,false,`#${d.step} must genuinely wipe`)
 assert.equal(res.allyAlive,0,`#${d.step} all 4 allies must fall`)
 assert.equal(res.foeAlive,5,`#${d.step} all 5 enemies remain standing`)
 assert.equal(res.allySkills,0,`#${d.step} wipe happens before first skill`)
 assert(Math.abs(res.time-d.refTime)<0.55,`#${d.step} time drift ${res.time} vs ${d.refTime}`)
 byStep[d.step]=res
 report.stage13Snapshots.push({
  step:d.step,label:d.label,refTime:d.refTime,time:res.time,delta:+(res.time-d.refTime).toFixed(3),
  allyPower:res.allyPower,foePower:res.foePower,ratio:res.ratio,
  damage:res.damage,taken:res.taken,foeHpLeftPct:res.foeHpLeftPct,
  byHero:res.byHero
 })
}

// Verify power comparison mirrors empirical 14K < 15K -> 16K > 15K
assert(byStep[1103].allyPower<byStep[1103].foePower,'#1103 must show allyPower < foePower (14K vs 15K)')
assert(byStep[1103].ratio>=0.88&&byStep[1103].ratio<=0.96,'#1103 power ratio should mirror ~14K/15K (0.93)')
assert(byStep[1142].allyPower>byStep[1142].foePower,'#1142 must show allyPower > foePower (16K vs 15K) while still wiping')
assert(byStep[1142].ratio>=1.03&&byStep[1142].ratio<=1.14,'#1142 power ratio should mirror ~16K/15K (1.07)')
assert(byStep[1348].allyPower>byStep[1348].foePower)
assert(byStep[1103].cartVolleys===3&&byStep[1103].frontDiedWhileBackAlive&&byStep[1103].oneAlive)

// Verify real damage & positioning differences across the 5 tries
assert(byStep[1142].damage>byStep[1103].damage,'Promotion at #1142 must raise real damage over #1103')
assert(byStep[1348].damage>byStep[1142].damage,'#1348 (promoted dual-front + skill) must deal more damage than #1142')
assert(byStep[1348].damage>byStep[1148].damage,'#1348 dual-front must deal more damage than #1148 solo-front')
assert(byStep[1348].damage>byStep[1356].damage,'#1348 proper dual-front must deal more damage than #1356 ranged-front')
assert(byStep[1356].byHero[153].dmg<byStep[1348].byHero[153].dmg/2,'Hunter in front (#1356) must lose over half his damage vs backline (#1348)')
assert(byStep[1356].byHero[170].dmg<byStep[1348].byHero[170].dmg/2,'Aya in front (#1356) must lose over half her damage vs backline (#1348)')
assert(byStep[1356].byHero[153].death<1.5&&byStep[1356].byHero[170].death<1.5,'Ranged in front (#1356) must be shredded early')

// =========================================================================
// 3. Honest Breakthrough Curve, Post-Guard Combat Integrity & Formation Win Rate
// =========================================================================
{
 const plainCurve=[],marksCurve=[]
 for(const lv of [15,17,18,19,20,21,22,23,24,25]){
  const p=runFight(o13,makeRoster({3:lv,4:lv,170:lv,153:lv},[3,4,153,170,-1]))
  assert.deepEqual(p.enemySpec,baselineEnemySpec)
  plainCurve.push({lv,won:p.won,time:p.time,allyPower:p.allyPower,foeHpLeftPct:p.foeHpLeftPct,alive:p.allyAlive,maxPostGuardHit:p.maxPostGuardEnemyHit})
  const m=runFight(o13,makeRoster({3:lv,4:lv,170:lv,153:lv},[3,4,153,170,-1],{3:6,4:5},{3:1}))
  assert.deepEqual(m.enemySpec,baselineEnemySpec)
  marksCurve.push({lv,won:m.won,time:m.time,allyPower:m.allyPower,foeHpLeftPct:m.foeHpLeftPct,alive:m.allyAlive,maxPostGuardHit:m.maxPostGuardEnemyHit})
 }
 // Plain 0-star curve: loses up to Lv.20, genuinely breaks through by Lv.22-25
 assert.equal(plainCurve.find(x=>x.lv===15).won,false)
 assert.equal(plainCurve.find(x=>x.lv===20).won,false)
 assert.equal(plainCurve.find(x=>x.lv===25).won,true)
 // No 20x post-guard wet-noodle cliff: enemies still hit hard (>= 150 dmg/hit) after t=5.2s
 assert(plainCurve.find(x=>x.lv===22).maxPostGuardHit>=150,'Post-guard enemy hits must remain real combat threats, not ~60dmg wet noodles')
 // Reasonable development (+#1348 marks & skill): loses at Lv.17-19, wins cleanly at Lv.20+
 assert.equal(marksCurve.find(x=>x.lv===17).won,false)
 assert.equal(marksCurve.find(x=>x.lv===19).won,false)
 assert.equal(marksCurve.find(x=>x.lv===20).won,true)
 assert.equal(marksCurve.find(x=>x.lv===22).won,true)
 report.breakthrough={plainCurve,marksCurve}

 // Formation genuinely determines breakthrough win rate
 const formMatrix={}
 for(const [tag,lv,marks,tech] of [
  ['Lv20_marks',20,{3:6,4:5},{3:1}],
  ['Lv22_plain',22,{},{}],
  ['Lv25_plain',25,{},{}],
 ]){
  const dualA=runFight(o13,makeRoster({3:lv,4:lv,170:lv,153:lv},[3,4,153,170,-1],marks,tech))
  const dualB=runFight(o13,makeRoster({3:lv,4:lv,170:lv,153:lv},[4,3,153,170,-1],marks,tech))
  const solo=runFight(o13,makeRoster({3:lv,4:lv,170:lv,153:lv},[3,-1,153,170,4],marks,tech))
  const ranged=runFight(o13,makeRoster({3:lv,4:lv,170:lv,153:lv},[153,170,4,3,-1],marks,tech))
  formMatrix[tag]={
   dualLR:{won:dualA.won,t:dualA.time,alive:dualA.allyAlive,foeHp:dualA.foeHpLeftPct},
   dualRL:{won:dualB.won,t:dualB.time,alive:dualB.allyAlive,foeHp:dualB.foeHpLeftPct},
   soloFront:{won:solo.won,t:solo.time,alive:solo.allyAlive,foeHp:solo.foeHpLeftPct},
   rangedFront:{won:ranged.won,t:ranged.time,alive:ranged.allyAlive,foeHp:ranged.foeHpLeftPct},
  }
 }
 assert.equal(formMatrix.Lv20_marks.dualLR.won,true,'Lv20+marks dual-front must win')
 assert.equal(formMatrix.Lv20_marks.rangedFront.won,false,'Lv20+marks ranged-front must lose')
 assert.equal(formMatrix.Lv25_plain.dualLR.won,true,'Lv25 plain dual-front must win')
 assert.equal(formMatrix.Lv25_plain.rangedFront.won,false,'Lv25 plain ranged-front must lose')
 report.formations=formMatrix

 // Stage 13 campaign gate: loss blocks 3-1, victory unlocks 3-1..3-3 and clears smoothly
 const cs=buildStateAt(118)
 cs.campaign.party=[...points[11].at];cs.campaign.arrival=11
 assert.equal(resolvePoint(cs,11,false),'整备家臣后可再战')
 assert(!cs.campaign.won.includes(11))
 assert.equal(mayMarch(cs,12),false)
 cs.campaign.arrival=11
 assert(resolvePoint(cs,11,true).includes('3-0'))
 assert(cs.campaign.won.includes(11))

 // Post-blockade Area 3 (Stages 14..16) power continuity and playability
 const ordinary=[14599,15366,18371] // unchanged formations beyond the armored cart
 for(const [label,stage,boss] of [['3-1',14,false],['3-2',15,false],['3-3',16,true]]){
  const o={stage,road:true,guided:true,boss,force:forces(s118),study:battleResearch(s118),title:label}
  const win22m=runFight(o,makeRoster({3:22,4:22,170:22,153:22},[3,4,153,170,-1],{3:6,4:5},{3:1}))
  const win25p=runFight(o,makeRoster({3:25,4:25,170:25,153:25},[3,4,153,170,-1]))
  assert.equal(win22m.foePower,win22m.foePowerPlain)
  assert.equal(win22m.foePower,ordinary[stage-14],label+' baseline formation changed')
  assert.equal(win22m.won,true,`${label} should be clearable by a squad that broke through 3-0 (Lv22+marks)`)
  assert.equal(win25p.won,true,`${label} should be clearable by Lv25 plain`)
  report.area3Post[label]={stage,foePower:win22m.foePower,win22mTime:win22m.time,win25pTime:win25p.time}
 }
}

// =========================================================================
// 4. Old-Save Compatibility & Raw (Non-Growth-Plugin) Combat Engine Checks
// =========================================================================
{
 // Legacy save: no growthVersion, no marks/technique, legacy slot order [3,4,-1,170,153]
 const legacy=createRoster()
 legacy.levels[3]=15;legacy.levels[4]=15
 legacy.road={slots:[3,4,-1,170,153],aya:15,hunter:13}
 prepareRoad(legacy,13)
 assert.deepEqual(legacy.slots,[3,4,-1,170,153])
 for(const id of [3,4,170,153]){
  const card=roadLabels(legacy,o13,id)
  const simUnit=new Skirmish(o13,legacy).units.find(u=>u.hero===id)
  assert.deepEqual([card.hp,card.atk,card.power,card.lv],[simUnit.max,simUnit.attack,rating(simUnit),simUnit.level])
 }
 const legacyLoss=runFight(o13,legacy)
 assert.equal(legacyLoss.won,false)
 // Legacy save after saving/reloading and training to Lv.25
 const reloaded=JSON.parse(JSON.stringify(roadSave(legacy)))
 prepareRoad(reloaded,13)
 // Isolate the cost of exercising every upgrade on a restored roster.
 const tuition=team=>roadParty(13).reduce((total,id)=>{
  for(let n=roadLevel(team,id);n<roadCap(13);n++)total+=cost(n)
  return total
 },0)
 reloaded.experience=tuition(reloaded)
 for(const id of roadParty(13)){
  while(roadLevel(reloaded,id)<roadCap(13))assert(roadTrain(reloaded,o13,id))
 }
 assert.equal(reloaded.experience,0)
 const legacyWin=runFight(o13,reloaded)
 assert.equal(legacyWin.won,true)

 // Legacy save missing road entirely -> prepareRoad initializes safely without NaN
 const bare=createRoster()
 prepareRoad(bare,4)
 assert.deepEqual(bare.slots,[3,-1,170,-1,-1])
 const bareSim=new Skirmish({stage:4,road:true,guided:true,boss:false,force:240,title:'1-1'},bare)
 assert(bareSim.units.every(u=>Number.isFinite(u.hp)&&u.hp>0&&Number.isFinite(u.attack)&&u.attack>0))

 // Raw combat.ts (without Vite growth plugin) verifies Stage 13 loss and win
 const oRaw={stage:13,road:true,guided:true,boss:false,force:288,title:'城外'}
 const rRaw=prepareRoad(rawCombat.createRoster(),13)
 rRaw.experience=tuition(rRaw)
 for(const id of roadParty(13))while(roadLevel(rRaw,id)<(id===153?13:15))assert(roadTrain(rRaw,oRaw,id))
 const rawLoss=runFight(oRaw,rRaw,rawCombat.Skirmish)
 assert.equal(rawLoss.won,false)
 assert(rawLoss.time>3.5&&rawLoss.time<6.2)
 for(const id of roadParty(13))while(roadLevel(rRaw,id)<25)assert(roadTrain(rRaw,oRaw,id))
 assert.equal(rRaw.experience,0)
 const rawWin=runFight(oRaw,rRaw,rawCombat.Skirmish)
 assert.equal(rawWin.won,true)

 report.oldSaves={
  legacyLoss:{won:legacyLoss.won,time:legacyLoss.time,allyPower:legacyLoss.allyPower,foePower:legacyLoss.foePower},
  legacyWin:{won:legacyWin.won,time:legacyWin.time,allyPower:legacyWin.allyPower,alive:legacyWin.allyAlive},
  rawLoss:{won:rawLoss.won,time:rawLoss.time},
  rawWin:{won:rawWin.won,time:rawWin.time,alive:rawWin.allyAlive},
 }
}

if(process.env.BALANCE_REPORT){
 writeFileSync(process.env.BALANCE_REPORT,JSON.stringify(report,null,2)+'\n')
}
console.log('PASS combat-balance: Areas 1-2 smooth, Stage 11 stat-check, Stage 13 #1103..#1356 real wipes & power/damage order, honest breakthrough & formation win rates, Area 3 continuity, old saves.')
