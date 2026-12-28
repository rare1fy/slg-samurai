import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {start,task,free,order,confirmBuild,assign,collect,advance,finishPost,targetPost,forces,tick,price,enough} from '../src/game.ts'
import {tariff,contribute,waiting,workDuration} from '../src/deposit.ts'
import {zones,points,buildings,develop,confirmDistrictBuild,production,reveal,nextPoint,isChestOpen,moveParty,arrive,resolvePoint,districtCost,chestReward} from '../src/campaign.ts'
import {inWave,districtWork,districtScenes} from '../src/districtStory.ts'
import {Skirmish,createRoster,available,auto,stats,cost,stageXp,strengthen,reward} from '../src/battle/combat.ts'

// Keep the actual case state transitions, excluding only the two client-only presentation imports.
const hooks=registerHooks({
  resolve(specifier,ctx,next){
    if(ctx.parentURL?.endsWith('/judgment.ts')){
      if(specifier==='./hud.js')return {url:'data:text/javascript,export const pict=()=>""',shortCircuit:true}
      if(specifier==='./judgment.css')return {url:'data:text/javascript,export{}',shortCircuit:true}
    }
    return next(specifier,ctx)
  }
})
const {caseAction,newCase}=await import('../src/judgment.ts')
hooks.deregister()

const s=start()
s.trial=newCase()
const c=s.campaign,r=createRoster(),history=[],chests=[]
function verifyFunds(){
  for(const [key,n] of Object.entries(s.stock))assert.ok(Number.isFinite(n)&&n>=0,key+' deficit at '+s.step)
  assert.ok(r.experience>=0&&r.seals>=0&&s.artisans>=0)
}
function fight(stage,title,boss=false,scriptedLoss=false){
  // Match main.ts battle numbering, including the failed ambush in the stage count.
  assert.equal(stage,history.length+1)
  const o={stage,title,force:forces(s),boss,scriptedLoss}
  auto(r,stage)
  const team=available(stage)
  assert.equal(r.slots.filter(id=>id>=0).length,team.length)
  // Spend only available XP and seals, choosing the least trained deployed unit.
  for(const star of [false,true]){
    const values=star?r.stars:r.levels
    for(;;){
      const id=team.reduce((a,b)=>values[a]<=values[b]?a:b)
      const bill=star?values[id]:cost(values[id])
      const currency=star?'seals':'experience'
      if(values[id]>=(star?5:25)||r[currency]<bill)break
      const before=r[currency],prior=stats(r,id,o.force)
      strengthen(r,id,star)
      assert.equal(r[currency],before-bill)
      assert.ok(stats(r,id,o.force).hp>prior.hp)
    }
  }
  const battle=new Skirmish(o,r)
  battle.skip()
  assert.equal(battle.result,!scriptedLoss,'stage '+stage+' '+title+' at '+o.force+' with '+r.levels)
  const result=reward(r,o,battle.result)
  assert.equal(result.first,!scriptedLoss)
  assert.equal(result.seals,boss&&!scriptedLoss?1:0)
  assert.equal(result.xp,scriptedLoss?0:stageXp(stage))
  history.push({stage,title,won:battle.result,force:o.force})
  verifyFunds()
  return battle.result
}

function build(lot){
  const lv=s.levels[lot]
  const need=price(s,lot)
  for(let n=0;n<150&&!enough(s,need);n++){
    tick(s,12000)
    collect(s,'mill');collect(s,'farm')
    for(const id of c.workers)develop(s,id,'入库')
  }
  assert.ok(enough(s,need),lot+' cannot afford '+JSON.stringify(need))
  const before={...s.stock}
  const message=order(s,lot)
  assert.equal(s.order?.lot,lot,message)
  for(const [k,n] of Object.entries(need))assert.equal(s.stock[k],before[k]-n)
  tick(s,s.order.left)
  assert.equal(s.levels[lot],lv)
  assert.ok(confirmBuild(s,lot))
  assert.equal(s.order,null)
  assert.equal(s.levels[lot],lv+1)
  verifyFunds()
}

// Use a new slot. No demonstration grants, no free levels or direct stock edits.
for(let i=0;i<38;i++){
  assert.equal(s.step,i)
  const q=task(s)
  s.scene=q.scene
  if(q.action==='defend'){
    assert.ok(fight(i===16?1:2,q.title))
    advance(s)
  }else if(q.action==='build'||q.action==='upgrade')build(q.where)
  else if(q.action==='assign')assign(s,q.where)
  else if(q.action==='collect'){tick(s,1.5);collect(s,q.where)}
  else if(q.action==='prologue')advance(s)
  else{
    for(let n=0;n<10&&s.step===i;n++){
      const post=targetPost(s)
      assert.ok(post,q.title)
      tick(s,waiting(s)+1)
      if(tariff(s)){
        const paid=contribute(s,post,2,()=>{})
        assert.ok(paid,'missing materials for '+q.title+' '+JSON.stringify(s.stock))
        tick(s,2)
      }else tick(s,workDuration(s,post))
      finishPost(s,post)
      verifyFunds()
    }
  }
  assert.equal(s.step,i+1,q.title)
}
assert.ok(free(s))
assert.equal(s.step,38)
assert.equal(s.land?.active,true)
assert.equal(task(s).id,14246039)
// This suite exercises the unguided eleven-district sandbox. The uninterrupted
// guided route, including the transition at step 38, runs in land.mjs.
s.land.active=false
assert.equal(s.levels.castle,2)
assert.equal(history.length,2)
assert.deepEqual(s.assigned,{mill:true,farm:true})
for(const act of ['seal','ledger','escort','bridge'])assert.equal(caseAction(s,act),true)
assert.ok(fight(3,'铁山'))
for(const act of ['victory','repair','recruit','assign','collect'])assert.equal(caseAction(s,act),true)
assert.equal(s.trial.done,true)
assert.deepEqual(c.workers,[0])
assert.equal(c.levels[0],1)

function gather(id){
  const key=production(id)
  const prior=s.stock[key]
  const output=Math.floor(c.stored[id]||0)
  assert.ok(output>0)
  develop(s,id,'入库')
  assert.equal(s.stock[key]-prior,output)
  assert.ok(c.stored[id]<1)
}
function visit(i){
  const p=points[i]
  assert.ok(inWave(c,p),'not visible '+p.label)
  if(p.label==='3-0'||p.label==='2-4'||p.label==='8-2'){
    const following=points.find((q,j)=>j>i&&q.kind!=='chest')
    assert.equal(inWave(c,following),false)
  }
  assert.ok(moveParty(s,i),'unreachable '+p.label)
  assert.equal(moveParty(s,i),false)
  const t=c.moving.time
  assert.equal(arrive(c,t/2),-1)
  tick(s,t)
  assert.equal(arrive(c,t/2),i)
  assert.deepEqual(c.party,p.at)
  const before={...s.stock},prior=c.cleared
  if(p.kind==='chest'){
    assert.ok(isChestOpen(c,i))
    resolvePoint(s,i,true)
    assert.equal(s.stock.jade-before.jade,chestReward(i).jade)
    assert.equal(s.stock.coin-before.coin,chestReward(i).coin||0)
    assert.equal(c.cleared,prior)
    assert.equal(isChestOpen(c,i),false)
    chests.push(p.area)
  }else{
    assert.equal(i,nextPoint(c))
    const stage=3+points.slice(0,i+1).filter(k=>k.kind!=='chest').length
    const won=fight(stage,p.label,p.kind==='boss',p.kind==='loss')
    assert.ok(resolvePoint(s,i,won))
    if(!won){
      assert.equal(p.label,'3-0')
      assert.equal(c.cleared,2)
      assert.equal(points[nextPoint(c)].label,'3-1')
      assert.deepEqual(s.stock,before)
    }
  }
  assert.ok(c.won.includes(i))
  const after={...s.stock}
  assert.equal(resolvePoint(s,i,true),'')
  assert.deepEqual(s.stock,after)
  verifyFunds()
}

const report=[]
for(const [index,zone] of zones.entries()){
  const area=index+1
  const id=buildings.findIndex(b=>b.area===area)
  assert.ok(id>0,zone.name)
  assert.equal(c.cleared,index)
  assert.equal(develop(s,id,'修建'),'')
  if(s.levels.castle<zone.gate){
    assert.equal(reveal(s),'')
    assert.equal(c.opened,index)
    while(s.levels.castle<zone.gate)build('castle')
  }
  assert.ok(reveal(s),zone.name)
  assert.equal(c.opened,area)
  assert.equal(reveal(s),'')
  for(const [i,p] of points.entries())if(p.area===area)visit(i)
  assert.equal(c.cleared,area)
  assert.equal(nextPoint(c),-1)
  assert.equal(districtWork(c),area<=5?id:-1)
  const workers=s.artisans
  assert.ok(workers>0)
  const cost0=districtCost(0,id),paid={...s.stock}
  for(const [k,n] of Object.entries(cost0))paid[k]-=n
  assert.ok(develop(s,id,'修建'))
  assert.deepEqual(c.ready,[id])
  assert.equal(c.levels[id],undefined)
  assert.ok(!c.fixed.includes(id))
  assert.equal(districtWork(c),area<=5?id:-1)
  assert.equal(develop(s,id,'修建'),'')
  assert.equal(develop(s,id,'入驻'),'')
  assert.equal(confirmDistrictBuild(s,id-1),'')
  assert.ok(confirmDistrictBuild(s,id))
  assert.equal(confirmDistrictBuild(s,id),'')
  assert.deepEqual(c.ready,[])
  assert.deepEqual(s.stock,paid)
  assert.equal(c.levels[id],1)
  assert.equal(districtWork(c),-1)
  assert.ok(c.fixed.includes(id))
  assert.ok(develop(s,id,'入驻'))
  assert.ok(c.workers.includes(id))
  assert.equal(s.artisans,workers-1)
  const old=c.stored[id]
  tick(s,30)
  assert.ok(c.stored[id]>old)
  gather(id);gather(0)
  for(const k of ['mill','farm'])assert.ok(collect(s,k))
  verifyFunds()
  report.push([area,zone.name,'天守阁'+s.levels.castle,buildings[id].name,'战力'+forces(s),'累计战斗'+history.length].join(' '))
}

assert.ok(Object.keys(districtScenes).filter(key=>/^[abp]\d+-/.test(key)).every(key=>points.some(p=>p.label===key.slice(1))))
assert.equal(c.cleared,11)
assert.equal(c.opened,11)
assert.equal(s.levels.castle,8)
assert.equal(reveal(s),'')
assert.equal(history.length,47)
assert.equal(r.wins.length,47)
assert.deepEqual(history.filter(k=>!k.won).map(k=>k.title),[])
assert.deepEqual(chests,[1,2,3,4,5,6,7,8,9,10,11])
assert.equal(new Set(c.won).size,55)
assert.equal(new Set(c.fixed).size,12)
assert.equal(new Set(c.workers).size,12)
assert.equal(s.step,38)
console.log(report.join('\n'))
console.log('47 battles, 47 wins, no scripted retreats, 11 chests and 12 staffed production sites verified from a fresh save')

