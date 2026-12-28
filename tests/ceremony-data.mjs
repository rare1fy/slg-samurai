import assert from 'node:assert/strict'
import {buildTime,normalBuildTime,demonstration,order,price,confirmBuild} from '../src/game.ts'
import {buildings,districtCost,develop,confirmDistrictBuild} from '../src/campaign.ts'
import {buildingMenu} from '../src/building-menu.ts'
import {upgradePanel,upgradeGains} from '../src/upgrade.ts'
import {receipt} from '../src/ceremony.ts'
import {mainQuestCount} from '../src/land.ts'
import {firstGift,supplyPack,festivalPay,bountyPay} from '../src/quest-payout.ts'
import {battlePrizes} from '../src/battle/report.ts'
import {createRoster} from '../src/battle/combat.ts'
import {init,spoils} from '../art/edo-ui/runtime/progression.mjs'

const s=demonstration()
s.step=mainQuestCount
s.campaign.cleared=11
s.campaign.levels[buildings.findIndex(b=>b.style==='institute')]=4
s.research={levels:{1001:1}}
const id='l-castle',start=s.levels.castle,preview=upgradeGains(s,id,start)
const html=upgradePanel(s,id)
assert(html.includes(preview))
const priceBefore=price(s,'castle')
const stock={...s.stock}
order(s,'castle')
assert.equal(s.order.time,buildTime(s,'castle'))
assert(s.order.time<normalBuildTime(s,'castle'))
assert(html.includes(s.order.time.toFixed(2)+' 秒'))
for(const [k,n] of Object.entries(priceBefore))assert.equal(stock[k]-s.stock[k],n)
assert.equal(confirmBuild(s,'castle'),'')
s.order.left=0
assert(confirmBuild(s,'castle'))
assert.equal(confirmBuild(s,'castle'),'')
assert.equal(upgradeGains(s,id,start),preview)
s.stock.food=0
assert.match(upgradePanel(s,id),/data-act="短缺-castle"/)
s.levels.castle=8
assert.doesNotMatch(upgradePanel(s,id),/建造-castle|升级效果/)
assert(!buildingMenu(s,id).actions.some(b=>b.order===2))
s.stock.food=20000;s.stock.wood=20000;s.stock.iron=20000
for(const [i,b] of buildings.entries()){
 const city=structuredClone(s)
 city.campaign.levels[i]=1
 const build='b-'+i,prior=structuredClone(city)
 const view=upgradePanel(city,build),gains=upgradeGains(city,build,1)
 assert.match(view,/structure-model/)
 assert(view.includes('data-act="修建-'+i+'"')&&view.includes(gains),b.name)
 assert.deepEqual(city,prior)
 develop(city,i,'修建')
 for(const [k,n] of Object.entries(districtCost(1,i)))assert.equal(prior.stock[k]-city.stock[k],n)
 assert.equal(city.campaign.levels[i],1)
 assert(confirmDistrictBuild(city,i))
 assert.equal(city.campaign.levels[i],2)
 assert.equal(upgradeGains(city,build,1),gains)
}
for(const pay of [firstGift,festivalPay,supplyPack(2),bountyPay]){
 const cards=receipt(pay)
 assert.deepEqual([...cards.matchAll(/data-count="(\d+)"/g)].map(m=>+m[1]),Object.values(pay))
}
const r=init(createRoster())
for(const [o,fresh] of [[{stage:7},true],[{stage:7},false],[{drill:true,target:0},false]]){
 const old=structuredClone(r),items=[]
 spoils(r,o,true,fresh,items)
 const rewards=battlePrizes({items,xp:151,first:fresh},()=>'<img>')
 assert.equal((rewards.match(/class="prize"/g)||[]).length,items.length+1)
 for(const {kind,id,quality,amount} of items){
  const key=kind==='wild'?quality:id,source=kind==='piece'?'pieces':kind==='awake'?'awakePieces':kind
  assert.equal(kind==='books'?r.books-old.books:r[source][key]-old[source][key],amount)
 }
}
console.log('PASS receipts, real spoils, accelerated price preview, hammer, cap and '+buildings.length+' district upgrades')
