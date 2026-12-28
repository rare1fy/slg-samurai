import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {mineLine,mineElapsed,mineBuildSeconds,resumeMine,rememberMine,savedMineStop} from '../src/mine-progress.ts'
import {Skirmish,createRoster,ironSlots} from '../src/battle/combat.ts'
import {holdIronVictory,payIronVictory,restoreIronVictory} from '../src/battle/iron-save.ts'
import {validRoster} from '../src/saves.ts'

const hooks=registerHooks({resolve(path,ctx,next){
 if(ctx.parentURL?.endsWith('/judgment.ts')){
  if(path==='./hud.js')return {url:'data:text/javascript,export const pict=()=>""',shortCircuit:true}
  if(path==='./judgment.css')return {url:'data:text/javascript,export{}',shortCircuit:true}
 }
 return next(path,ctx)
}})
const {caseAction,newCase,syncMineProgress}=await import('../src/judgment.ts')
hooks.deregister()
const reload=data=>JSON.parse(JSON.stringify(data))
let state={trial:{...newCase(),phase:'scout',mineStop:'tasks',ruling:'escort'},stock:{iron:0,jade:0,wood:0,food:0,coin:0},
 campaign:{fixed:[],levels:{},workers:[],stored:{}}}
function resume(beat){
 state=reload(state)
 syncMineProgress(state)
 assert.equal(resumeMine(state.trial),beat)
}
function reach(beat,line,age){
 assert.ok(rememberMine(state.trial,beat,line,age))
 resume(beat)
 assert.equal(rememberMine(state.trial,beat,line,age),false)
}
// No stale progress marker can claim an unpaid chapter.
for(const mineStop of ['meeting','attack','lineup','battle']){
 const unpaid={...state.trial,mineStop}
 assert.equal(savedMineStop(unpaid),undefined)
 assert.equal(resumeMine(unpaid),'return')
}
assert.ok(caseAction(state,'chapter'))
resume('gifts')
const chapter=structuredClone(state.stock)
assert.deepEqual(chapter,{iron:0,jade:50,coin:0,wood:1000,food:1000})
for(let i=0;i<4;i++){
 reach('meeting',i)
 assert.equal(mineLine(state.trial,4),i)
}
reach('attack')
assert.equal(state.trial.mineLine,undefined)
reach('lineup')
reach('battle')
assert.equal(state.trial.phase,'scout')
assert.equal(caseAction(state,'chapter'),false)
assert.deepEqual(state.stock,chapter)
assert.ok(caseAction(state,'bridge'))
resume('formation')
assert.ok(caseAction(state,'defeat'))
resume('battle')
assert.equal(caseAction(state,'repair'),false)
reach('formation')

const challenge={stage:3,guided:true,boss:true,title:'铁山',force:160}
let roster=createRoster()
roster.lessons={ironDeployed:true}
roster.slots=ironSlots(true)
const fight=new Skirmish(challenge,roster)
holdIronVictory(roster,fight)
assert.equal(roster.ironEnding,undefined)
while(fight.result===null)fight.tick()
assert.equal(fight.result,true)
holdIronVictory(roster,fight)
const threat=reload(roster)
const reset=()=>{
 roster=reload({...roster,slots:ironSlots(false)})
 assert.ok(validRoster(roster))
 return new Skirmish(challenge,roster)
}
const field=reset()
assert.equal(restoreIronVictory(roster,field),'threat')
assert.deepEqual(roster.wins,[])
assert.equal(field.time,fight.time)
assert.deepEqual(field.units,reload(fight.units))
const receipt=payIronVictory(roster,field)
const earned=[roster.experience,roster.seals]
assert.ok(receipt.first)
assert.deepEqual(earned,[threat.experience+receipt.xp,threat.seals+receipt.seals])
for(let i=0;i<3;i++){
 resume('formation')
 const report=reset()
 assert.equal(restoreIronVictory(roster,report),'report')
 assert.deepEqual(payIronVictory(roster,report),receipt)
 assert.deepEqual([roster.experience,roster.seals],earned)
 assert.deepEqual(roster.wins,[3])
 assert.equal(state.trial.phase,'fight','report is still waiting for a tap')
}
assert.equal(restoreIronVictory(roster,new Skirmish({...challenge,drill:true},roster)),undefined)
assert.equal(restoreIronVictory({...roster,ironEnding:undefined},new Skirmish(challenge,roster)),undefined,'stage 3 also exists in drills')
const invalid=reload(roster)
invalid.ironEnding.units.pop()
assert.equal(restoreIronVictory(invalid,reset()),undefined)
assert.ok(caseAction(state,'victory'))
const afterVictory=structuredClone(state.stock)
assert.deepEqual(afterVictory,{iron:0,jade:100,coin:0,wood:1000,food:4000})
resume('cart')
assert.equal(caseAction(state,'victory'),false)
assert.deepEqual(state.stock,afterVictory)
assert.equal(resumeMine({...state.trial,mineStop:'gifts'}),'cart')
for(let i=0;i<3;i++){
 reach('jail',i)
 assert.equal(mineLine(state.trial,3),i)
}
reach('chapter')
reach('rebuildPlan')
reach('wreck')
reach('build',0,0)
for(const elapsed of [.24,2.62,5.13]){
 reach('build',0,elapsed)
 assert.equal(mineElapsed(state.trial),elapsed)
 assert.equal(state.trial.phase,'repair')
 assert.deepEqual(state.campaign.fixed,[])
}
assert.ok(mineElapsed(state.trial)<mineBuildSeconds)
assert.equal(mineElapsed({...state.trial,mineElapsed:-1}),0)
assert.equal(mineElapsed({...state.trial,mineElapsed:999}),mineBuildSeconds)
assert.ok(caseAction(state,'repair'))
resume('miner')
assert.equal(state.trial.mineElapsed,undefined)
assert.equal(caseAction(state,'repair'),false)
assert.deepEqual(state.campaign.fixed,[0])
reach('desk')
reach('hire')
assert.ok(rememberMine(state.trial,'receipt'))
resume('card')
assert.ok(caseAction(state,'recruit'))
resume('dispatch')
reach('farm')
reach('slots')
assert.ok(caseAction(state,'assign'))
resume('assigned')
reach('produce')
reach('loot')
assert.deepEqual(state.stock,afterVictory)
console.log('铁山存档通过，密议、交叉武器、布阵、战后收话、三次重开结算、押送、施工进度与派驻均连续')
