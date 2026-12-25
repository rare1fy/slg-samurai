import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {farewell,gateTalk} from '../src/prologue-lines.ts'
const browser=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:396,height:704},hasTouch:true})
const errs=[]
p.on('console',m=>{if(m.type()==='error'){errs.push(m.text().slice(0,420));console.log(errs.at(-1))}})
p.on('pageerror',e=>{errs.push(e.message);console.error(e.message)})
const dir='.local/playback'
mkdirSync(dir,{recursive:true})
const shot=key=>p.screenshot({path:dir+'/'+key+'.png'})
p.setDefaultTimeout(145000)
try{
 await p.addInitScript(()=>{
  window.heard=[]
  const play=HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play=function(...args){
   const label=this.dataset.voice||this.dataset.effect||this.dataset.track
   const outcome=play.apply(this,args)
   if(label)outcome.then(()=>{window.heard.push([label,this.dataset.language||'',this.currentSrc.slice(0,5)])},()=>{})
   return outcome
  }
 })
 await p.goto(pathToFileURL(process.cwd()+'/dist/index.html').href)
 await p.waitForFunction(()=>document.querySelector('#prologue')?.dataset.line==='rice_help'&&Number(document.querySelector('#prologue')?.dataset.time)>.48)
 assert.equal(await p.locator('.pg-bubble').getAttribute('data-speaker'),'米铺女店主 · 米仓初')
 await shot('keeper')
 for(const key of ['horse','capture']){
  await p.waitForSelector('#prologue[data-wait='+key+']')
  await shot(key)
  console.log(key,await p.evaluate(()=>window.heard.map(v=>v[0]).join(' ')))
  await p.locator('#prologue [data-action='+key+']').tap()
 }
 for(const {id} of [...farewell,...gateTalk])await p.locator('#prologue[data-line="'+id+'"] .pg-talk').tap()
 await p.waitForFunction(()=>{const el=document.querySelector('#prologue');return el?.dataset.stage==='arrival'&&Number(el.dataset.time)>41})
 await shot('unload')
 await p.waitForSelector('main[data-talk="0"]')
 await shot('entry')
 const list=await p.evaluate(()=>window.heard)
 console.log(list.map(v=>v[0]).join(' '))
 for(const id of ['02','03','01','08','hooves','blade','latch','wheels','mud','walk'])assert(list.some(r=>r[0]===id),id)
 assert.ok(!list.some(r=>r[1]),'Obsolete recordings must stay silent')
 assert.deepEqual(errs,[])
 console.log('Embedded music and effects reached offline Chromium without stale voice playback.')
} catch(e){console.log(await p.evaluate(()=>[document.querySelector('#prologue')?.dataset,window.heard]));await shot('failure');throw e}
finally{await browser.close()}
