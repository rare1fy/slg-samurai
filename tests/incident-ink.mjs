// Full-rate game canvas, including the original street camera and post pass.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import {start} from '../src/game.ts'
import {autoSlot} from '../src/saves.ts'
import {impacts} from '../src/engine/raid-timing.ts'
const build=process.env.SAMURAI_HTML||'dist/index.html'
const dir=process.env.INK_CAPTURE
if(dir)mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio']})
try{
 const page=await browser.newPage({viewport:{width:390,height:740},hasTouch:true})
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 const seed={...start(),step:2,dialogue:'',pos:[3.86,19.72],incident:{from:[3.86,19.72],time:0}}
 await page.addInitScript(([key,state])=>{
  localStorage.setItem(key,JSON.stringify(state))
  const words=window.printed=[]
  const seen=new Map()
  function sample(){
   const text=document.querySelector('canvas[data-impacts]')?.dataset.impacts||''
   const current=new Map()
   for(const mark of text.match(/[^！]+！/g)||[]){
    const n=(current.get(mark)||0)+1
    if(n>(seen.get(mark)||0))words.push(mark)
    current.set(mark,n)
   }
   seen.clear()
   for(const [key,n] of current)seen.set(key,n)
   requestAnimationFrame(sample)
  }
  requestAnimationFrame(sample)
 },[autoSlot(false),seed])
 const href=build.startsWith('http')?build:pathToFileURL(build).href
 const url=new URL(href)
 url.searchParams.set('intro','off')
 page.setDefaultTimeout(150000)
 await page.goto(url.href)
 await page.waitForSelector('main[data-phase=raid]')
 const last=impacts.at(-1).word[2]
 await page.waitForFunction(word=>window.printed.includes(word),last)
 await page.waitForTimeout(155)
 if(dir)await page.screenshot({path:dir+'/bridge-blast.png'})
 await page.waitForSelector('main[data-talk="2"]')
 assert.equal(await page.locator('canvas[data-impacts]').count(),0)
 const printed=await page.evaluate(()=>window.printed)
 assert.deepEqual(printed.slice().sort(),impacts.map(e=>e.word[2]).sort())
 assert.deepEqual(errors,[])
 console.log('PASS street, seven impacts, clear on return',printed.join(' '))
}finally{await browser.close()}
