// From the project root: node tests/ceremony-battle.mjs
// Serve the actual Vite skin and growth plugins. Replace only the app bootstrap
// so the test can enter a campaign encounter without replaying the whole city.
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {auto,createRoster,heroes} from '../src/battle/combat.ts'
import {points,zones} from '../src/campaign.ts'
import {battleSlot} from '../src/saves.ts'
import {init} from '../art/edo-ui/runtime/progression.mjs'
import edoPlugins from '../art/edo-ui/runtime/merged.mjs'

const dir='.local/ceremony',key=battleSlot(false)
const stages=points.filter(p=>p.kind!=='chest')
const server=await createServer({
 configFile:false,logLevel:'error',
 plugins:edoPlugins(),
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
 optimizeDeps:{noDiscovery:true,include:[]}
})
let browser
try{
 await server.listen()
 await mkdir(dir,{recursive:true})
 browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
 const page=await browser.newPage({viewport:{width:540,height:960},deviceScaleFactor:1,hasTouch:true,isMobile:true})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.setDefaultTimeout(30000)
 await page.route('**/src/main.ts*',route=>route.fulfill({contentType:'text/javascript',body:''}))
 await page.goto(server.resolvedUrls.local[0])
 await page.evaluate(async()=>{
  await import('/src/game.css')
  await import('/src/shogun.css')
  const {setup}=await import('/src/hud.js')
  const {openBattle}=await import('/src/battle/index.ts')
  setup()
  document.querySelector('#loading').hidden=true
  window.enterFight=options=>openBattle(document.querySelector('main'),options,won=>window.exits.push(won))
  // Observe the actual lock instead of delaying the test by a guessed number of frames.
  new MutationObserver(()=>{
   const confirm=document.querySelector('#battle[data-phase=won] .bt-report [data-battle=confirm]')
   if(!confirm)return
   window.lock??={start:performance.now(),initial:confirm.disabled}
   if(!confirm.disabled)window.lock.released??=performance.now()
  }).observe(document.querySelector('main'),{subtree:true,childList:true,attributes:true,attributeFilter:['disabled']})
 })
 const battle=page.locator('#battle'),report=battle.locator('.bt-report')
 const button=action=>battle.locator('[data-battle="'+action+'"]:visible')
 const tap=action=>button(action).tap()
 const roster=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
 const exits=()=>page.evaluate(()=>window.exits)
 const phase=value=>page.locator('#battle[data-phase="'+value+'"]').waitFor({timeout:150000})
 const enter=async(stage,level,guided,legacyRetreat=false)=>{
  const p=stages[stage-4],loss=legacyRetreat||p.kind==='loss'
  const opts={stage,road:stage===13&&!loss,force:205,guided,scriptedLoss:loss,boss:loss||p.kind==='boss',title:zones[p.area-1].name+' · '+p.label}
  const r=init(createRoster())
  r.levels.fill(level)
  auto(r,stage)
  await page.evaluate(({key,r,opts})=>{
   if(document.querySelector('#battle'))throw Error('Previous battle still open')
   localStorage.setItem(key,JSON.stringify(r))
   window.exits=[]
   window.lock=null
   window.enterFight(opts)
  },{key,r,opts})
  await phase('formation')
  assert.equal(await button('start').isEnabled(),true)
  return opts
 }
 const fight=async(won,delta)=>{
  const before=await roster()
  assert.equal(before.speed,1)
  const started=Date.now()
  await tap('start')
  await phase('fighting')
  assert.match(await button('speed').innerText(),/^1\s*×/)
  await phase(won?'won':'lost')
  await report.waitFor({timeout:5000})
  const paid=await roster()
  assert.equal(paid.experience,before.experience+delta)
  assert.equal(paid.speed,1)
  assert.deepEqual(await exits(),[])
  console.log(await battle.getAttribute('aria-label'),won?'胜':'败',((Date.now()-started)/1000).toFixed(1)+'s','经验 +'+delta)
  // Keep the real opening animation and confirmation lock. No fake timers,
  // renderer substitutions, speed changes or skipped combat frames.
  await report.locator('[data-battle="confirm"]:enabled').waitFor()
  if(won){
   const lock=await page.evaluate(()=>window.lock)
   assert.ok(lock.initial&&lock.released-lock.start>=950,'victory confirmation unlocked too early')
  }
  assert.doesNotMatch(await report.innerText(),/NaN|undefined|Infinity/)
  return {before,paid}
 }
 const capture=async name=>{
  await report.evaluate(async el=>{
   await document.fonts.ready
   await Promise.all([...el.querySelectorAll('img')].map(i=>i.decode()))
   await Promise.all(el.getAnimations({subtree:true}).filter(a=>Number.isFinite(a.effect?.getComputedTiming().endTime)).map(a=>a.finished.catch(()=>{})))
  })
  const outside=await report.evaluate(el=>{
   const area=el.closest('#battle').getBoundingClientRect()
   return [...el.querySelectorAll('button')].filter(b=>{
    const r=b.getBoundingClientRect()
    return r.width&&r.height&&(r.left<area.left-1||r.right>area.right+1||r.top<area.top-1||r.bottom>area.bottom+1)
   }).map(b=>b.dataset.battle)
  })
  assert.deepEqual(outside,[],name+' controls outside the game')
  await page.screenshot({path:dir+'/'+name+'.png'})
 }
 const tabs=async(paid,saveStats=false)=>{
  const current=async action=>{
   assert.equal(await report.locator('[role="tab"][aria-selected="true"]').getAttribute('data-battle'),action)
   assert.equal(await report.locator('[role="tabpanel"]:visible').getAttribute('data-result'),action)
   assert.deepEqual(await roster(),paid)
  }
  await current('prizes')
  const first=await report.innerText()
  const scores=[]
  for(const action of ['stats','taken']){
   await tap(action)
   await current(action)
   const rows=await report.locator('.score-line:visible').evaluateAll(lines=>lines.map(row=>({
    name:row.querySelector('b').textContent,
    amount:Number(row.querySelector('strong').textContent.replaceAll(',','')),
    percent:parseFloat(row.querySelector('.score-bar i').style.width)
   })))
   // Both boss encounters last long enough for the reinforcement to arrive.
   const names=paid.slots.map(id=>heroes[id].name).concat('援军')
   assert.deepEqual(rows.map(row=>row.name).sort(),names.sort())
   const clearance=await report.evaluate(el=>{
    const bottom=Math.max(...[...el.querySelectorAll('.score-line :is(img,.score-bar)')].map(v=>v.getBoundingClientRect().bottom))
    return el.querySelector('[data-battle="confirm"]').getBoundingClientRect().top-bottom
   })
   assert.ok(clearance>=0,action+' overlaps the controls by '+(-clearance)+'px')
   assert.ok(rows[0].amount>0)
   for(const [index,row] of rows.entries()){
    assert.ok(row.amount>=0&&(!index||row.amount<=rows[index-1].amount))
    assert.ok(Math.abs(row.percent-row.amount*100/rows[0].amount)<.01)
   }
   scores.push(rows)
   if(saveStats&&action==='stats')await capture('stats')
  }
  assert.notDeepEqual(scores[0],scores[1])
  await tap('prizes')
  await current('prizes')
  assert.equal(await report.innerText(),first)
 }
 const confirm=async(won,paid)=>{
  await tap('confirm')
  await battle.waitFor({state:'detached'})
  assert.deepEqual(await exits(),[won])
  assert.deepEqual(await roster(),paid)
 }
 // Test the generic (non-road) boss receipt separately from the campaign report.
 await enter(7,8,true)
 const win=await fight(true,9500)
 const expected=structuredClone(win.before)
 expected.experience+=9500
 expected.wins.push(7)
 expected.pieces[0]+=6
 expected.wild.UR+=6
 expected.books+=300
 assert.deepEqual(win.paid,expected)
 const amounts=await report.locator('.prize-frame strong').allTextContents()
 assert.deepEqual(amounts.map(s=>Number(s.replaceAll(',',''))).sort((a,b)=>a-b),[6,6,300,9500])
 await capture('victory')
 await tabs(win.paid,true)
 await confirm(true,win.paid)

 // A weak squad loses to the final garrison through ordinary combat.
 // Neither the special stage-eight lesson nor a scripted defeat is used.
 const last=await enter(47,1,false)
 assert.equal(last.scriptedLoss,false)
 const loss=await fight(false,24)
 assert.deepEqual(loss.paid,{...loss.before,experience:loss.before.experience+24})
 await capture('defeat')
 await tabs(loss.paid)
 await tap('retry')
 await phase('formation')
 assert.deepEqual(await roster(),loss.paid)
 assert.deepEqual(await exits(),[])
 // Let the existing double-tap guard expire before issuing a new attack.
 await page.waitForTimeout(450)
 const again=await fight(false,24)
 assert.deepEqual(again.paid,{...loss.paid,experience:loss.paid.experience+24})
 await tap('train')
 await button('back').waitFor()
 assert.deepEqual(await roster(),again.paid)
 await tap('back')
 await phase('formation')
 await tap('exit')
 await battle.waitFor({state:'detached'})
 assert.deepEqual(await roster(),again.paid)
 assert.deepEqual(await exits(),[false])

 // The current Area 3 checkpoint allows retries. Losing gives no XP.
 const entrance=await enter(13,5,true)
 assert.equal(entrance.scriptedLoss,false)
 const ambush=await fight(false,0)
 assert.deepEqual(ambush.paid.wins,ambush.before.wins)
 assert.equal(await button('retry').count(),1)
 await confirm(false,ambush.paid)

 // The separate legacy retreat report remains readable on older scenarios.
 const withdrawal=await enter(13,5,true,true)
 assert.equal(withdrawal.scriptedLoss,true)
 const retreat=await fight(false,0)
 assert.deepEqual(retreat.before,retreat.paid)
 assert.equal(await button('retry').count(),0)
 assert.equal(await button('train').count(),0)
 await confirm(false,retreat.paid)
 assert.deepEqual(errors,[])
 console.log('Passed 1× victory, defeat, retry, training and story retreat. Screenshots in '+dir)
}finally{
 await browser?.close()
 await server.close()
}
