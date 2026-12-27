// node tests/mobile-first-paint.mjs [dist/mobile]
// HTML has arrived, but the stylesheet, module and full-size art have not.
import {chromium} from 'playwright-core'
import {readFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const body=readFileSync(resolve(process.argv[2]||'dist/mobile','index.html'))
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
let release
const gate=new Promise(resolve=>release=resolve)
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true})
 const pending=new Set()
 await page.route('http://localhost/**',async route=>{
  const type=route.request().resourceType()
  if(type==='document')return route.fulfill({contentType:'text/html;charset=utf-8',body})
  pending.add(type)
  await gate
  await route.abort()
 })
 await page.goto('http://localhost/',{waitUntil:'commit'})
 await page.waitForFunction(()=>performance.getEntriesByName('first-contentful-paint').length&&
  document.querySelector('#entry-cover')&&document.querySelector('#loading[data-waiting] .ld-track')?.offsetWidth>0,null,{timeout:9000})
 const check=async()=>{
  const state=await page.evaluate(async()=>{
   const art=document.querySelector('.ld-art')
   const bg=getComputedStyle(art).backgroundImage
   const preview=bg.match(/url\("(data:image\/webp;base64,[^"]+)"\)/)?.[1]
   if(!preview)return null
   const image=new Image()
   image.src=preview
   await image.decode()
   return {width:image.naturalWidth,external:bg.includes('http://localhost/'),height:art.offsetHeight}
  })
  assert.ok(state?.width>0&&state.external&&state.height>=844,'Missing inline art below the pending cover')
 }
 await check()
 assert.ok(pending.has('script')&&pending.has('stylesheet'))
 release()
 await page.waitForLoadState('domcontentloaded')
 await check()
 if(process.env.ENTRY_CAPTURE){
  mkdirSync(process.env.ENTRY_CAPTURE,{recursive:true})
  await page.screenshot({path:process.env.ENTRY_CAPTURE+'/mobile-fallback.png'})
 }
 console.log('Mobile first paint and fallback verified with subresources stalled, then failed.')
}finally{
 release()
 await browser.close()
}
