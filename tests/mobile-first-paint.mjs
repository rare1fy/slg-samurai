// node tests/mobile-first-paint.mjs [dist/mobile]
// Hold the app and stylesheet, then test both a slow cover and a failed one.
import {chromium} from 'playwright-core'
import {readFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const root=resolve(process.argv[2]||'dist/mobile')
const body=readFileSync(resolve(root,'index.html'))
const href=body.toString().match(/<link rel="preload" as="image" fetchpriority="high" href="(\.\/assets\/[a-f0-9]+\.webp)"/)?.[1]
assert.ok(href&&body.indexOf(href)<body.indexOf('</head>'),'Missing early cover preload')
const coverURL=new URL(href,'http://localhost/').href
const cover=readFileSync(resolve(root,href))
assert.ok(cover.equals(readFileSync('src/loading-bg.webp')),'Cover must match the full-size artwork')
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
async function check(fail){
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true})
 const app=Promise.withResolvers(),art=Promise.withResolvers()
 const pending=new Set(),requests=[]
 try{
  await page.route('http://localhost/**',async route=>{
   const type=route.request().resourceType()
   if(type==='document')return route.fulfill({contentType:'text/html;charset=utf-8',body})
   requests.push(route.request().url())
   if(route.request().url()===coverURL){
    await art.promise
    return fail?route.abort():route.fulfill({contentType:'image/webp',body:cover})
   }
   pending.add(type)
   await app.promise
   await route.abort()
  })
  await page.goto('http://localhost/',{waitUntil:'commit'})
  await page.waitForFunction(()=>performance.getEntriesByName('first-contentful-paint').length&&
   document.querySelector('#entry-cover')&&document.querySelector('#loading[data-waiting] .ld-track')?.offsetWidth>0,null,{timeout:9000})
  const bg=()=>page.locator('.ld-art').evaluate(el=>getComputedStyle(el).backgroundImage)
  assert.equal(await bg(),'url("'+coverURL+'")','Low-res preview visible before cover arrived')
  assert.equal(requests[0],coverURL,'Cover should start before the app')
  assert.ok(pending.has('script')&&pending.has('stylesheet'))
  art.resolve()
  await page.waitForFunction(fail=>fail?document.documentElement.classList.contains('entry-cover-failed'):
   performance.getEntriesByName(document.querySelector('link[as=image]').href).some(r=>r.responseEnd>0),fail,{timeout:9000})
  const size=await page.evaluate(async fail=>{
   const art=document.querySelector('.ld-art')
   const bg=getComputedStyle(art).backgroundImage
   const image=new Image()
   image.src=fail?bg.match(/url\("(data:image\/webp;base64,[^"]+)"\)/)?.[1]:bg.slice(5,-2)
   await image.decode()
   return [image.naturalWidth,image.naturalHeight,art.offsetHeight]
  },fail)
  assert.deepEqual(size.slice(0,2),fail?[144,256]:[900,1600])
  assert.ok(size[2]>=844)
  if(!fail)assert.equal(requests.filter(url=>url===coverURL).length,1)
  app.resolve()
  await page.waitForLoadState('domcontentloaded')
  if(process.env.ENTRY_CAPTURE){
   mkdirSync(process.env.ENTRY_CAPTURE,{recursive:true})
   await page.screenshot({path:process.env.ENTRY_CAPTURE+(fail?'/mobile-fallback.png':'/mobile-cover.png')})
  }
 }finally{
  art.resolve()
  app.resolve()
  await page.close()
 }
}
try{
 await check(false)
 await check(true)
 console.log('Full cover available before CSS and scripts. Tiny fallback only used on a failed request.')
}finally{
 await browser.close()
}
