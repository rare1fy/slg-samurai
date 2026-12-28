import assert from 'node:assert/strict'
import {buildingMenu} from '../src/building-menu.ts'
import {buildings,horseCampAt} from '../src/campaign.ts'
import {siteAt} from '../src/city-plan.ts'
import {story} from '../src/design.ts'
import {start,demonstration} from '../src/game.ts'
import {beats,openStory,syncLand} from '../src/land.ts'

function orders(s,id,expected){
 const menu=buildingMenu(s,id)
 assert.ok(menu,id+' should open a menu at step '+s.step)
 assert.deepEqual(menu.actions.map(a=>a.order),expected,id+' at step '+s.step)
 return menu
}

const s=start()
Object.assign(s,{scene:'city',dialogue:'',step:19})
s.levels.mill=1
orders(s,'l-mill',[38])
assert.equal(buildingMenu(s,'l-castle'),null)
// The first trip back uses the guide bubble, never a building action.
s.step=21
for(const id of ['l-castle','l-prison','l-mill','b-0'])assert.equal(buildingMenu(s,id),null,id)
s.step=story.length-1
orders(s,'l-castle',[2])
s.step=story.length
openStory(s)
function track(id){
 const cursor=beats.findIndex(b=>b.id===id)
 assert.ok(cursor>=0,'missing quest '+id)
 s.land.cursor=cursor
 s.land.done=beats.slice(0,cursor).filter(b=>b.id&&!b.part).map(b=>b.id)
 s.step=story.length+s.land.done.length
}

// A high HQ level alone must not bypass the main story claim.
track(53)
s.levels.castle=4
s.campaign.levels[4]=1
orders(s,'b-4',[38])
orders(s,'l-castle',[2,38])
assert.equal(buildingMenu(s,'l-prison'),null)
track(57)
s.levels.castle=2
orders(s,'l-castle',[2])
s.levels.castle=3
syncLand(s)
assert.ok(s.land.done.includes(57))
const hq=orders(s,'l-castle',[2,38,39])
assert.deepEqual(hq.at,siteAt(100))
assert.deepEqual(hq.actions.filter(a=>a.act==='prison').map(a=>a.order),[39])
assert.equal(buildingMenu(s,'l-prison'),null)

track(69)
orders(s,'l-mill',[2])
track(71)
s.campaign.levels[0]=1
orders(s,'b-0',[2])
track(75)
s.levels.mill=2
orders(s,'l-mill',[38])
track(77)
s.campaign.levels[0]=2
orders(s,'b-0',[38])

const demo=demonstration()
assert.equal(demo.land,undefined)
assert.equal(demo.levels.castle,4)
orders(demo,'l-castle',[2,38,39])
orders(demo,'l-mill',[2,38])
demo.campaign.levels[0]=1
orders(demo,'b-0',[2,38])
assert.equal(buildingMenu(demo,'l-prison'),null)
for(const lot of ['castle','mill']){
 demo.order={lot,time:5,left:3}
 const menu=buildingMenu(demo,'l-'+lot)
 assert.deepEqual(menu.actions.map(a=>a.label),lot==='castle'?['详情','防护罩','加速','装扮','职人']:['详情','加速'])
 assert.equal(menu.timer.left,3)
 demo.order.left=0
 assert.equal(buildingMenu(demo,'l-'+lot),null)
}
demo.order=null
const camp=structuredClone(demo)
camp.land={...camp.land,active:false,done:[57],seals:[2]}
camp.campaign.cleared=2
for(const i of [13,14])camp.campaign.levels[i]=1
for(const i of [13,14]){
 const wheel=buildingMenu(camp,'b-'+i)
 assert.deepEqual(wheel.at,horseCampAt[i-13])
 assert.ok(wheel.nearby.some(row=>row.at===horseCampAt[14-i]))
 assert.ok(!wheel.nearby.some(row=>row.at===horseCampAt[i-13]||row.at===buildings[13].at||row.at===buildings[14].at))
}
demo.scene='prison'
for(const id of ['l-castle','l-prison','l-mill','b-0'])assert.equal(buildingMenu(demo,id),null,id)
console.log('PASS building menus: guided actions, quest 57, single HQ, construction and demo')
