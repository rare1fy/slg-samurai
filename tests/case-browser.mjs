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
  const page=await browser.newPage({viewport:{width:432,height:768},hasTouch:true,recordVideo:process.env.CASE_VIDEO?{dir:folder,size:{width:432,height:768}}:undefined})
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
  // Assert the first visible checkpoint independently of the game's resume
  // code. A saved victory with the previous phase's “gifts” still starts at
  // the cart. A saved chapter, speech or held assignment must not rewind.
  const checkpoints={
    scout:['tasks','gifts'],repair:['chapter','rebuildPlan','town','wreck'],
    recruit:['miner','desk','hire','card'],assign:['dispatch','farm','slots'],
    collect:['assigned','produce','loot']
  }
  const route=['return',...checkpoints.scout,'meeting','battle','cart',...checkpoints.repair,
    ...checkpoints.recruit,...checkpoints.assign,...checkpoints.collect]
  const phase=start.trial?.phase,marker=start.trial?.mineStop
  const valid=checkpoints[phase]?.includes(marker)
  const fallback={scout:start.trial?.chapterPaid?'meeting':'return',fight:'battle',repair:'cart',recruit:'desk',assign:'farm',collect:'loot'}
  const resumed=valid?marker:fallback[phase]||'return'
  const pending=beat=>route.indexOf(resumed)<=route.indexOf(beat)
  const desk=page.locator('#mine-chapter')
  const waitBeat=async id=>page.locator('#mine-chapter[data-beat="'+id+'"]').waitFor()
  if(valid||phase==='repair'){
    await desk.waitFor()
    assert.equal(await desk.getAttribute('data-beat'),resumed)
    await page.waitForFunction(()=>window.PXUI&&document.querySelector('#loading')?.hidden)
    await snap(resumed+'-reload')
  }else await page.keyboard.press('Space')
  const observe=async step=>{
    await page.locator('#land-scene[data-step="'+step+'"]').waitFor()
    await page.waitForTimeout(step==='post'?100:1200)
    await snap(step)
    const expected=step==='entry'||step==='post'?'city':step==='pay'?'prison':'field'
    assert.equal(await page.locator('#land-scene').getAttribute('data-place'),expected)
    if(step==='entry'){
     for(const [point,delay] of [['approach',2600],['steps',2450],['gate',2550],['custody',3850],['officer',4280]]){
      await page.waitForTimeout(delay)
      await page.screenshot({path:folder+'/entry-'+point+'.jpg',quality:90})
     }
    }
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
  // A resumed inspection owns the camera immediately without a second quest tap.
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
   const line=async id=>{
    await page.waitForSelector('#land-scene[data-line="'+id+'"][data-ready=yes]')
    await snap(id)
    await tapPx(page,'mine_tap')
   }
   await line('trial_challenge')
   await line('trial_range')
  await observe('range')
  await observe('join')
   await line('trial_shots')
   await line('trial_offer')
   await line('trial_welcome')
   await page.waitForFunction(()=>window.PXUI?.isShown('mine_pledge'))
  await page.waitForTimeout(500)
  await snap('enlist')
   await tapPx(page,'mine_enlist')
  await page.locator('#mine-chapter').waitFor()
  assert.ok((await save()).land.members.includes(170))
  await checkpoint('after-pledge')
  }
  async function mine(beat,key){
    await waitBeat(beat)
    await page.waitForTimeout(450)
    await page.locator('#mine-wipe:not([hidden])').waitFor({state:'hidden'})
    await snap(beat)
    await tapPx(page,key)
  }
  async function next(id){
    await page.locator('#mine-chapter[data-line="'+id+'"][data-ready="yes"]').waitFor()
    await snap(id)
    if(id==='trial_rebuild'){
     const [part,quote,resource,chapter,ret]=await page.evaluate(()=>[document.querySelector('#mine-chapter').dataset.beat,PXUI.node('mine_quote').vars.v,PXUI.isShown('home_profile'),PXUI.isShown('home_defense'),PXUI.isShown('mine_return')])
     const plan=part==='rebuildPlan'
     assert.equal(resource,plan);assert.equal(chapter,plan);assert.equal(ret,false)
     assert.equal(/^(眼下先把铁山|まずは鉄山)/.test(quote),plan)
     if(!plan)assert.doesNotMatch(quote,/铁山|鉄山/)
    }
    const speaker={trial_stand:141,trial_caught:133,trial_reprisal:139,trial_rebuild:141,trial_assign:139,trial_harvest:117}[id]
    if(speaker){
      const heads=await page.locator('#mine-chapter .siege-bubble:visible').evaluateAll(xs=>xs.map(x=>Number(x.dataset.actor)))
      assert.deepEqual(heads,[speaker],id+' must have exactly one on-field speaker')
    }
    await tapPx(page,'mine_tap')
  }
  if(pending('return'))await mine('return','mine_badge')
  if(pending('tasks'))await mine('tasks','mine_accept')
  if(pending('gifts'))await mine('gifts','ceremony_reward_next')
  if(pending('meeting')){
    await page.waitForTimeout(3600)
    await snap('meeting')
    await next('trial_stand')
    await waitBeat('lineup')
    assert.equal(await page.evaluate(()=>PXUI.isShown('mine_field')),false)
    await snap('lineup')
  }
  if(pending('battle')){
    await mine('battle','mine_marker')
    await page.locator('#battle[data-phase=formation]').waitFor()
    assert.equal(await page.locator('.judgment').isVisible(),false)
    for(const action of ['auto','start'])await page.locator('[data-battle='+action+']').tap()
    const finalLine=page.locator('#battle .iron-exchange[data-ready="yes"]')
    await finalLine.waitFor()
    await snap('retreat')
    await finalLine.tap()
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
  if(pending('cart')){
    await next('trial_caught')
    await next('trial_reprisal')
    await next('trial_rebuild')
  }
  if(pending('chapter'))await mine('chapter','mine_accept')
  if(pending('rebuildPlan')){
    await waitBeat('rebuildPlan')
    await checkpoint('rebuild-plan')
    await next('trial_rebuild')
  }
  if(pending('wreck')){
    // The last office line cuts back to the original lot on its own.
    await waitBeat('wreck')
    await page.waitForTimeout(710)
    const siege=(await save()).trial.defenseUntil
    assert.ok(siege>Date.now())
    await checkpoint('chapter-closed')
    assert.ok(await page.evaluate(()=>PXUI.isShown('home_profile')&&PXUI.isShown('home_defense')&&!PXUI.isShown('home_city')))
    await tapPx(page,'home_defense')
    await page.waitForFunction(()=>PXUI.isShown('mine_board'))
    await snap('chapter-reopen')
    await page.waitForTimeout(1050)
    await tapPx(page,'mine_accept')
    await page.waitForFunction(()=>PXUI.isShown('home_defense'))
    assert.equal((await save()).trial.defenseUntil,siege)
    await mine('wreck','mine_marker')
    await waitBeat('build')
    await page.waitForTimeout(1350)
    await snap('repair')
  }
  if(pending('miner'))await next('trial_miner')
  if(pending('desk')){
    await waitBeat('desk')
    await checkpoint('at-desk')
    await page.waitForSelector('#mine-chapter[data-pos]')
    await snap('desk')
    assert.equal((await save()).campaign.levels[0],1)
    assert.ok(!(await save()).campaign.workers.includes(0))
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
    await drag(100,620,0,-4)
    await page.waitForTimeout(1350)
    assert.equal(await desk.getAttribute('data-progress'),'0')
    await snap('outside')
    await drag(271,420,1,16.99)
    await page.waitForFunction(()=>Number(document.querySelector('#mine-chapter')?.dataset.progress)>.2)
    await snap('register')
  }
  if(pending('hire')){
    await waitBeat('hire')
    await page.waitForTimeout(540)
    await snap('hire')
    await page.touchscreen.tap(24,553)
  }
  if(pending('card')){
    await waitBeat('card')
    await page.waitForTimeout(450)
    await page.touchscreen.tap(24,553)
    assert.equal((await save()).trial.phase,'recruit')
    await mine('card','ceremony_hire_claim')
  }
  if(pending('dispatch'))await next('trial_assign')
  if(pending('farm'))await mine('farm','mine_marker')
  if(pending('slots')){
    await mine('slots','building_service_go')
    await waitBeat('assigned')
    await snap('assigned')
    assert.ok((await save()).campaign.workers.includes(0))
    await page.waitForTimeout(3400)
    await snap('held')
    await page.touchscreen.tap(24,705)
    await page.waitForTimeout(370)
    assert.equal(await desk.getAttribute('data-beat'),'assigned','backdrop cannot close guided dispatch')
    assert.equal((await save()).trial.mineStop,'assigned')
    assert.ok(await page.evaluate(()=>PXUI.node('building_service_go').disabled&&PXUI.node('building_dispatch_close_hand').visible))
    // Restart with exactly the auto-saved state, including the held placement.
    await page.reload()
  }
  const before=await save()
  assert.equal(before.trial.done,false)
  if(pending('assigned')){
    // A held placement resumes automatically, without a keyboard shortcut.
    await waitBeat('assigned')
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
  }else if(resumed==='produce')await waitBeat('loot')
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
      await page.locator(same).waitFor({state:'detached',timeout:30000})
      if(await page.locator('main').getAttribute('data-talk')!==id)break
    }
  }
  await finishBeat('iron')
  await page.waitForSelector('main[data-scene=room][data-quest="44"]')
  await page.waitForSelector('main[data-scene=room][data-quest="44"][data-talk=east][data-line="0"]')
  assert.equal((await save()).dialogue,'east')
  await checkpoint('task44')
  await snap('task44')
  assert.equal((await save()).campaign.opened,0)
  assert.equal(await page.locator('.judgment').count(),0)
  assert.deepEqual(errors,[])
  console.log('Passed',process.env.CASE_SAVE?'resume from '+resumed:'court evidence, ruling and mine battle','through first harvest and task 44')
}catch(e){await browser.contexts()[0]?.pages()[0]?.screenshot({path:folder+'/failure.png'}).catch(()=>{});throw e}finally{await browser.contexts()[0]?.close();await browser.close()}
