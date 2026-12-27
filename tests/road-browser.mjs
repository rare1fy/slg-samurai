import {enemyCard,pxScreen,tapPx} from './touch-px.mjs'
import {autoSlot} from '../src/saves.ts'
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const root=process.env.ROAD_CAPTURE||'.local/road-review'
mkdirSync(root,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:405,height:720},hasTouch:true})
const live=()=>page.evaluate(()=>({...document.querySelector('main').dataset}))
async function walk(axis,target){
 const from=Number((await live()).position.split(',')[axis])
 if(Math.abs(from-target)<.45)return
 const dir=Math.sign(target-from)
 const key=(axis?['ArrowUp','ArrowDown']:['ArrowLeft','ArrowRight'])[Number(dir>0)]
 await page.keyboard.down(key)
 try{
  await page.waitForFunction(([axis,target,dir])=>{
   const at=Number(document.querySelector('main').dataset.position.split(',')[axis])
   return (target-at)*dir<.43
  },[axis,target,dir],{timeout:12000})
 }finally{await page.keyboard.up(key)}
}

const errors=[]
if(process.env.DEBUG_ROAD){
 page.on('console',m=>{if(m.text().startsWith('trace'))console.log(m.text())})
 await page.addInitScript(()=>{
  const oldRemove=Element.prototype.remove
  Element.prototype.remove=function(){if(this.className==='encounter-layer')console.log('trace remove',new Error().stack?.slice(0,820));return oldRemove.call(this)}
  for(const event of ['pointerdown','pointerup','click'])document.addEventListener(event,e=>console.log('trace '+[event,e.target?.getAttribute?.('data-act'),e.target?.className?.baseVal||e.target?.className,e.clientX,e.clientY,e.detail,window.samuraiInspect?.page]),true)
  window.addEventListener('DOMContentLoaded',()=>new MutationObserver(list=>{for(const l of list)for(const n of [...l.addedNodes,...l.removedNodes])if(n.className==='encounter-layer')console.log('trace sheet '+n.isConnected)}).observe(document.body,{childList:true,subtree:true}))
 })
}
page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,700))})
const pause=ms=>page.waitForTimeout(ms)
const info=()=>page.evaluate(()=>[document.querySelector('main')?.dataset.quest,window.samuraiInspect?.page,window.samuraiInspect?.active,[...document.querySelectorAll('#markers [data-act]')].map(k=>k.dataset.act).slice(-12)])
const shot=async name=>{await pause(450);console.log(name,await info());await page.screenshot({path:root+'/'+name+'.jpg',quality:90})}
const ui=async name=>{
 const xy=await page.evaluate(name=>{
  const c=document.querySelector('#pxui'),b=c.getBoundingClientRect()
  const row=PXUI._ed.hits().find(({sid,rect:r})=>(sid===name||PXUI.node(sid)._get('act')===name)&&PXUI.hitTest(r.x+r.w/2,r.y+r.h/2)===sid)
  if(!row)return null
  const r=row.rect
  return [b.x+2*(r.x+r.w/2)*b.width/c.width,b.y+2*(r.y+r.h/2)*b.height/c.height]
 },name)
 if(!xy)throw Error('未找到 '+name)
 await page.touchscreen.tap(...xy)
 await pause(400)
}
async function open(key){
 await page.goto('about:blank')
 await page.goto(pathToFileURL(process.env.SAMURAI_ROAD_HTML||'dist/城外试玩.html').href+'?intro=off&pxinspect=1#'+key)
 await page.waitForFunction(()=>window.samuraiInspect&&document.querySelector('main')?.dataset.scene)
 await pause(1450)
 await shot(key)
}
const tap=async s=>{await page.locator(s).first().tap({timeout:7800});await pause(390)}
const pin=key=>tap('#markers [data-act="'+key+'"]')
const tv=key=>ui('inn-'+key)
const bt=ui
try{
 for(const key of process.argv.slice(2)){
  await open(key)
  if(key==='patrol'){
   assert.equal(await page.locator('.bd-patrol').count(),9)
   await tap('.bd-patrol');await shot('patrolLocked')
   assert.equal(await page.locator('.bd-route:visible').count(),0)
   await tap('.bd-table .bd-close')
   assert.equal((await info())[0],'118')
  }
  if(key==='squad'){
   await ui('pick3');await shot('member')
   await ui('road_profile_back');await ui('road_team_back')
  }
  if(key==='camp'){
   await tap('[data-collect]');await shot('campCollect')
   await page.locator('#camp-income').waitFor({state:'detached',timeout:5000})
  }
  if(key==='fair'){
   const fair=k=>ui('fair-'+k)
   await fair('pick0');await shot('fairOpen');await fair('play0')
   await pxScreen(page,'fair_chase')
   await tapPx(page,'chase_pause');await shot('pausedFair')
   await tapPx(page,'chase_pause')
   await page.waitForSelector('#land-scene[data-ready=true]')
   await tapPx(page,'chase_throw')
   await pause(490);await shot('firstTarget')
   const result=page.locator('#horse-fair[data-mode=result]')
   await result.waitFor({timeout:43000})
   await shot('archeryPoints')
   assert.match(await page.evaluate(()=>PXUI.node('fair_result_message').vars.v),/命中 1 靶/)
   await fair('main');await fair('exchange');await fair('claim');await shot('cashIn')
  }
  if(key==='blockade'){
   await page.keyboard.press('Escape')
   await pause(2600);await shot('convoy')
   await pin('pt-11');await pause(720);await shot('convoyCard')
   await enemyCard(page).tap()
   await page.waitForFunction(()=>PXUI.isShown('road_deploy'),null,{timeout:20000})
   await shot('formation3');await bt('start');await pause(1560);await shot('convoyAttack')
   await page.locator('#battle[data-phase=lost]').waitFor({timeout:30000})
   await shot('convoyLoss')
   await ui('ceremony_loss_recruit');await shot('recruit3')
   assert.ok(await page.evaluate(()=>PXUI.isShown('road_house')&&!PXUI.isShown('road_card')))
   for(let i=0;i<5;i++){await ui(i?'road_card_draw':'road_house_draw');if(!i)await shot('sealed');await ui('road_card_flip')}await shot('drop')
   await ui('road_card_team');await shot('team3');await ui('pick3');await ui('road_profile_tab1')
   await shot('fragments')
   for(let i=0;i<6;i++)await ui('road_profile_go')
   await shot('promoted');await ui('road_tip_ok');await ui('road_profile_tab2')
   await ui('road_profile_go');await shot('ability')
   await ui('road_profile_back');await ui('road_team_back');await shot('unchanged')
   assert.equal((await info())[0],'118')
  }
  if(key==='trial'){
   await pxScreen(page,'warrant_board')
   await tapPx(page,'warrant_trial')
   await pxScreen(page,'warrant_board',false)
   await page.locator('#land-scene[data-step=hearing]').waitFor()
   await pause(840);await shot('hearing')
   const desk=page.locator('#inspection[data-mode=unroll]')
   await desk.waitFor({timeout:16000});await shot('scroll')
   const m=page.mouse
   const slide=async(x,y,u,v)=>{await m.move(x,y);await m.down();await m.move(u,v,{steps:8});await m.up()}
   await slide(199,511,199,191);await shot('unfold');await m.click(201,484)
   await pause(1650);await shot('witness')
   await page.locator('#inspection[data-mode=compare]').waitFor({timeout:16000})
   await shot('prints')
   for(const y of [298,337,370])await slide(213,y,329,y)
   await shot('proof')
   await page.locator('#wolf-office').waitFor({timeout:23000});await shot('office')
  }
  if(key==='ranch'){
   await page.locator('#land-scene').waitFor({timeout:8000})
   console.log('land',await page.locator('#land-scene').getAttribute('data-step'))
   await shot('rioters')
   await page.waitForFunction(()=>PXUI.isShown('fair_chase'),null,{timeout:48000})
   await tapPx(page,'chase_throw');await pause(400);await shot('chasing')
   const start=Date.now()
   let bridge=false,end=false
   while(Date.now()-start<29300){
    if(await page.locator('#land-scene[data-ready=true]').count())await tapPx(page,'chase_throw')
    if(!bridge&&Date.now()-start>9800){bridge=true;await shot('bridge')}
    if(!end&&Date.now()-start>24000){end=true;await shot('chaseEnd')}
    await pause(140)
   }
   await pxScreen(page,'fair_chase',false)
   await pause(3400);await shot('returnAfterChase')
  }
  if(key==='trial'||key==='drill'||key==='blockade'){await pause(2200);await shot(key+'In')}
  if(key==='pasture'){
   await pin('b-13');await pxScreen(page,'building_service');await shot('campSheet')
   await ui('building_service_go');await pause(470);await shot('campAfter')
   await page.touchscreen.tap(46,74);await pause(450)
   assert.ok(await page.evaluate(()=>PXUI.isShown('building_service')))
   await ui('building_dispatch_close');await pxScreen(page,'building_service',false)
   await pause(1820);await shot('herd');await pause(2220);await shot('tether');await pause(2080);await shot('herdEnd')
  }
  if(key==='road'){
   const card=enemyCard(page)
   await pin('pt-3');await card.waitFor();await shot('pick')
   await page.touchscreen.tap(204,531);await pause(310)
   await pxScreen(page,'road_target',false)
   await pin('pt-0');await pause(740)
   await card.tap()
   await page.waitForFunction(()=>PXUI.isShown('road_deploy'),null,{timeout:17000})
   await shot('roadTeam')
   await bt('train-3');await shot('training')
   for(let k=0;k<4;k++)await ui('road_profile_go')
   await shot('upgraded')
   await ui('road_profile_back');await bt('start');await pause(2200);await shot('battle')
  }
  if(key==='inn'){
   await pin('修建-21');await shot('work');await pause(5100)
   await shot('staff');await pin('staff-21');await tv('dispatch');await shot('ready');await tv('close')
   await pause(1100);await pin('令');await shot('menu');await ui('酒馆')
   await tv('free');await tv('flip');await pause(590);await shot('revealed')
   await tv('recruit');await tv('close');await tv('close');await shot('next')
  }
  if(key==='flag'){
   await page.locator('#markers [data-act="插旗"]').first().waitFor()
   await pin('插旗');await shot('flagging');await pause(4750);await shot('green')
   assert.equal(await page.evaluate(()=>PXUI.node('home_quest_text').vars.v),'探索第 6 关')
   assert.equal((await live()).talk,'')
   await tapPx(page,'home_quest_action')
   await shot('crossing')
   await page.waitForFunction(()=>document.querySelector('main').dataset.quest==='100',null,{timeout:35000})
   await shot('newArea')
   for(const id of [5,6,7])assert.ok((await info())[3].includes('pt-'+id))
  }
  if(key==='expand'||key==='clinic'){await pin('令');await pause(2800);await shot(key+'Entry')}
  if(key==='expand'){
   const waitID=id=>page.waitForFunction(q=>document.querySelector('main').dataset.quest===q,String(id),{timeout:15000})
   await walk(0,17.75);await waitID(94);await shot('aisle')
   await walk(0,19.52)
   for(const i of [0,2,1]){
    const cursor=(await live()).cursor
    await walk(1,-14.11-4*i)
    await page.waitForFunction(v=>document.querySelector('main').dataset.cursor!==v,cursor,{timeout:12500})
    await shot('cell'+i)
   }
   await waitID(95)
   await pause(2300)
   const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),autoSlot(false))
   assert.deepEqual(saved.land.annexCells,[0,2,1])
   assert.equal(saved.cells,12)
  }
 }
 assert.deepEqual(errors,[])
} catch(e){await shot('error');throw e} finally{await browser.close()}
