// node tests/battle-training.mjs dist/online
// Exercise the Vite-injected battle gallery. The static PXUI catalogue cannot
// open this overlay, or catch a broken handoff from the character's arrow.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {mkdirSync,readFileSync} from 'node:fs'
import {preview} from 'vite'
import {chromium} from 'playwright-core'
import {demonstration,start} from '../src/game.ts'
import {mainQuestCount} from '../src/land.ts'
import {autoSlot,battleSlot} from '../src/saves.ts'
import {createRoster,heroes} from '../src/battle/combat.ts'
import {ids,roster as cast} from '../art/edo-cast/roster.js'
import {pxScreen,tapPx} from './touch-px.mjs'

const server=await preview({configFile:false,build:{outDir:resolve(process.argv[2]||'dist/online')},preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const out='.local/ui-train-qa'
mkdirSync(out,{recursive:true})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,userAgent:'Android 14 Mobile'})
 page.setDefaultTimeout(30000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 const state=start(),team=createRoster()
 Object.assign(state,{scene:'city',step:32,dialogue:'',phase:'talk',seen:['shortage','32','farm'],cells:6,guards:7,released:2,pos:[0,21.58]})
 Object.assign(state.stock,{coin:9000,food:3000,wood:1200,iron:120,jade:100})
 Object.assign(state.levels,{mill:1,prison:2})
 state.assigned.mill=true;team.wins=[1];team.experience=9000
 await page.addInitScript(({state,team,key,battle})=>{
  localStorage.setItem(key,JSON.stringify({...state,saved:Date.now()}))
  localStorage.setItem(battle,JSON.stringify(team))
 },{state,team,key:autoSlot(false),battle:battleSlot()})
 await page.goto(server.resolvedUrls.local[0]+'?intro=off&pxinspect=1',{waitUntil:'commit'})
 await page.locator('#loading').waitFor({state:'hidden'})
 await page.locator('#markers [data-act="开战"]').first().tap()
 await pxScreen(page,'road_deploy')
 await tapPx(page,'road_deploy_auto')
 await tapPx(page,'road_deploy_tag0_up')
 const dialog=page.locator('#battle .bt-training')
 await dialog.waitFor()
 await pxScreen(page,'road_deploy',false)
 const btn=k=>dialog.locator('button[data-battle="'+k+'"]').first()
 const check=async name=>{
  await dialog.evaluate(async el=>{await document.fonts.ready;await Promise.all(Array.from(el.querySelectorAll('img'),im=>im.decode()))})
  await page.waitForTimeout(120)
  await page.screenshot({path:out+'/'+name+'.png'})
  const issues=await dialog.evaluate(el=>{
   const r=el.getBoundingClientRect(),problems=[]
   for(const n of el.querySelectorAll('button,.bt-standing,.x-lines,.x-grade,.x-power,.x-body,.x-tabs')){
    const b=n.getBoundingClientRect()
    if(b.width<1||b.height<1||b.left<r.left-1||b.right>r.right+1||b.top<r.top-1||b.bottom>r.bottom+1||
     n.scrollWidth>n.clientWidth+1||n.scrollHeight>n.clientHeight+1)problems.push(n.dataset.battle||n.className)
   }
   for(const key of ['.x-stage','.x-grade','.x-power','.bt-growth-arrow']){
    const node=el.querySelector(key)
    if(node&&!getComputedStyle(node).backgroundImage.includes('url('))problems.push('missing '+key)
   }
   return problems
  })
  assert.deepEqual(issues,[],name)
 }
 const levels=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).levels,battleSlot())
 const before=await levels()
 await check('attributes')
 await btn('level').tap()
 const after=await levels(),member=after.findIndex((v,i)=>v>before[i])
 assert.ok(member>=0)
 assert.equal(after[member],before[member]+1)
 await page.setViewportSize({width:320,height:568})
 await btn('back').tap()
 await pxScreen(page,'road_deploy')
 await tapPx(page,'road_deploy_tag0_up')
 await dialog.waitFor()
 await pxScreen(page,'road_deploy',false)
 assert.ok(await btn('choose-'+member).evaluate(el=>el.classList.contains('x-here')))
 assert.ok((await dialog.locator('.x-status').textContent()).includes(after[member]+' / '))
 await check('small')
 // Hold through two redraws. The captured pointer must stop training on release.
 const box=await btn('level').boundingBox()
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
 await page.mouse.down()
 try{
  await page.waitForFunction(([key,id,min])=>JSON.parse(localStorage.getItem(key)).levels[id]>=min,[battleSlot(),member,after[member]+2])
 }finally{await page.mouse.up()}
 const released=await levels()
 await page.waitForTimeout(350)
 assert.deepEqual(await levels(),released)
 for(const [i,name] of [[1,'rank'],[2,'skill']]){
  await btn('tab-'+i).tap()
  await check(name)
 }
 await btn('tab-0').tap()
 await btn('choose-0').tap()
 await btn('tab-3').tap()
 await check('awake')
 await btn('source').tap()
 await check('source')
 await btn('dismiss').tap()
 await btn('back').tap()
 await pxScreen(page,'road_deploy')
 await tapPx(page,'road_deploy_train')
 await dialog.waitFor()
 await pxScreen(page,'road_deploy',false)
 await btn('back').tap()
 await pxScreen(page,'road_deploy')
 assert.deepEqual(errors,[])
 console.log('Farm formation → upgrade, reopen, hold, rank, skill, awakening, stat sources → formation passed.')
 await page.close()
 await drill()
}finally{
 await browser.close()
 server.httpServer.closeAllConnections()
 server.httpServer.close()
}

async function drill(){
 const page=await browser.newPage({viewport:{width:320,height:568},deviceScaleFactor:2,hasTouch:true,isMobile:true,userAgent:'Android 14 Mobile'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 const state=demonstration(),team=createRoster()
 state.step=mainQuestCount
 team.recruits=[false,false,true,false,false,true]
 team.experience=9000
 team.slots=[4,-1,3,0,-1]
 await page.addInitScript(({state,team,key,battle})=>{
  localStorage.setItem(key,JSON.stringify({...state,saved:Date.now()}))
  localStorage.setItem(battle,JSON.stringify(team))
 },{state,team,key:autoSlot(false),battle:battleSlot()})
 try{
  await page.goto(server.resolvedUrls.local[0]+'?intro=off&pxinspect=1',{waitUntil:'commit'})
  await page.locator('#loading').waitFor({state:'hidden'})
  for(const key of ['home_hero','hero_list_card_0','hero_attr_tab_1','hero_rank_drill']){
   await page.waitForTimeout(300)
   await tapPx(page,key)
  }
  await pxScreen(page,'road_deploy')
  const roster=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),battleSlot())
  const selected=()=>page.evaluate(()=>Array.from({length:6},(_,i)=>PXUI.node('road_deploy_unit'+i+'_check').visible))
  assert.deepEqual(await selected(),[true,true,true,true,true,false])
  await page.waitForTimeout(600)
  await page.screenshot({path:out+'/drill.png'})
  for(const i of [0,1,2,3,4,5]){
   await tapPx(page,'road_deploy_unit'+i)
   assert.equal((await selected())[i],i===0||i===5,'drill card '+i)
  }
  await tapPx(page,'road_deploy_auto')
  assert.deepEqual(await selected(),[true,true,true,true,true,false])
  await tapPx(page,'road_deploy_train')
  const dialog=page.locator('#battle .bt-training')
  await dialog.waitFor()
  assert.equal(await dialog.locator('[data-battle^="choose-"]').count(),6)
  for(const size of [{width:390,height:844},{width:320,height:568}]){
   await page.setViewportSize(size)
   for(const [i,h] of heroes.entries()){
    await dialog.locator('[data-battle="choose-'+i+'"]').tap()
    const id=String(ids[h.role==='genji'?'gang':h.role])
    assert.equal(await dialog.locator('h3').textContent(),cast.get(id).fullName)
    const image=dialog.locator('.bt-standing')
    assert.equal(await image.getAttribute('alt'),h.name+'全身立绘')
    const src=await image.evaluate(async img=>{await img.decode();return img.currentSrc})
    const bytes=src.startsWith('data:')?Buffer.from(src.split(',')[1],'base64'):await (await page.request.get(src)).body()
    const expected='art/edo-cast/'+(id==='138'?'busts':'full')+'/'+id+'.webp'
    assert.ok(bytes.equals(readFileSync(expected)),expected)
    const clipped=await dialog.evaluate(el=>{
     const r=el.getBoundingClientRect()
     return Array.from(el.querySelectorAll('button,.bt-standing,.x-status,.x-body')).filter(n=>{
      const b=n.getBoundingClientRect()
      return b.width<1||b.height<1||b.left<r.left-1||b.right>r.right+1||b.top<r.top-1||b.bottom>r.bottom+1||n.scrollWidth>n.clientWidth+1
     }).map(n=>n.dataset.battle||n.className)
    })
    assert.deepEqual(clipped,[],h.name+' at '+size.width)
   }
  }
  await dialog.locator('[data-battle="level"]').tap()
  assert.equal((await roster()).levels[5],2)
  await dialog.locator('[data-battle="back"]').tap()
  await pxScreen(page,'road_deploy')
  await tapPx(page,'road_deploy_exit')
  await pxScreen(page,'hero_rank')
  assert.deepEqual((await roster()).slots,team.slots)
  assert.deepEqual(errors,[])
  console.log('Drill via retainer panel → 6 candidates, 5 deployed, upgrade, original formation retained.')
 }catch(e){
  await page.screenshot({path:out+'/drill-error.png'})
  console.log(await page.evaluate(()=>window.samuraiInspect?.screens))
  throw e
 }finally{await page.close()}
}
