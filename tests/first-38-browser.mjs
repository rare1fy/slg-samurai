import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {start,advance} from '../src/game.ts'
import {resetShot} from '../src/timeline.ts'
import {posts} from '../src/design.ts'
import {washMud} from './inspection-input.mjs'
import {reachInspection} from './move.mjs'

const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']})
const url=pathToFileURL(process.cwd()+'/dist/index.html').href+'?intro=off'
const errors=[]
try{
 const page=await browser.newPage({viewport:{width:375,height:720},hasTouch:true,offline:true})
 page.setDefaultTimeout(90000)
 page.on('pageerror',err=>errors.push(err.message))
 await page.addInitScript(()=>location.protocol==='file:'&&localStorage.setItem('akamatsu-sound','off'))
 const main=page.locator('main')
 function makeFixture(step,scene,pos,extra){
  const s=start()
  while(s.step<step)advance(s)
  Object.assign(s,{phase:'talk',dialogue:'',scene,pos,...extra})
  if(s.dialogue)resetShot(s)
  return s
 }
 const load=async(step,scene,pos,extra)=>{
  await page.goto('about:blank')
  await page.addInitScript(state=>{
   if(location.protocol==='file:'&&!sessionStorage.getItem('used'+state.step)){
    localStorage.setItem('akamatsu-story-v2',JSON.stringify({...state,saved:Date.now()}))
    sessionStorage.setItem('used'+state.step,'1')
   }
  },makeFixture(step,scene,pos,extra))
  await page.goto(url)
  await page.waitForSelector('main[data-step="'+step+'"][data-scene="'+scene+'"]')
  await page.waitForSelector('#loading',{state:'hidden'})
 }
 const shot=async name=>{
  await page.screenshot({path:'.local/first-38/'+name+'.png'})
  console.log(name,await main.getAttribute('data-position'))
 }
 const wait=selector=>page.waitForSelector(selector)
 await load(0,'prison',[10.2,16.12],{})
 await shot('01-door')
 await reachInspection(page)
 await page.reload()
 await wait('#inspection[data-kind=wash]')
 await washMud(page)
 await wait('#story[data-cue="1_0"]')
 await shot('02-return')
 await page.keyboard.press('Escape')
 await load(15,'prison',posts.shop.gate,{dialogue:'15',line:1})
 await wait('#story[data-cue="15_1"]')
 await page.keyboard.press('Escape')
 await wait('#markers [data-act=止水]')
 await shot('16-leak')
 await page.waitForTimeout(1800)
 assert.equal(await main.getAttribute('data-step'),'15')
 await page.locator('#markers [data-act=止水]').tap()
 await wait('main[data-step="16"]')
 assert.equal(await main.getAttribute('data-position'),'-1.010,5.240')
 await load(17,'city',posts.shop.gate,{})
 await wait('#markers [data-act=prison]')
 await shot('18-HQ')
 await page.reload()
 await page.locator('#markers [data-act=prison]').tap()
 await wait('#story[data-cue="release_0"]')
 await load(37,'city',posts.claim.gate,{dialogue:'37',phase:'enter'})
 await wait('#story[data-cue="37_0"]')
 await shot('38-HQ')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
