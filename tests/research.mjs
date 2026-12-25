import assert from 'node:assert/strict'
import {start,tick,rates,order} from '../src/game.ts'
import {story} from '../src/design.ts'
import {buildings} from '../src/campaign.ts'
import {handleResearch,researchPanel,researchStatus,researchPercent} from '../src/research.ts'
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
 const i=buildings.findIndex(b=>b.style===style)
 const other=buildings.findIndex(b=>b.style==='warehouse')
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
 assert.deepEqual(rates(a),{mill:key==='wood'?2.04:2,farm:key==='food'?2.04:2})
 a.campaign.workers=[i,other]
 a.campaign.levels[i]=a.campaign.levels[other]=1
 a.campaign.stored[i]=56
 tick(a,1)
 near(a.campaign.stored[i],58.04)
 near(a.campaign.stored[other],2)
 tick(a,1)
 near(a.campaign.stored[i],60.08)
 tick(a,3600)
 assert.equal(a.campaign.stored[i],180)
 assert.equal(a.stockpile.farm,160)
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
assert.deepEqual(advanced.stock,safe)
assert.equal(advanced.research.job,undefined)
console.log('PASS study: school gates, category grid, two trees, 5 topics, real costs, time, busy/ready, manual save, one claim, speed and output caps')
