import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {buildingMenu} from '../src/building-menu.ts'
import {wheelIcon,guideBubble,hammerBubble} from '../src/building-icons.ts'
import {constructionClock,timerLabel,siteName,doorPlate,storageBubble,studyTip} from '../src/scene-tags.ts'
import {buildings} from '../src/campaign.ts'
import {start} from '../src/game.ts'
import {story,lots} from '../src/design.ts'

const hooks=registerHooks({
 resolve(specifier,ctx,next){
  if(specifier==='./payment-pad.css')return {url:'data:text/javascript,export{}',shortCircuit:true}
  return next(specifier,ctx)
 }
})
const {cityHints}=await import('../src/feedback.js')
hooks.deregister()

// Fixtures contain only the fields used by the map. No clock or campaign
// actions run, so checking the view cannot spend stock or settle an order.
const s=Object.assign(start(),{scene:'city',step:story.length,dialogue:''})
const c=s.campaign
s.levels.castle=3
for(const [style,act,label] of [['camp','酒馆','酒馆'],['radar','瞭望','烽火'],['institute','tech-list','研习']]){
 const i=buildings.findIndex(b=>b.style===style)
 assert.ok(i>=0)
 const id='b-'+i
 assert.equal(buildingMenu(s,id),null)
 assert.equal(studyTip(s,i),undefined)
 c.cleared=buildings[i].area
 assert.deepEqual(buildingMenu(s,id).actions.map(a=>a.act),[id])
 assert.equal(studyTip(s,i),undefined)
 c.ready=[i]
 assert.equal(buildingMenu(s,id),null)
 c.ready=[]
 c.levels[i]=1
 const menu=buildingMenu(s,id)
 assert.deepEqual(menu.actions.map(a=>a.act),[id,'staff-'+i,act])
 assert.equal(menu.actions[2].label,label)
 assert.ok(!menu.nearby.some(p=>p.at===menu.at))
 assert.ok(menu.nearby.some(p=>p.at===lots.castle.at))
 for(const a of menu.actions)assert.doesNotMatch(wheelIcon(a.icon),/undefined/)
}
// Project just the academy and capture the same hit rectangles as the HUD.
const academy=buildings.findIndex(b=>b.style==='institute')
const academyId='b-'+academy,store='入库-'+academy
function markers(x=412,zoom=1){
 const pins=[]
 const view={zoom,project:p=>p===buildings[academy].at?[x,732]:[-500,-500]}
 const html=cityHints(s,view,(u,v,key,body,w,h)=>{
  pins.push({u,v,key,w,h})
  return body
 })
 assert.doesNotMatch(html,/undefined|NaN|data-act/)
 return {html,pins,actions:pins.map(p=>p.key)}
}
assert.deepEqual(markers().actions,['tech-list'])
assert.equal(studyTip(s,0),undefined)
c.stored[academy]=12
s.research={levels:{},job:{id:2001,level:1,time:298,left:14.4}}
const running=markers()
assert.deepEqual(running.actions,[store])
assert.match(running.html,/study-bubble/)
assert.match(running.html,/>00:15</)
assert.equal(buildingMenu(s,academyId).actions.at(-1).act,'tech-list')
s.research.job.left=0
const claim='tech-claim-2001-1'
for(const x of [51,412,769]){
 const {pins,actions}=markers(x)
 assert.deepEqual(actions,[claim,store])
 const [first,second]=pins
 assert.ok(first.u-first.w/2>=0&&second.u+second.w/2<=824)
 assert.ok(second.u-first.u>(first.w+second.w)/2)
}
assert.equal(buildingMenu(s,academyId).actions.at(-1).act,'tech-list')
c.ready=[academy]
assert.deepEqual(markers().actions,['finish-'+academyId])
assert.equal(studyTip(s,academy),undefined)
c.ready=[]
s.research.levels[2001]=1
assert.deepEqual(markers().actions,['tech-list',store]) // stale job in a restored save
assert.deepEqual(markers(412,2).actions,[])
assert.equal(timerLabel(3931),'01:05:31')
const hq=buildingMenu(s,'l-castle')
assert.deepEqual(hq.actions.map(a=>a.act),['l-castle','轮值','prison'])
assert.equal(buildingMenu(s,'l-prison'),null)
s.order={lot:'castle',time:10,left:6.5}
const active=buildingMenu(s,'l-castle')
assert.equal(active.timer,s.order)
assert.deepEqual(active.actions.map(a=>a.act),['l-castle','防护罩','加速-castle','装扮','职人名册'])
assert.match(constructionClock(active.timer),/>00:07</)
assert.equal(timerLabel(84.5),'01:25')
s.order.left=0
assert.equal(buildingMenu(s,'l-castle'),null)
assert.match(hammerBubble,/hammer-swing/)
for(const shape of [hammerBubble,guideBubble('clinic'),doorPlate(2,true),siteName('米仓',2),storageBubble('iron',14)]){
 assert.match(shape,/pointer-events="none"/)
 assert.doesNotMatch(shape,/data-act|undefined|NaN/)
}
console.log('PASS city actions, academy categories, timed research, reward and storage targets, single HQ')
