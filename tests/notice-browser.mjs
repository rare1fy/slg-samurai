// Use a fresh, isolated Chrome profile. Operate the real game controls and
// simulate a full local save slot only during the failed equipment change.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {demonstration} from '../src/game.ts'
import {mainQuestCount} from '../src/land.ts'
import {createRoster} from '../src/battle/combat.ts'
import {init} from '../art/edo-ui/runtime/progression.mjs'
import {autoSlot,battleSlot} from '../src/saves.ts'
import {tapPx,pxScreen} from './touch-px.mjs'

const base=process.env.NOTICE_CAPTURE||'.local/quality/notice'
mkdirSync(base,{recursive:true})
const url=pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off&pxinspect=1'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const s=demonstration()
s.step=mainQuestCount
s.campaign.opened=0
s.guards=0
s.owned=['rice']
s.march={site:'rice',slot:1,time:6,left:1,force:3000,load:45}
const r=init(createRoster())
const sid=autoSlot(false),bid=battleSlot(false)
const errors=[]
async function verify(width,height,inset){
 const page=await browser.newPage({viewport:{width,height},hasTouch:true,offline:true})
 page.setDefaultTimeout(12000)
 page.on('pageerror',e=>errors.push(e.message))
 const read=key=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
 const tap=async(id,screen)=>{
  await tapPx(page,id)
  if(screen)await pxScreen(page,screen)
  await page.waitForTimeout(140)
 }
 const quiet=async()=>assert.equal(await page.evaluate(()=>PXUI.isShown('shared_notice')),false)
 try{
  await page.addInitScript(({sid,bid,s,r,inset})=>{
   localStorage.setItem(sid,JSON.stringify({...s,saved:Date.now()-30000}))
   localStorage.setItem(bid,JSON.stringify(r))
   document.addEventListener('DOMContentLoaded',()=>{
    document.querySelector('#play').style.setProperty('--sat',inset+'px')
   })
  },{sid,bid,s,r,inset})
  await page.goto(url,{timeout:85000})
  await page.waitForFunction(()=>window.samuraiInspect?.screens.length&&!document.querySelector('#loading').getClientRects().length,null,{timeout:60000})
  const saved=await read(sid)
  assert.equal(saved.march,null)
  assert.match(saved.log[0],/采集完成/)
  await quiet()
  await tap('home_hero','hero_list')
  await tap('hero_list_card_0','hero_attr')
  await tap('hero_attr_gear_2')
  assert.equal((await read(bid)).equipped[0][2],true)
  await quiet()
  await page.screenshot({path:base+'/equip-'+width+'.png'})
  await page.evaluate(bid=>{
   const write=Storage.prototype.setItem
   Storage.prototype.setItem=function(k,v){
    if(k===bid)throw new DOMException('Test save slot full','QuotaExceededError')
    return write.call(this,k,v)
   }
  },bid)
  await tap('hero_attr_gear_2','shared_notice')
  assert.equal((await read(bid)).equipped[0][2],true)
  const box=await page.evaluate(()=>{
   const n=PXUI.node('notice_content'),r=n.rect()
   return {message:n.vars.message,x:r.x,y:r.y,w:r.w,h:r.h,hit:PXUI.hitTest(r.x+r.w/2,r.y+r.h/2)}
  })
  assert.match(box.message,/存档写入失败/)
  assert.notEqual(box.hit,'notice_content')
  assert.ok(Math.abs(box.y-(68+inset*412/width))<2,JSON.stringify(box))
  assert.ok(box.x>=0&&box.x+box.w<=412)
  assert.ok((box.y+box.h)*width/412<height*.19)
  await page.screenshot({path:base+'/blocked-'+width+'.png'})
  await pxScreen(page,'shared_notice',false)
  await tap('hero_attr_back','hero_list')
  await quiet()
  // The older DOM skin is still bundled. Check its CSS on a temporary node
  // without implying the WebGL game normally renders a second notice.
  const fallback=await page.evaluate(()=>{
   const element=document.createElement('div')
   element.id='toast'
   document.querySelector('#play').append(element)
   const css=getComputedStyle(element)
   const values={top:parseFloat(css.top),pe:css.pointerEvents}
   element.remove()
   return values
  })
  assert.equal(fallback.pe,'none')
  assert.ok(Math.abs(fallback.top-inset-width*.165)<1)
  console.log('PASS',width,height,'top inset',inset,'notice',box)
 }catch(e){
  await page.screenshot({path:base+'/failed-'+width+'.png'})
  throw e
 }finally{await page.close()}
}
try{
 await verify(412,732,0)
 await verify(360,800,42)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
