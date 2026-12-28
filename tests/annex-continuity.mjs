// node tests/annex-continuity.mjs [folder of second-row-natural.mjs saves]
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {join} from 'node:path'
import {Group,Matrix4} from 'three'
import ts from 'typescript'
import * as land from '../src/land.ts'
import * as game from '../src/game.ts'
import * as station from '../src/station.ts'
import * as floor from '../src/station-floor.ts'
import * as deposit from '../src/deposit.ts'
import {distance,lots,story} from '../src/design.ts'
import {newCampaign} from '../src/campaign.ts'
import {stationPath} from '../src/station-guide.ts'
import {directedOffice,festivalEntry,towerDeparture} from '../src/landRoute.ts'
import {migrateShot} from '../src/timeline.ts'
import {shiftPay} from '../src/quest-payout.ts'
import {autoSlot} from '../src/saves.ts'

const hooks=registerHooks({
 resolve(specifier,ctx,next){
  if(specifier.startsWith('.')&&existsSync(new URL(specifier+'.ts',ctx.parentURL)))return next(specifier+'.ts',ctx)
  return next(specifier,ctx)
 },
 load(url,ctx,next){
  if(!url.endsWith('.ts'))return next(url,ctx)
  return {source:stripTypeScriptTypes(readFileSync(new URL(url),'utf8'),{mode:'transform'}),format:'module',shortCircuit:true}
 }
})
const {stationTrail}=await import('../src/engine/station-trail.ts')
const {prisonPlots}=await import('../src/engine/land-hall.ts')
hooks.deregister()
const canvas=new Proxy({},{get:()=>()=>canvas})
globalThis.document={createElement:()=>({getContext:()=>canvas})}

// Run the actual stick, deposit, scene-switch and load functions without
// starting the browser. Keep audio, camera requests and storage in memory.
const main=ts.createSourceFile('main.ts',readFileSync(new URL('../src/main.ts',import.meta.url),'utf8'),ts.ScriptTarget.Latest)
const names=['save','load','scene','landFocus','landGuide','presentLand','collectFees','walkInterior','roomStick','updateRoom','settleRoom','complete']
const code=names.map(name=>main.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name.text===name).getText(main)).join('\n')
const noop=()=>{},key=autoSlot(false)
const view={root:{room:{},city:{},prison:{}},showObjective:(_,at)=>view.look=[...at],cityAim:noop,encounter:{enteringTower:()=>false}}
const deps={...land,...game,...station,...floor,...deposit,distance,lots,directedOffice,festivalEntry,towerDeparture,migrateShot,newCampaign,view,
 payAtPad:(state,post,dt,cost,flight)=>deposit.contribute(state,post,dt,noop,cost,flight),
 clamp:(n,a,b)=>Math.min(b,Math.max(a,n)),slot:()=>key,fx:noop,transfer:noop,showCashPickup:noop,
 transition:noop,aimTown:noop,close:noop,wolfBoardStep:()=>false,toast:message=>assert.match(message,/放行桌/)}
const init=new Function(...Object.keys(deps),stripTypeScriptTypes(code)+`
 let s,charge=0,drag=null,pausedPost=false,lastStep=38,shortAt=0,namesUntil=0,raw
 let presented=-1,pending=-1,delay=0,page='',transitionLeft=0
 const entering=false,replay=false,reviewingLayout=false,inBattle=false,held=new Set()
 const stopInput=()=>{drag=null;charge=0}
 const localStorage={setItem:(_,str)=>raw=str,getItem:()=>raw}
 return {
  get s(){return s},
  restore(state){
   if(state)raw=JSON.stringify({...state,saved:Date.now()})
   else save()
   stopInput();s=load();syncLand(s);lastStep=s.step;presented=pending=-1;presentLand(0)
  },
  guide(){landGuide(current(s))},
  town(){scene('city')},
  step(dt,stick){drag=stick;s.clock+=dt;presentLand(dt);updateRoom(dt)}
 }
`)
const sim=init(...Object.values(deps))
const {current,prisonTarget,secondRow,availableCells}=land
const eq=(a,b)=>assert.ok(distance(a,b)<1e-5,a+' did not reach '+b)
const objective=()=>prisonTarget(sim.s,current(sim.s))
let frames=0
function walk(target){
 const s=sim.s,paid={...s.deposit.paid},cursor=s.land.cursor
 const path=stationPath(s,s.pos,target)
 assert.ok(path.length>=2,'no path from '+s.pos+' to '+target)
 for(const q of path.slice(1)){
  const n=Math.max(1,Math.ceil(distance(s.pos,q)*15)),dt=distance(s.pos,q)/(4*n)
  const stick=[q[0]-s.pos[0],q[1]-s.pos[1]]
  for(let i=0;i<n;i++){sim.step(dt,stick);frames++}
  eq(s.pos,q);eq(s.wingPos,q)
 }
 assert.deepEqual(s.deposit.paid,paid,'moving over a pad charged the player')
 assert.equal(s.land.cursor,cursor)
}
function wait(n){
 for(let i=0;i<n;i++){sim.step(1/60,null);frames++}
}
function finish(id){
 const s=sim.s,b=current(s),{cursor}=s.land
 assert.equal(b.id,id)
 const expected={...s.stock}
 for(const [k,cost] of Object.entries(b.cost))expected[k]-=cost-s.deposit.paid[k]
 if(!b.part)for(const [k,n] of Object.entries(shiftPay))expected[k]+=n
 for(let i=0;i<100&&cursor===s.land.cursor;i++)wait(1)
 assert.equal(s.land.cursor,cursor+1,'did not finish '+id)
 assert.deepEqual(s.stock,expected,'incorrect material balance for '+id)
 assert.equal(s.scene,'room')
 assert.equal(s.land.hall,'west')
}
const seed=game.start()
seed.step=story.length
land.openStory(seed)
const cursor=land.beats.findIndex(b=>b.id===93)
const done=land.beats.slice(0,cursor).filter(b=>b.id&&!b.part).map(b=>b.id)
Object.assign(seed.land,{cursor,done,hall:'clinic',annexMap:true})
Object.assign(seed,{scene:'city',cells:9,guards:8,step:story.length+done.length,dialogue:'',seen:['west'],clock:100})
Object.assign(seed.stock,{coin:2500,wood:900,food:900,iron:1100})
sim.restore(seed)
assert.equal(sim.s.scene,'city')
sim.guide()
assert.equal(sim.s.scene,'room')
assert.deepEqual(objective().cost,{coin:0,iron:1000})
const root=new Group(),plots=prisonPlots(root),trail=stationTrail(root)
const dot=root.getObjectByName('奉行所地面引路')
const wing=x=>root.children.find(o=>o.position.x===x&&o.position.z===-20.11)
plots(sim.s,0)
const first=wing(15.95)
assert.ok(first?.visible)
assert.equal(wing(19.52),undefined)
walk(objective().at)
wait(50)
assert.ok(sim.s.deposit.paid.iron>0&&sim.s.deposit.paid.iron<1000)
sim.restore()
finish(93)
assert.equal(sim.s.stock.iron,100)
assert.equal(sim.s.cells,9)
plots(sim.s,1);plots(sim.s,1.6)
assert.equal(wing(15.95),first)
assert.equal(wing(19.52).scale.z,-1)
assert.equal(wing(19.52).parent,first.parent)
const opened=structuredClone(sim.s)
const near=secondRow[0].at,far=secondRow[2].at,mid=secondRow[1].at
for(const cell of secondRow)assert.deepEqual(cell.cost,{coin:300,wood:100})
function checkRow(order){
 const s=sim.s
 assert.equal(s.cells,9+order.length)
 assert.deepEqual(s.land.annexCells,order)
 assert.equal(s.land.counts[94],order.length)
 assert.equal(current(s).id,order.length===3?95:94)
 assert.equal(s.land.done.includes(94),order.length===3)
 assert.deepEqual(availableCells(s),secondRow.filter((_,i)=>!order.includes(i)))
 for(let j=0;j<4;j++)plots(s,s.clock+j*.125)
 const gates=wing(19.52).children.filter(o=>o.name==='监舍格扉')
 assert.equal(gates.length,3)
 gates.forEach((gate,i)=>assert.ok(Math.abs(gate.position.x-(-6+4*i-(order.includes(i)?.92:0)))<1e-6))
}
walk(near);wait(50)
const partial={...sim.s.deposit.paid}
assert.ok(partial.coin>0&&partial.coin<300)
walk(far);wait(45)
assert.deepEqual(sim.s.deposit.paid,partial)
assert.equal(objective(),secondRow[0])
sim.town();sim.guide();sim.restore()
assert.deepEqual(sim.s.deposit.paid,partial)
eq(sim.s.pos,far)
trail(sim.s,false)
assert.ok(dot.visible&&dot.count>0)
const pose=new Matrix4()
dot.getMatrixAt(0,pose)
assert.ok(pose.elements[14]>far[1],'guide should point back to the partly paid near cell')
trail(sim.s,true)
assert.equal(dot.visible,false)
walk(near);finish(94);checkRow([0])
walk(far);finish(94);sim.restore();checkRow([0,2])
walk(mid);finish(94);checkRow([0,2,1])
walk(objective().at);finish(95)
const at=[...sim.s.pos]
sim.guide()
eq(view.look,objective().at);eq(sim.s.pos,at)
walk(objective().at);finish(96)
walk(objective().at);finish(97)
assert.equal(sim.s.guards,seed.guards+2)
assert.equal(current(sim.s).id,98)
wait(60);assert.equal(sim.s.scene,'room')
sim.town();assert.equal(sim.s.scene,'city')

// Walk out with a partial bill, collect fees at the original release
// desk and return to the same cell without changing the task or scene.
sim.restore(opened)
walk(mid)
sim.s.stock.coin=17
sim.s.land.deskCoin=600
wait(93)
assert.equal(sim.s.deposit.paid.coin,17)
assert.ok(station.needsCash(sim.s,current(sim.s)))
trail(sim.s,true);assert.ok(dot.visible)
walk(station.cashDesk)
assert.equal(sim.s.stock.coin,600)
assert.equal(sim.s.land.deskCoin,0)
assert.equal(objective(),secondRow[1])
walk(mid);finish(94);checkRow([1])

// The old detached room had a negative x. Its save only counted finished
// cells, so keep the prefix, migrate once, then allow a non-prefix choice.
const old=structuredClone(opened)
delete old.land.annexMap
old.wingPos=[-17.6,-14.11]
old.land.cursor++;old.land.counts[94]=1;old.progress=1;old.cells++
sim.restore(old);wait(1)
assert.ok(sim.s.land.annexMap)
eq(sim.s.pos,[19.54,-10.86])
walk(far);finish(94);sim.restore();checkRow([0,2])
if(process.argv[2]){
 for(const [name,order] of [['partial',[0]],['far-reload',[0,2,1]]]){
  const raw=JSON.parse(readFileSync(join(process.argv[2],name+'.json'),'utf8'))
  sim.restore(JSON.parse(raw[key]))
  walk(objective().at);finish(94);checkRow(order)
 }
}
// Arrival exactly at the end of dwell must not commit a room until the
// first resource is spent. An interrupted empty phase may also be saved.
sim.restore(opened)
walk(near);wait(30)
assert.equal(sim.s.deposit.paid.coin,0)
assert.equal(sim.s.land.cellPad,undefined)
sim.s.land.cellPad=0 // Older autosaves could persist an empty lock.
walk(far);sim.restore()
assert.equal(objective(),secondRow[2],'zero payment locked the wrong cell')
finish(94);checkRow([2])
console.log('PASS #734–766 shared corridor, guides, jump order, payments and resume',frames,'frames')
