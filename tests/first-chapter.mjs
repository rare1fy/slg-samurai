// Exercise the real HUD bindings and state transitions in memory.
// Optional arguments are a story-natural checkpoint directory and a saved pledge.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {join} from 'node:path'
import {start} from '../src/game.ts'
import {openStory} from '../src/land.ts'
import {firstChapterPay} from '../src/quest-payout.ts'
import {firstChapterClock,firstChapterGoals,firstChapterNotice,firstChapterStop,startFirstChapter} from '../src/first-chapter.ts'
import {startDefenseClock} from '../src/field-status.ts'
const hooks=registerHooks({
 resolve(id,ctx,next){
  if(ctx.parentURL?.endsWith('/judgment.ts')){
   if(id==='./hud.js')return {url:'data:text/javascript,export const pict=()=>""',shortCircuit:true}
   if(id==='./judgment.css')return {url:'data:text/javascript,export{}',shortCircuit:true}
  }
  if(id.startsWith('.')&&existsSync(new URL(id+'.ts',ctx.parentURL)))return next(id+'.ts',ctx)
  return next(id,ctx)
 }
})
const {bindMine}=await import('../src/pxui/mine.ts')
const {bindHome}=await import('../src/pxui/home.ts')
const {caseAction,newCase}=await import('../src/judgment.ts')
hooks.deregister()
const layout=JSON.parse(readFileSync('ui/layout.json','utf8'))
const nodes=new Map(),actions=[]
function register(data){
 if(data.id)nodes.set(data.id,{...data,data,set(p){Object.assign(this,p)},on(event,f){this[event]=f},follow(){}})
 data.children?.forEach(register)
}
for(const [key,screen] of Object.entries(layout.screens))if(/^(home|mine)_/.test(key))register(screen)
function node(id){assert.ok(nodes.has(id),id);return nodes.get(id)}
const ui={layout,node,world:node,screens:()=>Object.keys(layout.screens)}
const action=id=>actions.push(id)
const home=bindHome(ui,action)
const mine=bindMine(ui,action,()=>s)
const read=file=>JSON.parse(JSON.parse(readFileSync(file,'utf8'))['akamatsu-story-v2'])
const saved=process.argv[2]
let s=Object.assign(start(),{trial:newCase(),dialogue:'',step:31})
assert.ok(!firstChapterNotice(s))
assert.ok(!home(s,false,false).includes('home_defense'))
if(saved)s=read(join(saved,'step-32-talk-prison-0-0.json'))
else Object.assign(s,{step:32,bridgeEntry:'progress'})
const now=Date.now()
startFirstChapter(s.trial,now)
const until=s.trial.firstUntil
assert.equal(firstChapterClock(s.trial,now),'24:00:00')
assert.equal(firstChapterClock(s.trial,until-1),'00:00:01')
assert.equal(firstChapterClock(s.trial,until),'00:00:00')
assert.equal(s.trial.defenseUntil,undefined)
function board(page,marks,label,event){
 const before=structuredClone(s)
 assert.deepEqual(mine.open({page}),['mine_board'])
 assert.equal(node('mine_title').vars.v,'得力干将')
 assert.equal([0,1,2,3].map(n=>node('mine_mark_'+n).vars.v).join(''),marks)
 assert.equal(node('mine_accept').vars.v,label)
 assert.equal(node('mine_accept').act,event)
 assert.equal(node('mine_expiry').visible,page==='first')
 node('mine_accept').tap()
 assert.equal(actions.pop(),event)
 assert.deepEqual(s,before,'opening a chapter must not grant anything')
}
board('first','！！！！','前往','令')
assert.equal(firstChapterNotice(s),false)
for(const [step,scene,checks] of [[32,'city','✓！！！'],[33,'city','✓✓！！'],[34,'prison','✓✓！！'],[38,'city','✓✓！！']]){
 if(saved)s=read(join(saved,'step-'+step+'-talk-'+scene+'-0-0.json'))
 else Object.assign(s,{scene,step,hero:2,bridgeEntry:undefined})
 if(step===38)openStory(s)
 startFirstChapter(s.trial,now)
 assert.equal(firstChapterNotice(s,until-1),true)
 assert.equal(firstChapterNotice(s,until),false)
 startFirstChapter(s.trial,until+300)
 assert.equal(s.trial.firstUntil,until)
 const screens=home(s,false,false)
 assert.ok(screens.includes('home_defense')&&!screens.includes('home_city'))
 assert.equal(node('home_defense_back').src,'assets/b-mine-objective.webp')
 node('home_defense').tap()
 assert.equal(actions.pop(),'得力干将')
 board('first',checks,'知道了','关')
 assert.equal(caseAction(s,'chapter'),false)
}
for(const input of ['seal','ledger','convict'])assert.ok(caseAction(s,input))
board('first','✓✓✓！','知道了','关')
assert.equal(caseAction(s,'chapter'),false)
assert.ok(caseAction(s,'pledge'))
if(process.argv[3])s=read(process.argv[3])
assert.ok(firstChapterGoals(s).every(Boolean))
assert.equal(firstChapterNotice(s),false)
assert.equal(firstChapterStop(s.trial),'return')
assert.equal(caseAction(s,'chapter'),false)
s.trial.mineStop='tasks'
assert.equal(firstChapterStop(s.trial),'tasks')
board('tasks','✓✓✓✓','领取奖励','accept')
const before={...s.stock}
assert.ok(caseAction(s,'chapter'))
s=JSON.parse(JSON.stringify(s))
assert.equal(firstChapterStop(s.trial),'gifts')
assert.equal(s.trial.mineStop,'gifts')
assert.equal(caseAction(s,'chapter'),false)
for(const [key,n] of Object.entries(firstChapterPay))assert.equal(s.stock[key],before[key]+n)
assert.equal(firstChapterStop({...s.trial,mineStop:'tasks'}),'gifts')
assert.equal(firstChapterStop({...s.trial,chapterPaid:false}),'tasks')
delete s.trial.mineStop
assert.equal(firstChapterStop(s.trial),'meeting')
startDefenseClock(s.trial)
home(s,false,true)
assert.equal(node('home_defense_back').src,'assets/b-timed.webp')
assert.ok(node('home_defense_hero0').visible)
node('home_defense').tap()
assert.equal(actions.pop(),'围剿进度')
assert.deepEqual(mine.open({page:'chapter'}),['mine_board'])
assert.equal(node('mine_accept').act,'accept')
assert.equal(node('mine_title').vars.v,'围剿赤鬼众')
console.log('First chapter OK, four objectives, badge and clock, manual claim, resume, siege handoff.')
