import assert from 'node:assert/strict'
import {auto,createRoster,reward,Skirmish} from '../src/battle/combat.ts'
import {lesson,quickDeploy,takeLesson} from '../src/battle/lessons.ts'
import {newCampaign,points,resolvePoint,produce} from '../src/campaign.ts'
import {inWave} from '../src/districtStory.ts'

const guided=stage=>({title:'战斗 '+stage,stage,force:205,guided:true,boss:[7,11,12,13,16].includes(stage),scriptedLoss:stage===13})
const opening=points.filter(p=>p.area<=3)
assert.deepEqual(opening.map(p=>p.gridId-28330000),[2,3,4,5,6,8,9,10,11,12,13,16,17,18,19,21])
assert.deepEqual(opening.filter(p=>p.kind!=='chest').map(p=>p.adventure),[101,102,104,105,201,202,203,205,206,301,302,303,304])
assert.equal(new Set(points.map(p=>p.gridId)).size,points.length)
const c=newCampaign()
for(const [wave,last] of [['206',205],['302',301]]){
 c.opened=Number(wave[0])
 const i=points.findIndex(p=>p.adventure===last)
 c.won=points.slice(0,i).map((_,j)=>j)
 if(last===301){
  const s={campaign:c,stock:{wood:100,coin:200},energy:80}
  assert(resolvePoint(s,i,false))
  assert.deepEqual(s.stock,{wood:100,coin:200})
  assert.equal(s.energy,80)
 }else c.won.push(i)
 c.waitingWave=wave
 for(const p of opening.filter(p=>p.area===c.opened&&p.adventure>last))assert(!inWave(c,p))
 delete c.waitingWave
 assert(inWave(c,points[i+1]))
}
c.workers=[0,2,4]
produce({campaign:c,land:{seconds:['0','4']}},4)
assert.deepEqual(c.stored,{0:16,2:8,4:16})

let r=createRoster()
assert(quickDeploy(r,guided(4)))
assert(!quickDeploy(r,{...guided(4),guided:false}))
auto(r,4);r.lessons={deployed:true}
for(let stage=4;stage<=16;stage++){
 const o=guided(stage)
 for(let turn=0;turn<2;turn++){
  const taught=[]
  for(let q=lesson(r,o);q;q=lesson(r,o)){
   const budget=r.experience
   assert(!takeLesson(r,o,0))
   assert(takeLesson(r,o,q.id))
   assert.equal(r.experience,Math.max(0,budget-q.tuition))
   assert.equal(r.levels[q.id],q.level)
   assert(!takeLesson(r,o,q.id))
   taught.push(q.id)
   r=structuredClone(r)
  }
  assert.deepEqual(taught,stage===4?[1]:stage===7?[4,3]:stage===8&&turn===1?[5]:[])
  const sim=new Skirmish(o,r)
  if(stage===12||stage===16){
   const leader=sim.units.find(u=>u.boss)
   assert.deepEqual([leader.role,leader.name],stage===12?['166','水野源太']:['174','弓削绿'])
   assert(!sim.units.some(u=>!u.ally&&u.role==='175'))
  }
  sim.skip()
  const loss=stage===8&&turn===0
  assert.equal(sim.result,!loss&&stage!==13,'guided stage '+stage)
  const pay=reward(r,o,sim.result)
  if(stage===13){
   assert.equal(pay.xp,0)
   assert(sim.units.some(u=>u.boss)&&sim.units.some(u=>u.ally&&u.hp))
  }
  if(!loss)break
  assert(!r.wins.includes(8))
  r=structuredClone(r)
 }
}
const veteran=createRoster()
auto(veteran,8);veteran.levels.fill(12)
const win=new Skirmish(guided(8),veteran)
win.skip();assert(win.result)
reward(veteran,guided(8),win.result)
assert(!lesson(veteran,guided(8)))
console.log('Passed checkpoint IDs, wave gates, double staffing, training recovery and guided stages 4–16.')

if(process.argv.includes('--ui')){
 const {build}=await import('esbuild')
 const {chromium}=await import('playwright-core')
 const files=(await build({
  stdin:{resolveDir:process.cwd(),contents:`
   import './src/game.css'
   import {openBattle} from './src/battle/index.ts'
   window.fight=opts=>openBattle(document.querySelector('main'),opts,won=>window.won=won)
  `},bundle:true,write:false,outdir:'in-memory',loader:{'.png':'dataurl'}
 })).outputFiles
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:360,height:720},hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(45000)
  await page.route('http://localhost/battle',route=>route.fulfill({contentType:'text/html',body:'<main></main>'}))
  await page.goto('http://localhost/battle')
  await page.addStyleTag({content:files.find(f=>f.path.endsWith('.css')).text})
  await page.addScriptTag({content:files.find(f=>f.path.endsWith('.js')).text})
  const fight=stage=>page.evaluate(o=>window.fight(o),guided(stage))
  const key=k=>page.locator('[data-battle="'+k+'"]')
  const press=async(...keys)=>{for(const k of keys)await key(k).tap()}
  const finish=async won=>{
   await press('stats','confirm')
   assert.equal(await page.evaluate(()=>window.won),won)
  }
  await fight(4)
  assert(await key('start').isDisabled())
  assert(await key('auto').evaluate(el=>el.classList.contains('bt-prompt')))
  assert.equal(await page.locator('.bt-card.bt-active').count(),0)
  await press('auto','train','level','back','start','skip')
  await finish(true)
  await fight(7)
  await press('train','level')
  assert(await key('back').isDisabled())
  await press('choose-3','level','back','start','skip')
  await finish(true)
  await fight(8)
  await press('start','skip')
  assert.equal(await page.locator('#battle').getAttribute('data-phase'),'lost')
  await press('train','level','back','start','skip')
  await finish(true)
  await fight(12)
  await press('start','skip')
  await page.locator('.bt-signal img').evaluate(el=>el.decode())
  await press('continue')
  await finish(true)
  await fight(13)
  await press('start','skip')
  assert.equal(await key('retry').count(),0)
  await finish(false)
  assert.deepEqual(errors,[])
  console.log('Passed guided deployment, two-member training, genuine loss and rematch, signal cut-in, story withdrawal.')
 }finally{await browser.close()}
}
