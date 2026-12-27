// Resume the real inventory, roster, and story position exported by case-browser.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {beats} from '../src/land.ts'
import {tapPx,pxScreen} from './touch-px.mjs'
import {walkPosts} from './move.mjs'
const folder=process.env.ANNEX_CAPTURE||'.local/qa-annex'
const snapshot=JSON.parse(readFileSync(process.env.ANNEX_SAVE||'.local/qa-mine/task44.json','utf8'))
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
const page=await browser.newPage({viewport:{width:390,height:740},hasTouch:true})
if(process.env.TRACE_DIALOG)await (await import('./readout.mjs')).recordHandoffs(page)
const key='akamatsu-story-v2',errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
page.setDefaultTimeout(65000)
const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
const view=()=>page.evaluate(()=>({...document.querySelector('main').dataset,page:samuraiInspect.page,panels:samuraiInspect.screens,
 markers:[...document.querySelectorAll('#markers [data-act]')].map(n=>n.dataset.act)}))
async function record(name){
 const data=await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]).filter(([,v])=>v)),[key,'akamatsu-battle-story-v1'])
 writeFileSync(folder+'/'+name+'.json',JSON.stringify(data))
}
async function snap(name){
 const screen=await view()
 console.log(new Date().toISOString(),name,screen.quest,screen.cursor,screen.scene,screen.position,screen.talk,screen.page,screen.markers?.slice(-6))
 await page.screenshot({path:folder+'/'+name+'.jpg',quality:91})
}
async function axis(n,goal){
 const read=async()=>Number((await view()).position.split(',')[n])
 const delta=goal-await read()
 if(Math.abs(delta)<.33)return
 const sign=Math.sign(delta),code=n?(sign===1?'s':'w'):(sign===1?'d':'a')
 await page.keyboard.down(code)
 try{
  await page.waitForFunction(([axis,goal,sign])=>{
   const pos=document.querySelector('main').dataset.position
   return sign*(goal-Number(pos.split(',')[axis]))<=.25
  },[n,goal,sign],{timeout:11000})
 }finally{await page.keyboard.up(code)}
}
async function walkToWall(at){
 const client=await page.context().newCDPSession(page)
 const point=(x,y)=>({x,y,radiusX:4,radiusY:4,force:1,id:5})
 const send=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
 const [x,z]=(await view()).position.split(',').map(Number)
 const dx=at[0]-x,dz=at[1]-z,d=Math.hypot(dx,dz)
 if(d>.45){
  const before=(await save()).stock.iron
  await send('touchStart',point(129,451))
  try{
   await send('touchMove',point(129+dx*115/d,451+dz*115/d))
   await page.waitForFunction(([x,z])=>{
    const [u,v]=document.querySelector('main').dataset.position.split(',').map(Number)
    return Math.hypot(x-u,z-v)<.41
   },at,{timeout:6000})
   await snap('held-wall')
   assert.equal((await save()).stock.iron,before,'must release before paying iron')
  }finally{await send('touchEnd');await client.detach()}
 }
}
const waitStep=q=>page.locator('main[data-quest="'+q+'"]').waitFor()
const mark=async id=>page.locator('#markers [data-act="'+id+'"]').first().tap()
const ready=async()=>page.locator('main[data-phase="play"][data-talk=""]').waitFor()
const scene=async id=>page.locator('main[data-scene="'+id+'"]').waitFor()
const next=async old=>page.waitForFunction(n=>Number(document.querySelector('main').dataset.cursor)>n,old)
try{
 await page.addInitScript(s=>{
  if(!sessionStorage.getItem('restored')){
   sessionStorage.setItem('restored','1')
   for(const [k,v] of Object.entries(s))localStorage.setItem(k,v)
  }
 },snapshot)
 await page.goto(pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off&pxinspect=1',{timeout:120000})
 const start=JSON.parse(snapshot[key])
 await page.waitForSelector('main[data-step="'+start.step+'"]')
 await snap('start')
 let v=await view()
 for(let guard=0;guard<8&&+v.quest>=44&&+v.quest<=48;guard++){
  const cursor=+v.cursor,b=beats[cursor]
  if(b.id===44&&!start.seen.includes('plot44')&&!start.seen.includes('east')){
   for(let line=start.dialogue==='east'?start.line:0;line<2;line++){
    await page.locator('main[data-scene=room][data-talk=east][data-line="'+line+'"]').waitFor()
    await page.locator('#story.ready:not([hidden])').waitFor()
    await snap('pen-'+line)
    if(!line){
     await page.waitForTimeout(1450)
     await snap('pen-moving')
     await record('pen')
    }
   }
  }
  await ready()
  if(b.id===44)await page.waitForTimeout(500)
  await snap('before-'+cursor)
  await record('before-'+cursor)
  const [x,z]=b.at
  if(b.id===44)await walkToWall(b.at)
  else{
   await axis(0,x)
   await axis(1,z)
  }
  await snap('standing-'+cursor)
  await next(cursor)
  await page.waitForTimeout(550)
  await snap('complete-'+cursor)
  if(b.id===44){
   const s=await save()
   assert.equal(s.stock.iron,start.stock.iron-500)
   assert.ok(s.seen.includes('east')||s.seen.includes('plot44'))
  }
  v=await view()
 }
 if(+v.quest<=51){
  await waitStep(+v.quest)
  await scene('city')
  await record('stores')
  for(const [index,i] of [4,5,3].entries()){
   if(+v.quest>49+index)continue
   await waitStep(49+index)
   await ready()
   await page.waitForTimeout(1000)
   await snap('hammer-'+i)
   await mark('修建-'+i)
   await page.waitForTimeout(1250)
   await snap('construction-'+i)
   assert.ok((await save()).campaign.ready.includes(i))
   await waitStep(50+index)
  }
 }
 if(+(await view()).quest===52){
  await scene('city')
  await ready()
  await page.waitForTimeout(1200)
  await snap('office')
  await mark('令')
  await scene('prison')
  await page.waitForTimeout(1050)
  await snap('arrival')
  const step=+(await view()).step
  await Promise.all([walkPosts(page,step), (async()=>{
   await pxScreen(page,'ceremony_hire')
   for(let k=0;k<4;k++){
    await page.waitForFunction(k=>samuraiInspect.page===(k?'库管-'+(k-1):'招工'),k)
    await page.waitForTimeout(550)
    await snap('receipt-'+k)
    const hire=await page.evaluate(()=>({
     occupants:Array.from({length:4},(_,i)=>PXUI.node('ceremony_hire_worker_'+i).visible),
     active:PXUI.node('ceremony_hire_contract').visible,
     description:PXUI.node('ceremony_hire_contract_bonus').vars?.value
    }))
    assert.equal(hire.active,k>0)
    if(!k)assert.deepEqual(hire.occupants,[true,true,true,false])
    else assert.equal(hire.description,['木材保护 +1.3%','铁砂保护 +1.3%','稻米保护 +2.5%'][k-1])
    if(k===2){
     await page.reload()
     await pxScreen(page,'ceremony_hire')
     assert.equal((await view()).page,'库管-1')
     await page.waitForTimeout(1050)
     await snap('receipt-reloaded')
    }
    await tapPx(page,'ceremony_hire_claim')
   }
  })()])
  await waitStep(53)
  await page.waitForSelector('main[data-talk="sendKeepers"]')
  await snap('after-hire')
  await record('after-hire')
 }
 if((await view()).scene==='prison'&&+(await view()).quest===53){
  await ready()
  await page.waitForTimeout(1200)
  assert.equal((await view()).scene,'prison')
  await snap('return')
  await tapPx(page,'city')
 }
 await scene('city')
 await record('placements')
 for(const [index,i] of [4,5,3].entries()){
  if(+(await view()).quest>53+index)continue
  await waitStep(53+index)
  await ready()
  await page.waitForTimeout(1400)
  await snap('assign-marker-'+i)
  await mark('staff-'+i)
  await pxScreen(page,'building_service')
  await snap('empty-'+i)
  await tapPx(page,'building_service_go')
  await waitStep(54+index)
  await snap('disable-'+i)
  await page.waitForTimeout(1560)
  await snap('placed-'+i)
  assert.deepEqual(await page.evaluate(()=>[0,1,2,3].map(i=>PXUI.node('building_post_'+i+'_person').visible)),[true,false,false,false])
  assert.ok(await page.evaluate(()=>PXUI.node('building_service_go').disabled))
  if(index===0){
   await page.reload()
   await pxScreen(page,'building_service')
   await page.waitForTimeout(1400)
   assert.equal((await view()).page,'staff-'+i)
   await snap('held-'+i)
   await page.touchscreen.tap(24,54)
   await page.waitForTimeout(520)
   assert.equal((await view()).page,'staff-'+i)
  }
  await tapPx(page,'building_dispatch_close')
  await pxScreen(page,'building_service',false)
 }
 await waitStep(56)
 for(const i of [4,5,3])assert.ok((await save()).campaign.workers.includes(i))
 await snap('gate')
 await record('gate')
 assert.deepEqual(errors,[])
 console.log('PASS annex, construction, receipts, dispatch and resume through 56')
}catch(e){
 console.log(await view().catch(()=>null))
 await snap('failed').catch(()=>{})
 await record('last').catch(()=>{})
 throw e
}finally{await browser.close()}
