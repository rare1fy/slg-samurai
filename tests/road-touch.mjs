import {enemyCard} from './touch-px.mjs'
// Independent road rehearsal entrances. Input only through the rendered controls.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {battleSlot} from '../src/saves.ts'
import {pxScreen,tapPx,touchPoint} from './touch-px.mjs'

const out=process.env.REPORT_CAPTURE||'.local/qa-road-panels'
const file=process.env.SAMURAI_ROAD_HTML||'dist/城外试玩.html'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
mkdirSync(out,{recursive:true})
async function play(key){
 const page=await browser.newPage({viewport:key==='squad'?{width:390,height:844}:{width:405,height:720},hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.setDefaultTimeout(35000)
 const cdp=await page.context().newCDPSession(page)
 const screen=k=>pxScreen(page,'road_'+k)
 const tap=k=>tapPx(page,k)
 const army=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),battleSlot())
 const shot=async k=>{
  await page.waitForTimeout(430)
  await page.screenshot({path:out+'/'+(key==='road'?'guide':'squad')+'-'+k+'.png'})
 }
 const hold=async()=>{
  const {x,y}=await touchPoint(page,'road_profile_go')
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]})
 }
 const release=type=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[]})
 try{
  await page.goto(pathToFileURL(file).href+'?intro=off&pxinspect=1#'+key,{timeout:120000})
  if(key==='squad'){
   await screen('team')
   await shot('team')
   await tap('pick3');await screen('profile')
   await shot('member')
   const r=await army()
   await hold()
   await release('touchCancel')
   await page.waitForTimeout(730)
   const after=await army()
   assert.equal(after.levels[3],r.levels[3]+1)
   assert.equal(after.levels[4],r.levels[4])
   assert.equal(after.experience,r.experience-175)
   await page.keyboard.press('Escape')
   await screen('team')
   await tap('road_team_inn');await screen('house')
   await shot('inn')
   await tap('road_house_draw');await screen('card')
   await shot('sealed')
   const sealed=await army()
   assert.deepEqual(sealed.road.invitation,{id:4,amount:10,seen:false})
   assert.deepEqual(sealed.road.shards,{3:12,4:10})
   await tap('road_card_back')
   await pxScreen(page,'road_card',false)
   await tap('英雄')
   await screen('team')
   await tap('road_team_inn')
   await screen('card')
   await page.waitForTimeout(1700)
   assert.equal(await page.evaluate(()=>PXUI.node('road_card_face').visible),false)
   assert.deepEqual(await army(),sealed)
   await shot('reopened')
   await tap('road_card_flip')
   await shot('revealed')
   sealed.road.invitation.seen=true
   assert.deepEqual(await army(),sealed)
   await page.keyboard.press('Escape')
   await pxScreen(page,'road_card',false)
   console.log('PASS squad touchcancel, back, reopen preserved sealed card, exactly one charge.')
  }else{
   const marker=page.locator('#markers [data-act="pt-0"]').first()
   await marker.waitFor({timeout:120000})
   await page.waitForTimeout(2100)
   await shot('start')
   await marker.tap()
   await enemyCard(page).waitFor()
   await shot('preview')
   const rewards=prefix=>page.evaluate(prefix=>Array.from({length:10},(_,i)=>{
    const card=prefix==='road_target_drop',k=prefix+i,node=s=>PXUI.node(k+s)
    if(node('').visible)return [node(card?'_art':'_icon').src,node(card?'_count':'_qty').vars[card?'v':'value']]
   }).filter(Boolean),prefix)
   const preview=await page.evaluate(()=>PXUI.isShown('road_target'))?await rewards('road_target_drop'):null
   if(preview){
    assert.deepEqual(preview.map(([,v])=>v),['648','180','70','70','6','6','300'])
    await tap('road_target_drop1')
    await pxScreen(page,'shared_prize')
    assert.equal(await page.evaluate(()=>PXUI.node('prize_title').vars.v),'铜钱 × 180')
    await shot('preview-coin')
    await page.touchscreen.tap(20,100)
    await pxScreen(page,'shared_prize',false)
    await screen('target')
   }
   await enemyCard(page).tap()
   await screen('deploy')
   await shot('formation-locked')
   assert.equal(await page.evaluate(()=>PXUI.node('road_deploy_start').ov.act),'')
   assert.equal(await page.evaluate(()=>PXUI.node('road_deploy_guide').visible),true)
   await tap('road_deploy_start')
   await page.keyboard.press('Escape')
   await screen('deploy')
   await tap('train-3')
   await screen('profile')
   await shot('begin')
   assert.equal(await page.evaluate(()=>PXUI.node('road_profile_hand').visible),true)
   await page.keyboard.press('Escape')
   await screen('profile')
   await tap('road_profile_tab1')
   await tap('road_profile_next')
   assert.equal(await page.evaluate(()=>PXUI.node('road_profile_attributes').visible),true)
   await hold()
   await page.waitForFunction(()=>PXUI.node('road_profile_level').vars.value==='Lv.5')
   await page.waitForTimeout(850)
   await release('touchEnd')
   await shot('ready')
   assert.equal(await page.evaluate(()=>PXUI.node('road_profile_done_hand').visible),true)
   const r=await army()
   assert.equal(r.levels[3],5)
   assert.equal(r.road.aya,1)
   assert.equal(r.experience,5800)
   await tap('road_profile_back')
   await touchPoint(page,'start')
   await shot('trained')
   assert.equal(await page.evaluate(()=>PXUI.node('road_deploy_guide').visible),false)
   assert.equal(await page.evaluate(()=>PXUI.node('road_deploy_exit').visible),true)
   await tap('train-3')
   await screen('profile')
   await hold()
   await screen('tip')
   await page.waitForTimeout(850)
   await release('touchEnd')
   assert.equal((await army()).levels[3],10)
   await shot('unlocked')
   await page.touchscreen.tap(208,552)
   await screen('tip')
   await tap('road_tip_ok')
   await pxScreen(page,'road_tip',false)
   await shot('cap')
   await tap('road_profile_back')
   await pxScreen(page,'road_profile',false)
   await touchPoint(page,'start')
   assert.equal(await page.evaluate(()=>PXUI.node('road_deploy_guide').visible),false)
   await shot('formation')
   await tap('filter-front')
   await shot('front')
   await tap('filter-back')
   await shot('back')
   await tap('filter-all')
   await tap('buff')
   await shot('bonus')
   assert.equal(await page.evaluate(()=>PXUI.node('road_deploy_summary').visible),true)
   const prior=(await army()).road.slots
   await page.touchscreen.tap(280,669)
   assert.equal(await page.evaluate(()=>PXUI.node('road_deploy_summary').visible),false)
   assert.deepEqual((await army()).road.slots,prior)
   await screen('deploy')
   const drag=async(a,b,cancel=false)=>{
    const start=await touchPoint(page,a),end=await touchPoint(page,b)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:start.x,y:start.y,id:1}]})
    for(let i=1;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{
     x:start.x+(end.x-start.x)*i/6,y:start.y+(end.y-start.y)*i/6,id:1
    }]})
    if(cancel)await shot('drag')
    await release(cancel?'touchCancel':'touchEnd')
    if(!cancel&&a==='slot-2'){
     await page.waitForTimeout(80)
     await page.screenshot({path:out+'/guide-landed.png'})
    }
    await page.waitForTimeout(240)
   }
   const before=(await army()).road.slots
   assert.deepEqual(before,[3,-1,170,-1,-1])
   await drag('slot-0','slot-1',true)
   assert.deepEqual((await army()).road.slots,before)
   await drag('slot-0','slot-1')
   assert.deepEqual((await army()).road.slots,[-1,3,170,-1,-1])
   await shot('moved')
   await drag('hero-3','slot-0')
   assert.deepEqual((await army()).road.slots,before)
   await tap('slot-0');await tap('slot-1')
   assert.deepEqual((await army()).road.slots,[-1,3,170,-1,-1])
   await tap('slot-1');await tap('slot-0')
   await drag('slot-2','slot-3')
   const moved=(await army()).road.slots
   assert.deepEqual(moved,[3,-1,-1,170,-1])
   await tap('exit')
   await page.locator('#battle').waitFor({state:'detached'})
   await marker.tap()
   await enemyCard(page).tap()
   await screen('deploy')
   await shot('reopened')
   assert.deepEqual((await army()).road.slots,moved)
   await tap('start')
   await screen('action')
   await page.waitForFunction(()=>parseFloat(document.querySelector('.bt-time')?.textContent)>=.6)
   await shot('battle')
   assert.equal(await page.evaluate(()=>PXUI.node('road_action_speed').vars.value),'1 ×')
   if(preview){
    await pxScreen(page,'ceremony_win')
    await page.waitForFunction(()=>PXUI.node('ceremony_win_next').visible)
    await shot('result')
    const report=await rewards('ceremony_win_prize_')
    assert.deepEqual(report,preview)
    console.log('PASS 1-1 same rewards from target card to ledger',report)
   }
   console.log('PASS formation lock, filters, buff, drag cancellation, drag swap and tap moves, exit and re-open, 1× HUD.')
   console.log('PASS lesson lock, hold until Lv.5, no overspend, manual Lv.10 unlock confirmation, return to formation.')
  }
  assert.deepEqual(errors,[])
 }catch(error){
  await shot('error')
  console.error(await page.evaluate(()=>[window.samuraiInspect?.screens,document.querySelector('main')?.dataset,document.body.innerText.slice(-240)]))
  throw error
 }finally{await page.close()}
}
try{
 for(const key of process.argv.length>2?process.argv.slice(2):['squad','road'])await play(key)
}finally{await browser.close()}
