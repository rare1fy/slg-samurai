import assert from 'node:assert/strict'
import {demonstration,dispatch,marches,marchDenied,tick,squads,planMarch,power,squadForce} from '../src/game.ts'
import {buildings} from '../src/campaign.ts'
import {readManual,saveManual} from '../src/saves.ts'
import {expeditionHud,expeditionPanel,handleExpedition} from '../src/expeditions.ts'

const data=new Map()
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
 getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)
}})
const s=demonstration()
s.scene='world'
s.levels.castle=8
const pressed=[]
const api={previous:'',save(){},show:id=>pressed.push(id),toast:msg=>pressed.push(msg),close(){}}
const act=id=>assert.equal(handleExpedition(s,id,api),true)
assert.match(expeditionHud(s),/0\/4/)
act('exp-fold')
assert.doesNotMatch(expeditionHud(s),/新增小队/)
act('exp-fold')
assert.match(expeditionHud(s),/新增小队/)
for(let i=1;i<=4;i++){
 act('exp-add')
 assert.equal(s.squads.length,i)
 assert.equal(s.selectedSquad,i)
}
act('exp-add')
assert.equal(pressed.at(-1),'最多可编成四支小队')
assert.doesNotMatch(expeditionHud(s),/新增小队/)
act('exp-team-2')
act('换阵')
act('换阵')
assert.deepEqual(s.squads.map(q=>q.formation),[0,2,0,0])
assert.match(expeditionPanel(s,'s-rice'),/二番队战力/)
assert.match(expeditionPanel(s,'找寻-bamboo'),/data-act="s-bamboo"/)
assert.match(expeditionPanel(s,'攻城'),/白川关/)
dispatch(s,'rice')
const energy=s.energy
dispatch(s,'rice')
assert.equal(energy,s.energy)
assert.equal(s.march.slot,2)
assert.match(marchDenied(s,'rice'),/已有/)
for(const k of ['fort','port','bamboo'])dispatch(s,k)
assert.equal(marches(s).length,4)
assert.deepEqual(marches(s).map(m=>m.slot),[2,1,3,4])
assert.match(expeditionHud(s),/稻荷村.*00:04/)
assert.match(expeditionPanel(s,'s-port'),/行军至鹤见港/)
assert.ok(saveManual(false,s,0))
const restored=readManual(false).state
assert.deepEqual(marches(restored),marches(s))
for(const alter of [v=>v.otherMarches[1].slot=2,v=>v.otherMarches[0].site='rice',v=>v.otherMarches[0].time=-1,v=>v.squads.push({slot:5,formation:1}),v=>v.squads[0].formation=3,v=>v.march=null]){
 const bad=structuredClone(s)
 alter(bad)
 assert.equal(saveManual(false,bad,0),false)
}
const jade=s.stock.jade
tick(s,4)
assert.equal(s.march.site,'fort')
assert.equal(marches(s).length,3)
assert.deepEqual(s.owned,['rice'])
tick(s,8)
tick(restored,12)
assert.deepEqual(restored.owned,s.owned)
assert.equal(s.stock.jade,jade+40)
assert.equal(s.march,null)
assert.equal(marches(s).length,0)
assert.match(expeditionPanel(s,'s-bamboo'),/采集 · 体力/)
const index=buildings.findIndex(b=>b.style==='institute')
s.campaign.cleared=buildings[index].area
s.campaign.levels[index]=8
s.civic.trained=4000
const base=power(s)
s.research={levels:{2001:2,2002:2,2003:2,2004:1,2005:1,2006:1,4001:1,4002:1,4003:1,4004:1,5001:1,5002:1,8001:1,8002:1}}
assert.equal(power(s),base+3)
for(const slot of [1,4])assert.equal(squadForce(s,{slot,formation:0}),Math.round(power(s)*1.02))
for(const slot of [2,3])assert.equal(squadForce(s,{slot,formation:0}),power(s))
const before={...s.stock}
s.energy=120
for(const [k,time] of [['rice',6],['bamboo',8],['port',10],['fort',12]]){
 const plan=planMarch(s,k,squads(s)[0])
 assert.equal(plan.time,time*100/101)
 dispatch(s,k)
}
assert.ok(saveManual(false,s,0))
assert.deepEqual(marches(s).map(m=>m.load),[101,111,131,141])
delete s.research
tick(s,60)
assert.equal(s.stock.food,before.food+101)
assert.equal(s.stock.wood,before.wood+111)
assert.equal(s.stock.iron,before.iron+272)
assert.equal(s.stock.jade,jade+40)
assert.equal(s.owned.length,4)
const legacy=demonstration()
legacy.march={site:'rice',time:6,left:2,force:150}
assert.ok(saveManual(false,legacy,0))
assert.equal(squads(legacy).length,1)
assert.match(marchDenied(legacy,'port'),/新增小队/)
tick(legacy,2)
assert.deepEqual(legacy.owned,['rice'])
const defeat=demonstration()
defeat.civic.trained=400
defeat.campaign.levels[buildings.findIndex(b=>b.style==='clinic')]=1
dispatch(defeat,'fort')
tick(defeat,12)
assert.equal(defeat.civic.wounded,40)
console.log('Verified four squads, mixed arrivals, gathering, research bonuses, medical care and save compatibility.')
