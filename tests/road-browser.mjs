import {autoSlot} from '../src/saves.ts'
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const root='.local/road-review'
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
const info=()=>page.evaluate(()=>[document.querySelector('main')?.dataset.quest,window.samuraiInspect?.page,document.querySelector('#first-tavern')?.dataset.step,[...document.querySelectorAll('#markers [data-act]')].map(k=>k.dataset.act).slice(-12)])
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
 await page.goto(pathToFileURL('dist/城外试玩.html').href+'?intro=off&pxinspect=1#'+key)
 await page.waitForFunction(()=>window.samuraiInspect&&document.querySelector('main')?.dataset.scene)
 await pause(1450)
 await shot(key)
}
const tap=async s=>{await page.locator(s).first().tap({timeout:7800});await pause(390)}
const pin=key=>tap('#markers [data-act="'+key+'"]')
const tv=key=>tap('[data-tavern-action="'+key+'"]')
const bt=key=>tap('[data-battle="'+key+'"]')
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
   await tap('[data-house="pick4"]');await shot('member')
   await tap('[data-house="back"]');await tap('[data-house="back"]')
  }
  if(key==='camp'){
   await tap('[data-collect]');await shot('campCollect')
   await page.locator('#camp-income').waitFor({state:'detached',timeout:5000})
  }
  if(key==='fair'){
   const fair=k=>tap('[data-fair="'+k+'"]')
   await fair('pick0');await shot('fairOpen');await fair('play0')
   await tap('[data-land-action="pause"]');await shot('pausedFair')
   await tap('[data-land-action="pause"]')
   await page.waitForFunction(()=>{
    const el=document.querySelector('#land-scene[data-ready=true]')
    if(!el)return false
    el.querySelector('[data-land-action=throw]').click()
    return true
   })
   await pause(490);await shot('firstCow')
   const result=page.locator('#horse-fair[data-mode=result]')
   await result.waitFor({timeout:43000})
   await shot('cowPoints')
   assert.match(await result.innerText(),/套中 1 头/)
   await fair('main');await fair('exchange');await fair('claim');await shot('cashIn')
  }
  if(key==='blockade'){
   await page.keyboard.press('Escape')
   await pause(2600);await shot('convoy')
   await pin('pt-11');await pause(720);await shot('convoyCard')
   await tap('.encounter button')
   await page.locator('[data-battle=start]').waitFor({timeout:20000})
   await shot('formation3');await bt('start');await pause(1560);await shot('convoyAttack')
   await page.locator('#battle[data-phase=lost]').waitFor({timeout:30000})
   await shot('convoyLoss')
   await ui('ceremony_loss_recruit');await shot('recruit3')
   const house=k=>tap('[data-house="'+k+'"]')
   assert.equal(await page.locator('[data-house=flip]').count(),0)
   for(let i=0;i<5;i++){await house('draw');if(!i)await shot('sealed');await house('flip')}await shot('drop')
   await house('team');await shot('team3');await house('pick4');await house('t1')
   await shot('fragments')
   for(let i=0;i<6;i++)await house('rank')
   await shot('promoted');await house('ok');await house('t2')
   await house('skill');await shot('ability')
   await house('back');await house('back');await shot('unchanged')
   assert.equal((await info())[0],'118')
  }
  if(key==='trial'){
   await tap('.wb-trial');await pause(840);await shot('hearing')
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
   const throwBtn=page.locator('[data-land-action="throw"]')
   await throwBtn.waitFor({timeout:16000});await throwBtn.tap();await pause(400);await shot('chasing')
   await page.evaluate(()=>{const auto=setInterval(()=>{
    const l=document.querySelector('#land-scene')
    if(l?.dataset.step!=='swing'){clearInterval(auto);return}
    if(l.dataset.ready==='true')l.querySelector('[data-land-action="throw"]').click()
   },120)})
   await pause(9860);await shot('bridge')
   await pause(14000);await shot('chaseEnd')
   await throwBtn.waitFor({state:'hidden',timeout:26000})
   await pause(3400);await shot('returnAfterChase')
  }
  if(key==='trial'||key==='drill'||key==='blockade'){await pause(2200);await shot(key+'In')}
  if(key==='pasture'){await pin('b-13');await shot('campSheet');await page.touchscreen.tap(200,490);await shot('campAfter');await page.touchscreen.tap(46,207);await pause(2150);await shot('herd');await pause(5650);await shot('herdEnd')}
  if(key==='road'){
   await pin('pt-3');await pause(650);await shot('pick')
   await page.touchscreen.tap(204,531);await pause(310)
   await pin('pt-0');await pause(740)
   const buttons=page.locator('button:visible').filter({hasText:/迎战|出阵|出战|攻击|进攻|进军/})
   await buttons.first().tap({timeout:8000})
   await page.locator('[data-battle="train-3"]').first().waitFor({timeout:17000})
   await shot('roadTeam')
   await bt('train-3');await shot('training')
   for(let k=0;k<4;k++)await tap('.rc-up')
   await shot('upgraded')
   await tap('.rc-dismiss');await bt('start');await pause(2200);await shot('battle')
  }
  if(key==='inn'){
   await pin('修建-21');await shot('work');await pause(5100)
   await shot('staff');await pin('staff-21');await tv('dispatch');await shot('ready');await tv('close')
   await pause(1100);await pin('令');await shot('menu');await ui('酒馆')
   await tv('free');await tv('flip');await pause(590);await shot('revealed')
   await tv('recruit');await tv('close');await tv('close');await shot('next')
  }
  if(key==='flag'){
   await pin('插旗');await shot('flagging');await pause(4750);await shot('newArea')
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
