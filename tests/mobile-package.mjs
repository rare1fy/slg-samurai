// node tests/mobile-package.mjs [dist/mobile]
// Fresh HTTP install in a subdirectory; no mocks or save injection.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {resolve,relative,isAbsolute,extname} from 'node:path'
import {createServer} from 'node:http'
import {chromium} from 'playwright-core'

const root=resolve(process.argv[2]||'dist/mobile'),base='/games/samurai/'
// Validate every emitted media reference, including late-game content which
// the fresh-start run should never have to download.
const refs=new Set()
for(const file of readdirSync(root).filter(f=>/\.(html|css|js)$/.test(f))){
 const text=readFileSync(resolve(root,file),'utf8')
 if(!file.endsWith('.html'))assert.ok(!/data:(?:image\/webp|audio\/[^;]+|font\/woff);base64,/.test(text),'Embedded media in '+file)
 for(const m of text.matchAll(/\.\/assets\/([a-f0-9]{24}\.\w+)/g))refs.add(m[1])
}
assert.deepEqual(refs,new Set(readdirSync(resolve(root,'assets'))))
for(const name of refs){
 const hash=createHash('sha256').update(readFileSync(resolve(root,'assets',name))).digest('hex')
 assert.equal(name.split('.')[0],hash.slice(0,24))
}
console.log('Verified',refs.size,'unique media files')
const types={html:'text/html; charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',
 png:'image/png',webp:'image/webp',jpg:'image/jpeg',woff:'font/woff',woff2:'font/woff2',svg:'image/svg+xml',
 mp3:'audio/mpeg',ogg:'audio/ogg',wav:'audio/wav',wasm:'application/wasm'}
const server=createServer((req,res)=>{
 try{
  const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
  if(!path.startsWith(base))throw Error('Wrong base')
  const file=resolve(root,path.slice(base.length)||'index.html'),rel=relative(root,file)
  if(rel.startsWith('..')||isAbsolute(rel))throw Error('Wrong path')
  const gzip=/\.(html|js|css)$/.test(file)
  const raw=readFileSync(file),body=gzip?gzipSync(raw):raw
  res.writeHead(200,{'Content-Type':types[extname(file).slice(1)]||'application/octet-stream','Content-Length':body.length,
    'Cache-Control':'public, max-age=3600',...(gzip?{'Content-Encoding':'gzip'}:{})})
  res.end(body)
 }catch{res.writeHead(404).end()}
})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio','--enable-unsafe-swiftshader']})
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const start='http://127.0.0.1:'+server.address().port+base
 const page=await browser.newPage({isMobile:true,hasTouch:true,deviceScaleFactor:3,viewport:{width:390,height:844},
  userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/'+(await browser.version()).split('.')[0]+'.0.0.0 Mobile Safari/537.36'})
 page.setDefaultTimeout(60000)
 const errors=[],requests=new Set(),js=new Set()
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
 page.on('request',r=>{
  if(!/^https?:/.test(r.url()))return
  if(!r.url().startsWith(start))errors.push('Outside install path: '+r.url())
  const name=new URL(r.url()).pathname.slice(base.length)
  requests.add(name)
  if(name.endsWith('.js'))js.add(name)
 })
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url().slice(0,200))})
 page.on('requestfailed',r=>{
  if(r.failure()?.errorText!=='net::ERR_ABORTED')errors.push(r.failure()?.errorText+' '+r.url().slice(0,200))
 })
 await page.addInitScript(()=>{
  // Count actual writes to the main game's default framebuffer, excluding
  // shadow maps and offscreen post passes. A capped game still receives RAFs.
  const proto=WebGL2RenderingContext.prototype,clear=proto.clear,bind=proto.bindFramebuffer
  const dest=new WeakMap()
  window.sceneFrames=[]
  proto.bindFramebuffer=function(target,fb){
   if(target!==this.READ_FRAMEBUFFER)dest.set(this,fb)
   return bind.call(this,target,fb)
  }
  proto.clear=function(mask){
   if((mask&this.COLOR_BUFFER_BIT)&&!dest.get(this)&&this.canvas.getAttribute?.('aria-label')==='Samurai War')window.sceneFrames.push(performance.now())
   return clear.call(this,mask)
  }
 })
 const check=async()=>{
  const broken=await page.evaluate(async()=>{
   const images=Array.from(document.images).filter(i=>i.currentSrc||i.getAttribute('src'))
   await Promise.allSettled(images.map(i=>i.decode()))
   return images.filter(i=>i.isConnected&&!i.naturalWidth).map(i=>i.src.slice(0,100))
  })
  assert.deepEqual(errors,[])
  assert.deepEqual(broken,[])
  for(const file of js)assert.doesNotMatch(file,/^(battle|land-scenes|inspection|mini-?games?)-/i)
 }
 await page.goto(start,{waitUntil:'commit'})
 await page.waitForFunction(()=>Number(document.querySelector('#prologue')?.dataset.time)>.4)
 const intro=await page.evaluate(()=>{
  const files=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]
    .filter(r=>r.name.startsWith(location.origin+'/')&&r.responseEnd)
  return {requests:files.length,encodedBytes:files.reduce((total,f)=>total+f.encodedBodySize,0)}
 })
 console.log('Fresh save, prologue at 0.4s',intro)
 assert.ok([...js].some(f=>/^prologue-/.test(f)),'missing prologue chunk')
 await check()
 await page.locator('#prologue [data-action=skip]').tap()
 await page.locator('main[data-scene=prison][data-talk="0"]').waitFor()
 await page.locator('#pass').tap()
 await page.locator('main[data-scene=prison][data-phase=play][data-talk=""]').waitFor()
 await check()
 mkdirSync('.local/mobile-qa',{recursive:true})
 assert.ok([...requests].some(f=>f.startsWith('assets/')),'missing external assets')
 console.log('Fresh launch → prologue → prison',requests.size,'unique URLs, scripts:',[...js])
 const sample=async()=>page.evaluate(async()=>{
  const start=performance.now()
  await new Promise(resolve=>setTimeout(resolve,2000))
  const times=window.sceneFrames.filter(t=>t>=start)
  return Math.round(1000*times.length/(performance.now()-start))
 })
 await page.waitForTimeout(8500)
 await page.screenshot({path:'.local/mobile-qa/mobile-prison.png',scale:'css'})
 const idle=await sample()
 await page.touchscreen.tap(184,441)
 const active=await sample()
 console.log('WebGL submissions/s',{idle,active})
 assert.ok(idle>0&&idle<=33,'Expected 30 FPS ceiling after 8 seconds idle')
 assert.ok(active>idle+4&&active<=64,'Expected higher scene cadence after tap')
 await check()
}finally{await browser.close();server.close()}
