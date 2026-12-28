// Dedicated verification of Areas 1-2 road combat calibration (Stages 4..12)
// and Area 3 invariance (Stages 13..16) under both Vite growth transforms and raw combat.ts.
import assert from 'node:assert/strict'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {combat} from '../art/edo-ui/runtime/growth-plugin.mjs'
import {init,roadRating,roadScale} from '../art/edo-ui/runtime/progression.mjs'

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
const {Skirmish,createRoster}=await import(sourceUrl)
const rawCombat=await import(rawUrl)
const {roadLabels}=await import('../src/battle/road.ts')
const {arakiId,challengeAt,rideIn,takeWolf}=await import('../src/battle/wolf-relief.ts')
hook.deregister()

function makeRoster(levels,slots,marks={},withGrowth=true){
 const r=withGrowth?init(createRoster()):createRoster()
 if(levels[3]!=null)r.levels[3]=levels[3]
 if(levels[4]!=null)r.levels[4]=levels[4]
 r.road={slots:slots.slice(),aya:levels[170]??1,hunter:levels[153]??1,marks:{...marks},technique:{}}
 r.slots=slots.slice()
 return r
}

function runFight(o,r,Sim=Skirmish){
 const sim=new Sim(o,r)
 const a0=sim.units.filter(u=>u.ally),f0=sim.units.filter(u=>!u.ally)
 const allyPower=a0.reduce((n,u)=>n+roadRating(u),0)
 const foePower=f0.reduce((n,u)=>n+roadRating(u),0)
 const foePowerPlain=f0.reduce((n,u)=>n+Math.round((u.max*.15+u.attack*1.45)*roadScale),0)
 assert.equal(foePower,foePowerPlain,`${o.title}: enemy power must match unified roadRating`)
 for(const u of a0){
  const card=roadLabels(r,o,u.hero)
  assert.deepEqual([card.hp,card.atk,card.power,card.lv],[u.max,u.attack,roadRating(u),u.level],
   `${o.title}: profile card must match combat unit for hero ${u.hero}`)
 }
 let allAliveAtChallenge=true,arakiAppearedAfterRideIn=false,allySkills=0
 while(sim.result===null){
  sim.tick()
  if(o.stage===12){
   if(sim.time<rideIn-.001)assert.ok(!sim.units.some(u=>u.hero===arakiId))
   if(sim.time>=rideIn&&sim.units.some(u=>u.hero===arakiId))arakiAppearedAfterRideIn=true
   if(Math.abs(sim.time-challengeAt)<.013){
    allAliveAtChallenge=sim.units.filter(u=>u.hero!==arakiId).every(u=>u.hp>0)
   }
  }
  for(const e of sim.events)if(e.kind==='skill'&&e.unit.ally)allySkills++
  sim.events=[]
 }
 const skip=new Sim(o,r);skip.skip()
 assert.deepEqual(skip.units,sim.units,`${o.title}: skip must match tick identically`)
 assert.equal(skip.result,sim.result)
 const allies=sim.units.filter(u=>u.ally)
 const araki=allies.find(u=>u.hero===arakiId)
 return {
  won:sim.result,time:+sim.time.toFixed(3),allyPower,foePower,allySkills,
  allAliveAtChallenge,arakiAppearedAfterRideIn,arakiDamage:araki?.damage??0,
  enemySpec:f0.map(u=>({slot:u.slot,hp:u.max,attack:u.attack,period:u.period,level:u.level})),
  byHero:Object.fromEntries(allies.map(u=>[u.hero,{name:u.name,hp:u.hp,max:u.max,atk:u.attack,dmg:u.damage,tkn:u.taken,death:u.hp?null:+u.death.toFixed(2)}]))
 }
}

const summary={monotonic:true,area1:{},area2:{},wolfVariants:{},area3Invariance:{}}

// 1. Strict monotonicity of HP, ATK, and roadRating across Lv.1..25 for all road heroes & forces
for(const force of [70,205,240,288,304,550]){
 const o={stage:12,road:true,guided:true,boss:false,force,title:'mono'}
 for(const id of [3,4,170,153]){
  let prev=null
  for(let lv=1;lv<=25;lv++){
   const r=makeRoster({3:lv,4:lv,170:lv,153:lv},[3,4,153,170,-1])
   const c=roadLabels(r,o,id)
   if(prev){
    assert(c.hp>prev.hp,`HP must strictly increase: id=${id} force=${force} lv=${lv}`)
    assert(c.atk>prev.atk,`ATK must strictly increase: id=${id} force=${force} lv=${lv}`)
    assert(c.power>prev.power,`Power must strictly increase: id=${id} force=${force} lv=${lv}`)
   }
   prev=c
  }
 }
}

// 2. Area 1 (Stages 4..7): opening ~1.7K duo, enemies ~1672/1922/2212/2513, front falls in 1-2
{
 const o11={stage:4,road:true,guided:true,boss:false,force:240,title:'1-1'}
 const pre=runFight(o11,makeRoster({3:1,170:1},[3,-1,170,-1,-1]))
 assert(pre.allyPower>=1600&&pre.allyPower<=1760,`Opening Lv.1+1 ally power should be ~1.7K, got ${pre.allyPower}`)
 assert(pre.foePower>=1600&&pre.foePower<=1750,`1-1 foe power should be ~1672, got ${pre.foePower}`)

 const f11=runFight(o11,makeRoster({3:5,170:1},[3,-1,170,-1,-1]))
 assert.equal(f11.won,true,'1-1 Lv.5+1 must win')
 assert(f11.time>=16&&f11.time<=21.5,`1-1 duration ${f11.time}s out of ~19.2s window`)
 assert(f11.byHero[3].hp>0&&f11.byHero[170].tkn===0,'1-1 Shigenobu holds front while Aya stays untouched')

 const o12={stage:5,road:true,guided:true,boss:false,force:240,title:'1-2'}
 const f12Mid=runFight(o12,makeRoster({3:5,170:6},[3,-1,-1,170,-1]))
 const f12Left=runFight(o12,makeRoster({3:5,170:6},[3,-1,170,-1,-1]))
 assert(f12Mid.foePower>=1850&&f12Mid.foePower<=2000,`1-2 foe power should be ~1922, got ${f12Mid.foePower}`)
 for(const [tag,res] of [['mid',f12Mid],['left',f12Left]]){
  assert.equal(res.won,true,`1-2 (${tag}) Lv.5+6 must win`)
  assert(res.time>=20&&res.time<=26,`1-2 (${tag}) duration ${res.time}s out of ~23.8s window`)
  assert.equal(res.byHero[3].hp,0,`1-2 (${tag}) frontliner Shigenobu should genuinely fall before Aya cleans up`)
  assert(res.byHero[170].hp>0,`1-2 (${tag}) Aya should finish cleanly`)
 }

 const o13={stage:6,road:true,guided:true,boss:false,force:240,title:'1-3'}
 const f13Mid=runFight(o13,makeRoster({3:8,170:6},[3,-1,-1,170,-1]))
 const f13Left=runFight(o13,makeRoster({3:8,170:6},[3,-1,170,-1,-1]))
 assert(f13Mid.foePower>=2120&&f13Mid.foePower<=2300,`1-3 foe power should be ~2212, got ${f13Mid.foePower}`)
 for(const [tag,res] of [['mid',f13Mid],['left',f13Left]]){
  assert.equal(res.won,true,`1-3 (${tag}) Lv.8+6 must win`)
  assert(res.time>=17&&res.time<=22.5,`1-3 (${tag}) duration ${res.time}s out of ~19.0s window`)
  assert(res.byHero[3].hp>0,`1-3 (${tag}) Lv.8 Shigenobu should now survive on the front line`)
 }

 const o14={stage:7,road:true,guided:true,boss:true,force:240,title:'1-4'}
 const f14Mid=runFight(o14,makeRoster({3:8,170:10},[3,-1,-1,170,-1]))
 const f14Left=runFight(o14,makeRoster({3:8,170:10},[3,-1,170,-1,-1]))
 assert(f14Mid.foePower>=2420&&f14Mid.foePower<=2620,`1-4 foe power should be ~2513, got ${f14Mid.foePower}`)
 assert.equal(f14Mid.won,true,'1-4 (mid) Lv.8+10 must win')
 assert.equal(f14Left.won,true,'1-4 (left) Lv.8+10 must win')
 assert(f14Mid.allySkills>=1,'1-4 Aya Lv.10 must cast her newly unlocked skill')
 assert(f14Mid.byHero[3].hp>0&&f14Mid.byHero[170].hp>0)

 summary.area1={
  pre:{allyPower:pre.allyPower,foePower:pre.foePower},
  '1-1':{allyPower:f11.allyPower,foePower:f11.foePower,won:f11.won,time:f11.time,frontHp:f11.byHero[3].hp},
  '1-2_mid':{allyPower:f12Mid.allyPower,foePower:f12Mid.foePower,won:f12Mid.won,time:f12Mid.time,frontDeath:f12Mid.byHero[3].death,ayaHp:f12Mid.byHero[170].hp},
  '1-2_left':{won:f12Left.won,time:f12Left.time,frontDeath:f12Left.byHero[3].death,ayaHp:f12Left.byHero[170].hp},
  '1-3_mid':{allyPower:f13Mid.allyPower,foePower:f13Mid.foePower,won:f13Mid.won,time:f13Mid.time,frontHp:f13Mid.byHero[3].hp},
  '1-4_mid':{allyPower:f14Mid.allyPower,foePower:f14Mid.foePower,won:f14Mid.won,time:f14Mid.time,skills:f14Mid.allySkills},
 }
}

// 3. Area 2 (Stages 8..11): Lv.10x3 ~9K vs 7K+, 2-4 Lv.10x3 loss -> Lv.13/15x3 win
{
 for(const [label,stage] of [['2-1',8],['2-2',9],['2-3',10]]){
  const o={stage,road:true,guided:true,boss:false,force:288,title:label}
  const std=runFight(o,makeRoster({3:10,4:10,170:10},[3,4,-1,170,-1]))
  const alt=runFight(o,makeRoster({3:10,4:10,170:10},[3,4,170,-1,-1]))
  assert(std.allyPower>=8700&&std.allyPower<=9300,`${label} Lv.10x3 ally power should be ~9K, got ${std.allyPower}`)
  assert(std.foePower>=7200&&std.foePower<=8100,`${label} foe power should be 7K+, got ${std.foePower}`)
  assert.equal(std.won,true,`${label} standard Lv.10x3 must win`)
  assert.equal(alt.won,true,`${label} alternate Lv.10x3 must win`)
  assert(std.byHero[3].hp>0&&std.byHero[4].hp>0&&std.byHero[170].hp>0,`${label} all 3 survive`)
  summary.area2[label]={allyPower:std.allyPower,foePower:std.foePower,won:std.won,time:std.time}
 }

 const o24={stage:11,road:true,guided:true,boss:true,force:288,title:'2-4'}
 const l10a=runFight(o24,makeRoster({3:10,4:10,170:10},[3,4,-1,170,-1]))
 const l10b=runFight(o24,makeRoster({3:10,4:10,170:10},[4,3,-1,170,-1]))
 const l10c=runFight(o24,makeRoster({3:10,4:10,170:10},[3,4,170,-1,-1]))
 const l13=runFight(o24,makeRoster({3:13,4:13,170:13},[3,4,-1,170,-1]))
 const l15=runFight(o24,makeRoster({3:15,4:15,170:15},[3,4,-1,170,-1]))
 const l15Alt=runFight(o24,makeRoster({3:15,4:15,170:15},[4,3,170,-1,-1]))
 assert(l10a.foePower>=9900&&l10a.foePower<=10400,`2-4 foe power should be ~10150, got ${l10a.foePower}`)
 assert.equal(l10a.won,false,'2-4 Lv.10x3 [3,4,-1,170,-1] must genuinely lose')
 assert.equal(l10b.won,false,'2-4 Lv.10x3 [4,3,-1,170,-1] must genuinely lose')
 assert.equal(l10c.won,false,'2-4 Lv.10x3 [3,4,170,-1,-1] must genuinely lose')
 assert.equal(l13.won,true,'2-4 Lv.13x3 must win')
 assert.equal(l15.won,true,'2-4 Lv.15x3 must win')
 assert.equal(l15Alt.won,true,'2-4 Lv.15x3 alt must win')
 assert.deepEqual(l10a.enemySpec,l15.enemySpec,'2-4 enemy stats must remain static')
 summary.area2['2-4_Lv10']={allyPower:l10a.allyPower,foePower:l10a.foePower,won:l10a.won,time:l10a.time}
 summary.area2['2-4_Lv13']={allyPower:l13.allyPower,foePower:l13.foePower,won:l13.won,time:l13.time}
 summary.area2['2-4_Lv15']={allyPower:l15.allyPower,foePower:l15.foePower,won:l15.won,time:l15.time}
}

// 4. Area 2 Wolf Boss (Stage 12 / 2-5): ~14,597 enemy power, real pressure, Araki 9.0s/10.1s & 8.9K damage
{
 const cases=[
  ['std_growth',Skirmish,288,{3:15,4:15,170:15,153:13},[3,4,153,170,-1],true],
  ['swapped_front',Skirmish,288,{3:15,4:15,170:15,153:13},[4,3,153,170,-1],true],
  ['legacy_slots',Skirmish,288,{3:15,4:15,170:15,153:13},[3,4,-1,170,153],true],
  ['hunter_lv10',Skirmish,288,{3:15,4:15,170:15,153:10},[3,4,153,170,-1],true],
  ['raw_guided',rawCombat.Skirmish,205,{3:15,4:15,170:15,153:13},[3,4,153,170,-1],false],
 ]
 for(const [tag,Sim,force,lv,slots,withGrowth] of cases){
  const o={stage:12,road:true,guided:true,boss:true,force,title:'2-5-'+tag}
  const res=runFight(o,makeRoster(lv,slots,{},withGrowth),Sim)
  assert(res.foePower>=14300&&res.foePower<=14900,`2-5 (${tag}) foe power should be ~14597, got ${res.foePower}`)
  assert.equal(res.won,true,`2-5 (${tag}) must win`)
  assert(Math.abs(res.time-takeWolf)<.001,`2-5 (${tag}) finish time must stay 10.1s, got ${res.time}`)
  assert.equal(res.allAliveAtChallenge,true,`2-5 (${tag}) all 4 allies & 5 foes must survive to 9.0s`)
  assert.equal(res.arakiAppearedAfterRideIn,true)
  assert.equal((res.arakiDamage/1000).toFixed(1),'8.9',`2-5 (${tag}) Araki damage should be 8.9K, got ${res.arakiDamage}`)
  assert(res.byHero[3].tkn>1500&&res.byHero[4].tkn>1000,`2-5 (${tag}) frontliners must take real pressure`)
  summary.wolfVariants[tag]={allyPower:res.allyPower,foePower:res.foePower,time:res.time,arakiDamage:res.arakiDamage,shigenobuHp:res.byHero[3].hp,genjiHp:res.byHero[4].hp}
 }
}

// 5. Area 3 Strict Invariance (Stages 13..16): zero numerical drift
{
 const o13={stage:13,road:true,guided:true,boss:false,force:304,title:'3-0'}
 const open=runFight(o13,makeRoster({3:15,4:15,170:15,153:17},[3,4,153,170,-1]))
 const rematch=runFight(o13,makeRoster({3:16,4:15,170:15,153:17},[3,4,153,170,-1],{3:6}))
 assert.equal(open.allyPower,13877)
 assert.equal(open.foePower,15050)
 assert.equal(open.won,false)
 assert.equal(rematch.allyPower,16193)
 assert.equal(rematch.foePower,15050)
 assert.equal(rematch.won,false)
 summary.area3Invariance['3-0_open']={allyPower:open.allyPower,foePower:open.foePower,won:open.won,time:open.time}
 summary.area3Invariance['3-0_rematch']={allyPower:rematch.allyPower,foePower:rematch.foePower,won:rematch.won,time:rematch.time}
 for(const [label,stage,boss,expectedFoe] of [['3-1',14,false,14599],['3-2',15,false,15366],['3-3',16,true,18371]]){
  const o={stage,road:true,guided:true,boss,force:304,title:label}
  const sim=new Skirmish(o,makeRoster({3:25,4:25,170:25,153:25},[3,4,153,170,-1]))
  const foePower=sim.units.filter(u=>!u.ally).reduce((n,u)=>n+roadRating(u),0)
  assert.equal(foePower,expectedFoe,`${label} enemy power must stay untouched`)
  summary.area3Invariance[label]={foePower}
 }
}

if(process.env.EARLY_ROAD_REPORT){
 writeFileSync(process.env.EARLY_ROAD_REPORT,JSON.stringify(summary,null,2)+'\n')
}
console.log('PASS early-road-balance: Lv.1~1.7K, Area 1 (1673/1933/2206/2539 & 1-2 front fall), Area 2 (9K vs 7K+, 2-4 stat-check, 2-5 14600 & Araki 8.9K/10.1s), Area 3 invariant.')
