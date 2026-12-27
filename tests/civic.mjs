import {collectIncome,starReady,hasIncome} from '../src/indoor-rewards.ts'
import assert from 'node:assert/strict'
import {demonstration, power,tick} from '../src/game.ts'
import {buildings} from '../src/campaign.ts'
import {admitWounded,healTroops,fitTroops,batch,barracks,clinic,claim,chests,dayOf,drills,drill,donate,duties,ledger,pending,record,score} from '../src/civic.ts'
import {doseLimit,useHerbs} from '../src/stock-use.ts'
import {peace,handleService,servicePanel} from '../src/services.ts'
import {dailyPanel,dailyTasks} from '../src/daily-ui.ts'
import {chatRows} from '../src/messages.ts'
const s=demonstration()
s.campaign.cleared=10
for(const [i,b] of buildings.entries())if(['alliance','barracks','training','clinic','institute'].includes(b.style))s.campaign.levels[i]=8
s.guards=0
for(const k in s.stock)s.stock[k]=1e5
const old=JSON.stringify(s)
const drawer=dailyPanel(s,'队列抽屉')
assert.equal(drawer.match(/训练场 [1-4]/g).length,4)
assert(drawer.indexOf('训练场 4')<drawer.indexOf('可捐献')&&drawer.indexOf('可捐献')<drawer.indexOf('家臣招募'))
for(const name of ['士兵训练','同盟科技','防护罩','装扮','伤兵救治'])assert(servicePanel(s,name,()=>''),'missing '+name)
assert.equal(pending(s),1)
assert.equal(old,JSON.stringify(s))
const day=dayOf(),begin={...s.stock}
assert(!claim(s,day+1,'login'))
assert(!claim(s,day,'1'))
for(const d of duties){
 if(d.id!=='login')record(s,d.id,d.need)
 assert.deepEqual(claim(s,day,d.id),d.pay)
 assert(!claim(s,day,d.id))
}
assert.equal(pending(s),5)
assert.equal(score(ledger(s)),100)
assert.equal(dailyTasks(s,false).match(/daily-stop ready/g).length,5)
for(let i=1;i<=5;i++){
 assert.deepEqual(claim(s,day,String(i)),chests[i-1])
 assert(!claim(s,day,String(i)))
}
assert.equal(pending(s),0)
assert.equal(ledger(s,day+1).boxes.length,0)
assert.deepEqual(ledger(s,day+1).counts,{login:1})
assert.equal(dailyTasks(s,false).match(/daily-stop taken/g).length,5)
for(const k in begin)assert.equal(s.stock[k]-begin[k],[...duties.map(d=>d.pay),...chests].reduce((a,p)=>a+(p[k]||0),0))
const base=power(s),before=s.stock.food
for(let i=0;i<4;i++){
 assert(drill(s,i,false))
 assert(!drill(s,i,false))
 assert(!drill(s,i,true))
}
assert.equal(s.stock.food,before-4*25)
tick(s,59)
assert.equal(drills(s).filter(x=>x.ready).length,0)
tick(s,1)
assert.equal(drills(JSON.parse(JSON.stringify(s))).filter(x=>x.ready).length,4)
for(let i=0;i<4;i++){
 assert(drill(s,i,true))
 assert(!drill(s,i,true))
}
assert.equal(power(s),base+20)
admitWounded(s)
assert.equal(fitTroops(s),720)
assert.equal(healTroops(s),80)
assert.equal(fitTroops(s),800)
const measures=[batch(s),barracks(s),clinic(s)]
s.research={levels:{1003:1,1028:1,1002:1}}
assert([batch(s),barracks(s),clinic(s)].every((n,i)=>n>measures[i]))
for(let i=0;i<30;i++)assert(donate(s))
assert(!donate(s))
assert.equal(power(s),base+70)
assert.equal(ledger(s,day+1).donations,0)
s.energy=10
assert.equal(doseLimit(s),3)
assert(!useHerbs(s,4))
const herbs=s.stock.herb
assert(useHerbs(s,3))
assert.equal(s.stock.herb,herbs-15)
assert.equal(s.energy,120)
assert(!useHerbs(s,1))
const actions=[]
const api={show:id=>actions.push(id),act:id=>actions.push(id),save:()=>{},toast:()=>{},previous:''}
handleService(s,'peace-on',api)
assert.equal(peace(s),3600)
tick(s,3600)
assert.equal(peace(s),0)
s.order={lot:'castle',left:30,time:30}
const jade=s.stock.jade
for(const level of [2,4,4])handleService(s,'quick-castle-'+level,api)
assert.equal(s.stock.jade,jade-1)
assert.equal(s.order.left,0)
assert.equal(s.levels.castle,4)
s.civic.messages=[{text:'<b>消息</b>',time:0,own:true}]
assert(chatRows(s).includes('&lt;b&gt;'))
const home=demonstration()
home.wings.rooms.clinic.auto=true
const beforeOffline=home.stock.coin
tick(home,180,true)
assert.equal(home.stock.coin,beforeOffline)
assert.equal(hasIncome(home),true)
const bag=collectIncome(home)
assert.equal(home.stock.coin,beforeOffline+bag.coin)
assert.equal(hasIncome(home),false)
assert.equal(collectIncome(home),undefined)
assert(starReady(home))
assert.equal(collectIncome(home,true).coin,8)
assert.equal(collectIncome(home,true),undefined)
console.log('PASS daily ledger, five chests, 4 training slots, treatment, donations, bag use, shield and acceleration')
