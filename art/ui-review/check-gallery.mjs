import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const url=p=>pathToFileURL(path.resolve(p)).href
const b=await chromium.launch({channel:'chrome',args:['--disable-gpu','--mute-audio']})
const p=await b.newPage({viewport:{width:1500,height:846},deviceScaleFactor:1,reducedMotion:'reduce'})
let errs=[]
p.on('pageerror',e=>errs.push(e.message))
p.on('requestfailed',r=>errs.push(r.url().slice(0,50)))
try {
 await p.goto(url('主城五案.html'))
 await p.evaluate(()=>document.fonts.ready)
 const capture=async (name)=>p.screenshot({path:'_qa/'+name+'.jpg',quality:90})
 const button=t=>p.locator('nav button').filter({hasText:t}).click()
 const count=async (sel,n=5)=>assert.equal(await p.locator(sel).count(),n,sel)
 const snap=async ()=>p.evaluate(async ()=>{
  await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))
  return [...document.images].filter(i=>!i.naturalWidth).map(i=>i.src.slice(0,52))
 })
 await count('.view')
 await capture('gallery')
 console.log('open errors',errs,'images',await snap())
 for(let j=0;j<10;j++){
  await p.locator('nav button').nth(j).click()
  const issues=await snap()
  assert.equal(issues.length,0,issues[0])
  await count('.m-work',j<2?5:0)
  await count('.ch-badge',[5,7,9].includes(j)?5:0)
  if(j>=2&&j<=4)await count('.lot-action',[1,3,5][j-2]*5)
  if(j===8||j===6)await count('.ch-page li',20)
  const failures=await p.evaluate(()=>[...document.querySelectorAll('.view')].filter(v=>['width','height','left','top'].some(k=>Math.abs(v.firstElementChild.getBoundingClientRect()[k]-v.getBoundingClientRect()[k])>1)).length)
  assert.equal(failures,0)
 }
 await p.keyboard.press('e')
 await count('.m-e',1)
 await button('主城')
 await p.waitForTimeout(180)
 const rel=async (x,y)=>{const a=await p.locator('.view').first().boundingBox();return [a.x+x/412*a.width,a.y+y/732*a.height]}
 const click=async (x,y)=>p.mouse.click(...await rel(x,y))
 await p.mouse.move(...await rel(200,500));await p.mouse.down();await p.mouse.move(...await rel(186,513),{steps:3})
 await count('.is-drag',1)
 await p.mouse.up()
 await p.waitForTimeout(1590)
 await count('.is-drag',0)
 await click(100,464)
 assert((await p.locator('#tip').innerText()).includes('166'))
 await click(210,248)
 await count('.lot-action',3)
 await click(183,557)
 await count('.m-work',1)
 await button('章节开启')
 await p.locator('.ch-confirm').click()
 await count('.ch-badge',1)
 await click(44,132)
 await count('.ch-panel',1)
 await p.setViewportSize({width:393,height:852})
 await button('限时入口')
 await capture('phone')
 assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
 assert.equal(errs.length,0,errs.join(' '))
 console.log('PASS 5 directions / 10 states, exclusivity, 1/3/5 buttons, drag, collect, chapter, mobile')
}finally{await b.close()}
