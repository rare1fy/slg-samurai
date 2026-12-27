import {tapPx} from './touch-px.mjs'
import {inspectObject} from './inspection-input.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {demonstration} from '../src/game.ts'

const capture=process.argv.includes('--capture')
const folder=process.env.MINE_CAPTURE||'.local/qa-mine'
mkdirSync(folder,{recursive:true})
if(capture)mkdirSync('art/play',{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio']})
try{
  const page=await browser.newPage({viewport:{width:432,height:768},hasTouch:true})
  if(process.env.TRACE_DIALOG)await (await import('./readout.mjs')).recordHandoffs(page)
  const errors=[]
  page.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)})
  page.setDefaultTimeout(60000)
  page.setDefaultNavigationTimeout(120000)
  let serial=0
  const snap=async name=>{
    console.log(name,await page.evaluate(()=>[document.querySelector('#land-scene')?.dataset.step,
      document.querySelector('#mine-chapter')?.dataset.beat,window.samuraiInspect?.screens]))
    await page.screenshot({path:folder+'/'+String(++serial).padStart(2,'0')+'-'+name+'.jpg',quality:90})
  }
  async function checkpoint(name){
    const snapshot=await page.evaluate(()=>Object.fromEntries(['akamatsu-story-v2','akamatsu-battle-story-v1'].map(k=>[k,localStorage.getItem(k)]).filter(([,v])=>v)))
    writeFileSync(folder+'/'+name+'.json',JSON.stringify(snapshot))
  }
  const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')))
  const button=id=>page.locator('.judgment [data-case="'+id+'"]')
  const click=id=>button(id).tap()
  async function readUntil(id){
    const text=[]
    await page.locator('.judgment:not([hidden])').waitFor()
    while(await button('next').isVisible()){
      assert.ok(text.length<24)
      text.push(await page.locator('.jc-tale').textContent())
      const range=(await button('next').textContent()).includes('驯马场')
      await click('next')
      if(range)await inspectObject(page,'range')
    }
    await button(id).first().waitFor()
    return text.join('')
  }
  async function shot(name){
    await page.evaluate(()=>document.fonts.ready.then(()=>true))
    // A busy GPU can start the panel's entry transition well after the click.
    await page.locator('.judgment').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)).then(()=>true))
    await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('.judgment')).opacity)===1)
    const metrics=await page.locator('.judgment').evaluate(el=>{
      const b=el.getBoundingClientRect()
      const overlap=[...el.querySelectorAll('button')].some(item=>{
        const r=item.getBoundingClientRect()
        return r.left<b.left||r.right>b.right||r.bottom>b.bottom||r.top<b.top||item.scrollWidth>item.clientWidth+2
      })
      return [el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth,overlap,b.width,b.height]
    })
    assert.deepEqual(metrics.slice(0,3),[0,0,false],name+' layout '+JSON.stringify(metrics))
    assert.ok(metrics[3]>430&&metrics[4]>765,name+' should cover the game')
    if(capture)await page.screenshot({path:'art/play/'+name+'.png',animations:'disabled'})
  }
  await page.addInitScript(()=>{
    const data=sessionStorage.getItem('trial-fixture')
    if(data){
      sessionStorage.removeItem('trial-fixture')
      for(const [k,v] of Object.entries(JSON.parse(data)))localStorage.setItem(k,v)
    }
  })
  await page.goto(pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off&pxinspect=1')
  await page.waitForSelector('main[data-step="0"]')
  const s=demonstration()
  delete s.trial // Exercise a pre-case save if no real snapshot was provided.
  const story=process.env.CASE_SAVE?JSON.parse(readFileSync(process.env.CASE_SAVE,'utf8')):{'akamatsu-story-v2':JSON.stringify(s)}
  const start=JSON.parse(story['akamatsu-story-v2'])
  assert.equal(start.scene,'city')
  assert.equal(start.campaign.opened,0)
  await page.evaluate(data=>sessionStorage.setItem('trial-fixture',JSON.stringify(data)),story)
  await page.reload()
  await page.waitForSelector('main[data-step="'+start.step+'"][data-scene=city]')
  await page.keyboard.press('Space')
  const observe=async step=>{
    await page.locator('#land-scene[data-step="'+step+'"]').waitFor()
    await page.waitForTimeout(step==='post'?100:1200)
    await snap(step)
  }
  const choose=async action=>page.locator('#land-scene [data-case="'+action+'"]').tap()
  if(!start.trial||start.trial.phase==='inspect'){
  await observe('entry')
  const inspection=id=>page.locator('#inspection[data-kind="'+id+'"]')
  const touch=async(el,x,y)=>{
    const box=await el.boundingBox()
    await page.mouse.click(box.x+x*box.width,box.y+y*box.height)
  }
  const scroll=inspection('writ')
  await scroll.waitFor()
  assert.equal((await save()).trial.page,3)
  await touch(scroll,.5,.45)
  await scroll.getByText('点画像提审').waitFor()
  await touch(scroll,.5,.47)
  await inspectObject(page,'aya')
  const report=inspection('report')
  await report.waitFor()
  assert.equal((await save()).trial.evidence,1)
  await page.reload()
  await page.waitForSelector('main[data-step="38"]')
  await page.keyboard.press('Space')
  await report.waitFor()
  const r=await report.boundingBox()
  const slide=async(x,y)=>{
    await page.mouse.move(r.x+r.width*.53,r.y+r.height*.71)
    await page.mouse.down()
    await page.mouse.move(r.x+r.width*x,r.y+r.height*y,{steps:6})
    await page.mouse.up()
  }
  await slide(.8,.7)
  assert.equal(await report.getAttribute('data-done'),null)
  await slide(.5,.34)
  const cuffs=inspection('cuffs')
  await cuffs.waitFor()
  assert.equal((await save()).trial.evidence,3)
  await touch(cuffs,.5,.79)
  await observe('pay')
  await choose('reveal')
  await observe('post')
  await observe('range')
  await observe('join')
  await page.locator('#land-scene [data-case=pledge]').waitFor()
  await page.waitForTimeout(500)
  await snap('enlist')
  await choose('pledge')
  await page.locator('#mine-chapter').waitFor()
  assert.ok((await save()).land.members.includes(170))
  await checkpoint('after-pledge')
  }
  const waitBeat=async id=>page.locator('#mine-chapter[data-beat="'+id+'"]').waitFor()
  async function mine(beat,key){
    await waitBeat(beat)
    await page.waitForTimeout(450)
    await snap(beat)
    await tapPx(page,key)
  }
  async function next(id){
    await page.locator('#mine-chapter[data-line="'+id+'"][data-ready="yes"]').waitFor()
    await snap(id)
    const speaker={trial_caught:133,trial_reprisal:139,trial_rebuild:141,trial_assign:139,trial_harvest:117}[id]
    if(speaker){
      const heads=await page.locator('#mine-chapter .siege-bubble:visible').evaluateAll(xs=>xs.map(x=>Number(x.dataset.actor)))
      assert.deepEqual(heads,[speaker],id+' must have exactly one on-field speaker')
    }
    await tapPx(page,'mine_tap')
  }
  if(!start.trial||['inspect','scout'].includes(start.trial.phase)){
  await mine('return','mine_badge')
  await mine('tasks','mine_accept')
  await mine('gifts','ceremony_reward_next')
  await page.waitForTimeout(3600)
  await snap('meeting')
  await next('trial_depart')
  await mine('battle','mine_marker')
  await page.locator('#battle[data-phase=formation]').waitFor()
  assert.equal(await page.locator('.judgment').isVisible(),false)
  for(const action of ['auto','start'])await page.locator('[data-battle='+action+']').tap()
  await page.locator('#battle:is([data-phase=won],[data-phase=lost])').waitFor()
  assert.equal(await page.locator('#battle').getAttribute('data-phase'),'won')
  await page.waitForTimeout(1300)
  await snap('won')
  await tapPx(page,'ceremony_win_next')
  await page.locator('#battle').waitFor({state:'detached'})
  await page.waitForTimeout(550)
  await snap('cart')
  await page.waitForTimeout(1430)
  await snap('cart-follow')
  await page.locator('#mine-chapter[data-beat=jail]').waitFor()
  await page.waitForTimeout(1700)
  await snap('jail')
  await checkpoint('after-battle')
  }
  if(!start.trial||['inspect','scout','repair'].includes(start.trial.phase)){
  await next('trial_caught')
  await next('trial_reprisal')
  await next('trial_rebuild')
  await mine('chapter','mine_accept')
  await mine('town','mine_home')
  await mine('wreck','mine_marker')
  await waitBeat('build')
  await page.waitForTimeout(1350)
  await snap('repair')
  await next('trial_miner')
  }
  if(start.trial?.phase!=='collect'){
  await waitBeat('desk')
  await checkpoint('at-desk')
  await page.waitForSelector('#mine-chapter[data-pos]')
  await snap('desk')
  const desk=page.locator('#mine-chapter')
  const initial=await desk.getAttribute('data-pos')
  await page.touchscreen.tap(100,363)
  await page.waitForTimeout(450)
  assert.equal(await desk.getAttribute('data-pos'),initial,'a tap on the ground must not walk')
  // Real touch drags. Walk sideways to align with the desk but stay outside.
  const cdp=await page.context().newCDPSession(page)
  const touchAt=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:3}]})
  const drag=async(x,y,axis,n)=>{
    await touchAt('touchStart',271,620)
    await touchAt('touchMove',x,y)
    await page.waitForFunction(([axis,n])=>Number(document.querySelector('#mine-chapter')?.dataset.pos?.split(',')[axis])<n,[axis,n],{timeout:8000})
    await touchAt('touchEnd')
  }
  await drag(100,620,0,-1.12)
  await page.waitForTimeout(1350)
  assert.equal(await desk.getAttribute('data-progress'),'0')
  await snap('outside')
  await drag(271,420,1,2.24)
  await page.waitForFunction(()=>Number(document.querySelector('#mine-chapter')?.dataset.progress)>.2)
  await snap('register')
  await waitBeat('hire')
  await page.waitForTimeout(540)
  await snap('hire')
  await page.touchscreen.tap(24,553)
  await waitBeat('card')
  await page.waitForTimeout(450)
  await page.touchscreen.tap(24,553)
  assert.equal((await save()).trial.phase,'recruit')
  await mine('card','ceremony_hire_claim')
  await next('trial_assign')
  await mine('farm','mine_marker')
  await mine('slots','building_service_go')
  await waitBeat('assigned')
  await snap('assigned')
  await page.waitForTimeout(3400)
  await snap('held')
  await page.touchscreen.tap(24,705)
  await page.waitForTimeout(370)
  assert.equal(await desk.getAttribute('data-beat'),'assigned','backdrop cannot close guided dispatch')
  assert.equal((await save()).trial.mineStop,'assigned')
  assert.ok(await page.evaluate(()=>PXUI.node('building_service_go').disabled&&PXUI.node('building_dispatch_close_hand').visible))
  // Restart with exactly the auto-saved state, including the held placement.
  await page.reload()
  await page.waitForSelector('main[data-scene=city]')
  await page.keyboard.press('Space')
  }
  await waitBeat('assigned')
  const before=await save()
  assert.equal(before.trial.done,false)
  await page.waitForTimeout(3000)
  assert.deepEqual(await page.evaluate(()=>[0,1,2,3].map(i=>PXUI.node('building_post_'+i+'_person').visible)),[true,false,false,false])
  await snap('resumed')
  await checkpoint('after-assignment')
  const startHarvest=Date.now()
  await tapPx(page,'building_dispatch_close')
  await waitBeat('produce')
  await snap('waiting')
  await waitBeat('loot')
  console.log('First iron available after close',Date.now()-startHarvest,'ms')
  assert.ok(Date.now()-startHarvest>2400)
  await mine('loot','mine_marker')
  await next('trial_harvest')
  await page.locator('.judgment').waitFor({state:'detached'})
  const paid=await save()
  assert.equal(paid.step,43)
  assert.deepEqual(paid.land.done,[39,40,41,42,43])
  assert.equal(paid.trial.done,true)
  assert.equal(paid.trial.ruling,'escort')
  assert.equal(paid.campaign.levels[0],1)
  assert.deepEqual(paid.campaign.fixed,[0])
  assert.deepEqual(paid.campaign.workers,[0])
  assert.equal(paid.stock.iron-before.stock.iron,1000)
  assert.equal(paid.stock.jade-before.stock.jade,8)
  assert.equal(paid.stock.wood-before.stock.wood,30)
  const finishBeat=async id=>{
    await page.waitForSelector('main[data-talk="'+id+'"]')
    await checkpoint('entered-'+id)
    for(let i=0;i<5;i++){
      const current=await page.locator('main').getAttribute('data-line')
      const same='main[data-talk="'+id+'"][data-line="'+current+'"]'
      try{await page.locator(same).waitFor({state:'detached',timeout:16000})}
      catch{
        await snap('waiting-'+id+'-'+current)
        await page.locator('#story.ready:not([hidden])').waitFor()
        await page.touchscreen.tap(380,700)
        await page.locator(same).waitFor({state:'detached',timeout:5000})
      }
      if(await page.locator('main').getAttribute('data-talk')!==id)break
    }
  }
  await finishBeat('iron')
  await page.waitForSelector('main[data-scene=room][data-quest="44"]')
  assert.notEqual((await save()).dialogue,'east')
  await page.waitForSelector('main[data-scene=room][data-quest="44"]')
  await checkpoint('task44')
  await snap('task44')
  assert.equal((await save()).campaign.opened,0)
  assert.equal(await page.locator('.judgment').count(),0)
  assert.deepEqual(errors,[])
  console.log('Passed court evidence, resume, ruling, mine battle, first harvest and guided in-place expansion')
}catch(e){await browser.contexts()[0]?.pages()[0]?.screenshot({path:folder+'/failure.png'}).catch(()=>{});throw e}finally{await browser.close()}
