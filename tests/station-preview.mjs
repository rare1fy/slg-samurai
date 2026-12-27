import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const path='.local/station-review'
mkdirSync(path,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:390,height:694},hasTouch:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const url=pathToFileURL('dist/奉行所试玩.html').href
const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')))
const screenshot=name=>page.screenshot({path:path+'/'+name+'.jpg',quality:93})
try{
 for(const [name,id] of [['clinic',102],['cash',47],['expand',44],['staff',74],['hall',75]]){
  await page.goto(url+'#'+name)
  await page.waitForSelector('main[data-quest="'+id+'"]',{timeout:50000})
  await page.waitForTimeout(870)
  assert.equal((await state()).land.cursor,Number(await page.locator('main').getAttribute('data-cursor')))
  assert(await page.evaluate(()=>!(localStorage instanceof Storage)))
  if(name==='clinic'){
   await screenshot('commendation')
   await page.keyboard.press('Enter')
   await page.waitForFunction(()=>document.querySelector('main').dataset.position?.startsWith('-3.100,'))
  }
  if(name==='cash'){
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')).deposit.paid.coin===60)
  }
  if(name==='hall'){
   await page.keyboard.down('a')
   await page.waitForFunction(()=>Number(document.querySelector('main').dataset.position.split(',')[0])<-2.8)
   await page.keyboard.up('a')
   await page.keyboard.down('s')
   await page.waitForFunction(()=>Number(document.querySelector('main').dataset.position.split(',')[1])>=15.9)
   await page.keyboard.up('s')
   await page.keyboard.down('a')
   await page.waitForFunction(()=>Number(document.querySelector('main').dataset.position.split(',')[0])<-5.2)
   await page.keyboard.up('a')
   await page.waitForTimeout(450)
   await screenshot('reception')
   await page.locator('#markers [data-act="疗伤所"]').first().tap({timeout:8000})
   await page.waitForSelector('main[data-scene="room"]',{timeout:6000})
   await page.waitForTimeout(700)
   await screenshot('revisit')
   await page.locator('#markers [data-act="prison"]').first().tap({timeout:8000})
   await page.waitForSelector('main[data-scene="prison"]',{timeout:6000})
  }
  console.log(name,id,'OK')
 }
 assert.deepEqual(errors,[])
}catch(e){
 await screenshot('preview-error')
 console.log(errors,await page.locator('main').evaluate(el=>({...el.dataset})))
 throw e
}finally{await browser.close()}
