import assert from 'node:assert/strict'
import {start,tick,rates,order,capacity} from '../src/game.ts'
import {story} from '../src/design.ts'
import {buildings,warehouses} from '../src/campaign.ts'
import {handleResearch,researchPanel,researchStatus,researchPercent,jobs,currentJob,battleResearch,heroResearch} from '../src/research.ts'
import {subjects} from '../src/study-topics.ts'
import {saveManual,readManual} from '../src/saves.ts'

const storage=new Map()
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
 getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)
}})
const academy=buildings.findIndex(b=>b.style==='institute')
const area=buildings[academy].area
const idle={total:1,busy:0,red:true},locked={total:0,busy:0,red:false}
function city(school=1){
 const s=Object.assign(start(),{scene:'city',step:story.length,dialogue:''})
 s.levels.castle=8
 s.campaign.opened=s.campaign.cleared=area
 s.campaign.levels[academy]=school
 Object.assign(s.stock,{food:30000,wood:30000,iron:30000,coin:10000})
 return s
}
let page='',saved=0
const api={show:id=>page=id,close:()=>page='',save:()=>saved++,toast:()=>{}}
const act=(s,id)=>assert.equal(handleResearch(s,'tech-'+id,api),true)
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,a+' does not match '+b)
const s=city(0)
s.campaign.opened=s.campaign.cleared=0
assert.equal(handleResearch(s,'建造',api),false)
assert.equal(researchPanel(s,'建造'),undefined)
assert.equal(handleResearch(s,'研究',api),true)
assert.equal(page,'研究')
assert.match(researchPanel(s,page),/学问所尚未开放/)
assert.deepEqual(researchStatus(s),locked)
assert.equal(s.research,undefined)
act(s,'go')
assert.equal(page,'zone')
assert(handleResearch(s,'tech-go',{...api,go:id=>page=id}))
assert.equal(page,'推图')
s.campaign.opened=s.campaign.cleared=area
act(s,'go')
assert.equal(page,'b-'+academy)
s.campaign.ready=[academy]
act(s,'start-1001-1')
assert.equal(s.research,undefined)
s.campaign.ready=[]
s.campaign.levels[academy]=1
assert.deepEqual(researchStatus(s),idle)
const screen=researchPanel(s,'研究')
assert.equal((screen.match(/data-act="tech-tree-/g)||[]).length,4)
assert.equal((screen.match(/disabled/g)||[]).length,2)
assert.doesNotMatch(screen,/tech-info-|tech-start-/)
assert.match(screen,/学问所 Lv.13/)
assert.doesNotMatch(researchPanel(s,'tech-tree-14'),/study-graph/)
assert.equal((researchPanel(s,'tech-tree-1').match(/data-act="tech-info-/g)||[]).length,5)
assert.equal((researchPanel(s,'tech-tree-2').match(/data-act="tech-info-/g)||[]).length,7)
assert.doesNotMatch(researchPanel(s,'tech-info-1004'),/tech-start-/)
assert.match(researchPanel(s,'tech-info-1004'),/营造术/)
assert.match(researchPanel(s,'tech-info-1001'),/role="dialog"/)
assert.match(researchPanel(s,'tech-info-1001'),/tech-start-1001-1/)
assert.equal(s.research,undefined)
assert.equal(saveManual(false,s,0),true)
assert.equal(readManual(false).state.research,undefined)
s.stock.iron=1519
const before={...s.stock}
assert.match(researchPanel(s,'tech-info-1001'),/材料不足/)
act(s,'start-1001-1')
assert.deepEqual(s.stock,before)
assert.equal(saved,0)
s.stock.iron=1520
act(s,'start-1001-2')
assert.equal(saved,0)
act(s,'start-1001-1')
assert.deepEqual(s.research.job,{id:1001,level:1,time:298,left:298})
assert.equal(page,'tech-info-1001')
assert.match(researchPanel(s,page),/研究中/)
assert.doesNotMatch(researchPanel(s,page),/study-cost|tech-start-/)
assert.match(researchPanel(s,'tech-list'),/tech-tree-1/)
assert.match(researchPanel(s,'研究'),/study-float/)
assert.equal(s.stock.iron,0)
assert.equal(s.stock.wood,29400)
assert.equal(s.stock.food,29400)
const paid={...s.stock}
assert.deepEqual(researchStatus(s),{total:1,busy:1,red:false})
assert.match(researchPanel(s,'研究'),/04:58/)
for(const id of ['start-1001-1','start-2001-1','claim-1001-1'])act(s,id)
assert.equal(saved,1)
assert.deepEqual(s.stock,paid)
tick(s,34)
assert.equal(saveManual(false,s,0),true)
const copy=readManual(false).state
assert.equal(copy.research.job.left,264)
tick(copy,263.99)
assert.equal(researchStatus(copy).busy,1)
tick(copy,7200)
assert.deepEqual(researchStatus(copy),idle)
assert.match(researchPanel(copy,'研究'),/data-act="tech-claim-1001-1"/)
assert.equal(researchPercent(copy,'build'),0)
act(copy,'claim-2001-1')
act(copy,'start-2001-1')
assert.equal(saved,1)
act(copy,'claim-1001-1')
assert.equal(saved,2)
act(copy,'claim-1001-1')
act(copy,'start-1001-1')
act(copy,'start-1001-2')
assert.equal(saved,2)
assert.deepEqual(copy.stock,paid)
assert.equal(researchPercent(copy,'build'),1)
assert.equal(copy.research.job,undefined)
order(copy,'mill')
near(copy.order.time,3/1.01)
copy.campaign.levels[academy]=2
copy.stock.iron=2270
act(copy,'start-1001-2')
assert.equal(copy.research.job.time,Math.ceil(360/1.011))
tick(copy,copy.research.job.time)
act(copy,'claim-1001-2')
assert.equal(researchPercent(copy,'build'),2)

// Production is a rate, never a payout on the stock already in storage.
for(const [id,key,style,share,iron,base] of [
 [2001,'food','farm',500,1510,300],[2002,'wood','lumber',510,1470,300],[2003,'iron','iron',1120,3330,480]]){
 const a=city()
 // Cover one ordinary facility and the new hourly worker of the same trade.
 const hourly={food:18,wood:15,iron:1}[key]
 assert.equal(buildings[hourly].style,style)
 const i=buildings.findIndex((b,index)=>b.style===style&&index!==hourly)
 assert.ok(i>=0)
 const keeper=warehouses.find(w=>w.resource==='稻米')
 assert.ok(keeper)
 const other=keeper.site
 assert.equal(buildings[other].style,'warehouse')
 act(a,'start-'+id+'-1')
 assert.equal(a.stock.iron,30000-iron)
 assert.equal(a.stock.food,30000-share)
 assert.equal(a.stock.wood,30000-share)
 assert.equal(a.research.job.time,Math.ceil(base/1.007))
 tick(a,a.research.job.time)
 assert.equal(researchPercent(a,key),0)
 act(a,'claim-'+id+'-1')
 assert.equal(researchPercent(a,key),2)
 a.levels.farm=a.levels.mill=1
 a.assigned.farm=a.assigned.mill=true
 const workshopBase=156/3600
 near(rates(a).mill,key==='wood'?workshopBase*1.02:workshopBase)
 near(rates(a).farm,key==='food'?workshopBase*1.02:workshopBase)
 // The rice keeper extends storage. Research changes production, not the cap.
 const bare=capacity(a,'farm')
 assert.equal(bare,504)
 const protectedRice=Math.floor(bare*(1+keeper.bonus/100))
 a.campaign.workers=[i,other,hourly]
 assert.equal(capacity(a,'farm'),protectedRice)
 assert.equal(capacity(a,'mill'),bare)
 a.campaign.levels[hourly]=1
 a.campaign.stored[hourly]=56
 a.campaign.levels[i]=a.campaign.levels[other]=1
 a.campaign.stored[i]=56
 tick(a,1)
 const perHour=(key==='iron'?168:156)*1.02
 const siteRate=i===0?156*1.02/3600:2.04
 const siteCap=i===0?504:180
 near(a.campaign.stored[hourly],56+perHour/3600)
 near(a.campaign.stored[i],56+siteRate)
 near(a.campaign.stored[other],2)
 tick(a,1)
 near(a.campaign.stored[i],56+2*siteRate)
 tick(a,3600)
 near(a.campaign.stored[hourly],56+perHour*3602/3600)
 if(i===0)near(a.campaign.stored[i],56+siteRate*3602)
 else assert.equal(a.campaign.stored[i],siteCap)
 tick(a,10800)
 assert.equal(a.campaign.stored[hourly],504)
 assert.equal(a.campaign.stored[i],siteCap)
 assert.equal(a.stockpile.farm,protectedRice)
 assert.equal(a.stockpile.mill,bare)
 act(a,'start-'+id+'-2')
 assert.equal(a.research.job,undefined)
 a.campaign.levels[academy]=8
 a.research.levels[id]=4
 Object.assign(a.stock,{wood:500000,iron:500000,food:500000})
 const info=researchPanel(a,'tech-info-'+id)
 assert.match(info,/Lv\.9/)
 assert.doesNotMatch(info,/tech-start-|tech-go/)
 act(a,'start-'+id+'-5')
 assert.equal(a.research.job,undefined)
 assert.equal(a.stock.iron,500000)
}
const advanced=city(5)
const noStudy={...advanced.stock}
act(advanced,'start-1004-1')
assert.deepEqual(advanced.stock,noStudy)
advanced.research={levels:{1001:3}}
act(advanced,'start-1004-1')
assert.equal(advanced.research.job.time,Math.ceil(780/1.027))
tick(advanced,advanced.research.job.time)
assert(handleResearch(advanced,'tech-claim-1004-1',{...api,previous:'tech-info-1004'}))
assert.equal(page,'tech-tree-1')
assert.equal(researchPercent(advanced,'study'),2)
act(advanced,'start-2001-1')
assert.equal(advanced.research.job.time,Math.ceil(300/1.047))
tick(advanced,advanced.research.job.time)
assert(handleResearch(advanced,'tech-claim-2001-1',{...api,previous:''}))
assert.equal(page,'')
assert.equal(advanced.research.job,undefined)
const safe={...advanced.stock}
act(advanced,'start-1002-1')
assert.equal(advanced.stock.food,safe.food-1080)
assert.equal(advanced.stock.wood,safe.wood-1080)
assert.equal(advanced.stock.iron,safe.iron-3370)
const singlePaid={...advanced.stock}
act(advanced,'start-1002-1')
assert.deepEqual(advanced.stock,singlePaid)
assert.deepEqual(researchStatus(advanced),{total:2,busy:1,red:true})
assert.match(researchPanel(advanced,'tech-info-2002'),/tech-start-2002-1/)
act(advanced,'start-2002-1')
assert.deepEqual(researchStatus(advanced),{total:2,busy:2,red:false})
assert.deepEqual(jobs(advanced).map(j=>[j.slot,j.name]),[[1,'增设病舍'],[2,'伐木']])
assert.match(researchPanel(advanced,'tech-info-2002'),/队列 2 · 研究中/)
assert.match(researchPanel(advanced,'tech-info-2003'),/研究队列已满/)
const fullPaid={...advanced.stock}
act(advanced,'start-2003-1')
assert.deepEqual(advanced.stock,fullPaid)
assert.equal(saveManual(false,advanced,0),true)
const parallel=readManual(false).state
tick(parallel,parallel.research.second.time)
assert.equal(currentJob(parallel).slot,2)
assert.equal(researchPercent(parallel,'wood'),0)
assert.equal(researchStatus(parallel).busy,1)
assert.match(researchPanel(parallel,'研究'),/tech-claim-2002-1/)
act(parallel,'start-2003-1')
assert.deepEqual(parallel.stock,fullPaid)
act(parallel,'claim-2002-1')
assert.equal(researchPercent(parallel,'wood'),2)
assert.equal(parallel.research.second,undefined)
act(parallel,'start-2003-1')
tick(parallel,parallel.research.job.left)
act(parallel,'claim-1002-1')
assert.equal(researchPercent(parallel,'clinic'),1)
assert.equal(currentJob(parallel).slot,2)
assert.ok(parallel.research.second.left>0)
act(parallel,'start-1003-1')
assert.deepEqual(jobs(parallel).map(j=>j.id),[1003,2003])

// Each discipline can be reached by playing through its prerequisites at Lv.8.
const all=city(8)
Object.assign(all.stock,{wood:1e7,iron:1e7,food:1e7})
all.levels.farm=2
all.artisans=2
act(all,'field-assign')
act(all,'start-2007-1')
assert.equal(all.research,undefined)
assert.equal(all.artisans,2)
assert.equal(subjects.length,26)
for(const t of subjects){
 for(const [index,[need]] of t.rows.entries()){
  const cmd=t.id+'-'+(index+1)
  if(need>8){
   act(all,'start-'+cmd)
   assert.equal(currentJob(all),undefined)
   break
  }
  assert.match(researchPanel(all,'tech-info-'+t.id),new RegExp('tech-start-'+cmd))
  act(all,'start-'+cmd)
  const j=currentJob(all)
  assert.equal(j?.id,t.id)
  tick(all,j.time)
  assert.equal(researchPercent(all,t.kind),index*t.percent)
  act(all,'claim-'+cmd)
  assert.equal(researchPercent(all,t.kind),(index+1)*t.percent)
  assert.equal(all.research.levels[t.id],index+1)
 }
}
assert.equal(Object.keys(all.research.levels).length,26)
const troops=city(8)
troops.research={levels:{4003:1,4001:1,4002:1,4004:1}}
act(troops,'start-4004-2')
assert.equal(currentJob(troops),undefined)
assert.match(researchPanel(troops,'tech-info-4004'),/齐突.*Lv\.2/)
const study=battleResearch(all)
assert(Object.isFrozen(study)&&study.every(Object.isFrozen))
assert(study.every(x=>x.attack===2&&x.defense===1))
all.research.levels[3002]=1
all.research.levels[3011]=0
assert.deepEqual(heroResearch(all,1),{attack:1,defense:1})
assert.deepEqual(heroResearch(all,2),{attack:2,defense:0})
assert.deepEqual(heroResearch(all,0),{attack:2,defense:1})
assert.deepEqual(study[1],{attack:2,defense:1})

assert.match(researchPanel(all,'tech-info-2007'),/分配工匠/)
act(all,'field-assign')
act(all,'field-assign')
assert.equal(all.artisans,1)
tick(all,1)
near(all.research.field.stored,4.32)
act(all,'field-recall')
act(all,'field-recall')
assert.equal(all.artisans,2)
tick(all,100)
near(all.research.field.stored,4.32)
const food=all.stock.food
act(all,'field-collect')
act(all,'field-collect')
assert.equal(all.stock.food,food+4)
near(all.research.field.stored,.32)
act(all,'field-assign')
assert.equal(saveManual(false,all,0),true)
const restored=readManual(false).state
tick(restored,10000)
assert.equal(restored.research.field.stored,18080)
act(restored,'field-collect')
assert.equal(restored.stock.food,food+18084)
console.log('PASS study: 26 disciplines, two queues, old saves, caps, hero snapshots, new field production and collection')
