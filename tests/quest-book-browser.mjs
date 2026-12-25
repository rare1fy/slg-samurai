import {createServer} from 'vite'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {reachInspection} from './move.mjs'
import {washMud} from './inspection-input.mjs'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {demonstration} from '../src/game.ts'
import {beats,openStory} from '../src/land.ts'

// Exercise the packaged UI with --offline, or use a disposable local front end.
const capture=process.env.QUEST_SHOTS
if(capture)mkdirSync(capture,{recursive:true})
const server=process.argv.includes('--offline')?null:await createServer({server:{host:'127.0.0.1',port:0},configFile:false,logLevel:'error'})
let browser
try{
 await server?.listen()
 const base=server?.resolvedUrls.local[0]??pathToFileURL('dist/index.html').href
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 const errors=[]
 const newPage=async()=>{
  const page=await browser.newPage({viewport:{width:456,height:810},hasTouch:true,reducedMotion:'reduce'})
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(65000)
  if(!capture)await page.addInitScript(()=>{
   // These checks exercise DOM layout and input, including the narrow viewport.
   for(const gl of [WebGLRenderingContext,WebGL2RenderingContext]){
    for(const op of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
     if(gl.prototype[op])gl.prototype[op]=()=>{}
    }
   }
  })
  return page
 }
 let p=await newPage()
 const snap=async name=>{
  if(!capture)return
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForTimeout(460)
  await p.locator('main').screenshot({path:join(capture,name+'.png')})
 }
 const act=id=>p.locator('#hud [data-act="'+id+'"]').first().tap()
 const modal=id=>p.locator('#sheet button[data-act="'+id+'"]').first().tap()
 const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')))
 const inactiveRows=async()=>assert.equal(await p.locator('.duty-row:not(.present) button').count(),0)
 const fits=async()=>{
  const bad=await p.locator('.duty-book').evaluate(n=>[...n.querySelectorAll('button,b,span,strong,p,li,ol,nav')].filter(el=>el.scrollWidth>el.clientWidth+1&&el.clientWidth).map(el=>el.textContent))
  assert.deepEqual(bad,[])
 }
 await p.goto(base+'?intro=off')
 await p.waitForSelector('main[data-talk="0"]')
 await p.locator('#pass').tap()
 await reachInspection(p)
 await washMud(p)
 await p.waitForSelector('main[data-step="1"][data-talk=""]')
 await p.waitForSelector('#toast',{state:'hidden'})
 await snap('01-hud')
 const before=await saved()
 const position=await p.locator('main').getAttribute('data-position')
 assert.ok(position)
 await act('任务簿')
 await p.waitForSelector('.duty-book')
 assert.equal(await p.locator('.duty-row.present').getAttribute('data-number'),'2')
 await inactiveRows()
 await fits()
 await snap('02-ledger')
 await modal('任务簿-目录')
 assert.equal(await p.locator('.duty-index-link').count(),23)
 await fits()
 await snap('03-chapters')
 await modal('任务簿-22')
 assert.equal(await p.locator('.duty-row').last().getAttribute('data-number'),'180')
 assert.equal(await p.locator('.duty-row.present').count(),0)
 await inactiveRows()
 await modal('任务簿')
 const guide=p.locator('.duty-row.present button[data-act="令"]')
 assert.equal(await guide.count(),1)
 assert.equal(await p.locator('.duty-row button').count(),1)
 await guide.tap()
 await p.waitForSelector('#sheet',{state:'hidden'})
 await p.waitForSelector('#toast')
 await p.waitForTimeout(460)
 assert.equal(await p.locator('main').getAttribute('data-position'),position)
 await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
 const now=await saved()
 assert.deepEqual(now.pos,before.pos)
 assert.equal(now.step,before.step)
 assert.equal(now.leg,before.leg)
 assert.equal(now.progress,before.progress)
 await p.waitForSelector('#toast',{state:'hidden'})
 await p.keyboard.press('Space')
 await p.waitForSelector('#toast')
 await p.setViewportSize({width:320,height:680})
 await act('任务簿')
 await fits()
 await modal('任务簿-目录')
 for(let i=0;i<23;i++){
  await modal('任务簿-'+i)
  await inactiveRows()
  await fits()
  await modal('任务簿-目录')
 }
 await modal('关')
 await p.setViewportSize({width:456,height:810})
 await act('头像')
 await modal('切档')
 await p.waitForSelector('main[data-scene="city"]')
 await p.waitForSelector('#toast',{state:'hidden'})
 await snap('04-city')
 await act('队列抽屉')
 await p.waitForSelector('#sheet .daily-drawer .daily-scroll')
 await p.keyboard.press('Escape')
 await p.waitForSelector('#sheet',{state:'hidden'})
 await p.waitForSelector('#hud [data-act=建造]')

 // A fresh browser context, seeded once so reload reads the actual post-claim save.
 await p.close()
 p=await newPage()
 const seed=demonstration(),cursor=beats.findIndex(b=>b.kind==='reward')
 assert.ok(cursor>=0)
 openStory(seed)
 const previous=beats.slice(0,cursor)
 seed.land.cursor=cursor
 seed.land.done=previous.filter(b=>b.id&&!b.part).map(b=>b.id)
 seed.step+=seed.land.done.length
 seed.land.bounties=[beats[cursor].index]
 seed.campaign.opened=seed.campaign.cleared=1
 seed.campaign.won=previous.filter(b=>b.kind==='battle').map(b=>b.index)
 seed.saved=Date.now()
 await p.addInitScript(state=>{
  if(!sessionStorage.rewardSeeded){
   localStorage.setItem('akamatsu-story-v2',JSON.stringify(state))
   sessionStorage.rewardSeeded='1'
  }
 },seed)
 await p.goto(base+'?intro=off')
 await p.waitForSelector('#sheet .duty-receipt button[data-act="办妥-'+cursor+'"]')
 await modal('任务簿')
 await p.waitForSelector('.duty-row.present')
 await inactiveRows()
 const claim=p.locator('.duty-row.present button[data-act^="办妥-"]')
 assert.equal(await claim.count(),1)
 assert.equal(await claim.getAttribute('data-act'),'办妥-'+cursor)
 assert.equal(await p.locator('.duty-row button').count(),1)
 assert.equal(await p.locator('.duty-row.present .duty-pay [aria-label="勾玉 10"]').count(),1)
 await fits()
 await snap('09-reward')
 const oldButton=await claim.elementHandle()
 await claim.tap()
 await p.waitForFunction(i=>Number(document.querySelector('main').dataset.cursor)>i,cursor)
 const claimed=await saved()
 const checkReward=state=>{
  assert.equal(state.stock.jade,seed.stock.jade+10)
  assert.deepEqual(state.land.rewards,[beats[cursor].index])
  assert.equal(state.land.cursor,claimed.land.cursor)
 }
 checkReward(claimed)
 // Reattach the original button so the delegated click handler sees the stale action.
 await oldButton.evaluate(button=>{
  document.getElementById('sheet').appendChild(button)
  button.click()
  button.remove()
  window.dispatchEvent(new Event('blur'))
 })
 checkReward(await saved())
 await p.reload()
 await p.waitForSelector('main[data-cursor="'+claimed.land.cursor+'"]')
 assert.equal(await p.locator('button[data-act="办妥-'+cursor+'"]').count(),0)
 checkReward(await saved())
 assert.deepEqual(errors,[])
 console.log('Passed duty ledger navigation, compact layout, keyboard, position, HUD and single-claim reward checks')
}finally{
 await browser?.close()
 await server?.close()
}
