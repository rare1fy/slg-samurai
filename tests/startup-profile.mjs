// node tests/startup-profile.mjs dist/mobile baseline
// Chrome on the host GPU. 8 Mbps / 80 ms applies to both isolated cold runs.
// "ready" observes WebGL output with the cover gone and a usable skip button
// or a playable station. Includes browser scheduling, not physical display time.
import {chromium} from 'playwright-core'
import {createServer} from 'node:http'
import {existsSync,readFileSync,mkdirSync,writeFileSync,readdirSync} from 'node:fs'
import {resolve,extname,relative,isAbsolute} from 'node:path'
import {gzipSync} from 'node:zlib'
import {start} from '../src/game.ts'
import {autoSlot} from '../src/saves.ts'

const [root='dist/mobile',label='startup']=process.argv.slice(2)
const output='.local/startup-qa'
mkdirSync(output,{recursive:true})
const dest=output+'/'+label.replace(/[^a-zA-Z0-9_-]/g,'-')+'.json'
const types={html:'text/html; charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',
 webp:'image/webp',png:'image/png',jpg:'image/jpeg',svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2',
 mp3:'audio/mpeg',ogg:'audio/ogg',wav:'audio/wav',wasm:'application/wasm'}
const cache=new Map()
function prepare(file){
 const ext=extname(file).slice(1),gz=/^(m?js|html|css|json|svg)$/.test(ext)
 const data=readFileSync(file)
 const body=gz?(existsSync(file+'.gz')?readFileSync(file+'.gz'):gzipSync(data)):data
 cache.set(file,{body,headers:{'Content-Type':types[ext]||'application/octet-stream','Content-Length':body.length,
  'Cache-Control':'public, max-age=3600',...(gz?{'Content-Encoding':'gzip'}:{})}})
}
for(const name of readdirSync(root))if(/\.(m?js|html|css|json)$/.test(name))prepare(resolve(root,name))
const server=createServer((req,res)=>{
 try{
  const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||'index.html'
  const file=resolve(root,path),rel=relative(root,file)
  if(rel.startsWith('..')||isAbsolute(rel))throw Error()
  if(!cache.has(file))prepare(file)
  const {body,headers}=cache.get(file)
  res.writeHead(200,headers).end(body)
 }catch{res.writeHead(404).end()}
})

function probe({key,save}){
 if(save)localStorage.setItem(key,JSON.stringify({...save,saved:Date.now()}))
 performance.setResourceTimingBufferSize(4096)
 const times={},stages=[],longTasks=[]
 window.startup={times,stages,longTasks}
 const clock=()=>Math.round(performance.now())
 const mark=name=>times[name]??=clock()
 new PerformanceObserver(list=>{
  for(const x of list.getEntries())longTasks.push([Math.round(x.startTime),Math.round(x.duration)])
 }).observe({type:'longtask',buffered:true})
 const observe=()=>{
  const load=document.getElementById('loading')
  if(!load)return
  mark('coverDOM')
  if(load.hidden)mark('coverHidden')
  const p=document.getElementById('ld-progress')
  const percent=p?.getAttribute('aria-valuenow')||'',text=document.getElementById('ld-stage')?.textContent||''
  if(text&&(stages.at(-1)?.percent!==percent||stages.at(-1)?.text!==text))stages.push({ms:clock(),percent,text})
 }
 const watch=new MutationObserver(observe)
 watch.observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-valuenow','hidden']})
 const gl=WebGL2RenderingContext.prototype,bind=gl.bindFramebuffer,clear=gl.clear,fb=new WeakMap()
 gl.bindFramebuffer=function(target,frame){
  if(target!==this.READ_FRAMEBUFFER)fb.set(this,frame)
  return bind.call(this,target,frame)
 }
 gl.clear=function(mask){
  if(mask&this.COLOR_BUFFER_BIT&&!fb.get(this)&&this.canvas.parentElement&&
   (save?this.canvas.getAttribute('aria-label')==='Samurai War':this.canvas.closest('#prologue')))mark('sceneSubmit')
  return clear.call(this,mask)
 }
 const poll=()=>{
  const play=document.getElementById('play'),intro=document.getElementById('prologue')
  if(intro)mark('introDOM')
  if(times.sceneSubmit&&times.coverHidden){
   const film=intro?.querySelector('.pg-film')
   const visible=save?play?.dataset.scene==='prison':Number(intro?.dataset.time)>0&&(!film||+getComputedStyle(film).opacity>0)
   if(visible){
    mark('sceneVisible')
    const skip=intro?.querySelector('[data-action=skip]')
    const box=skip?.getBoundingClientRect()
    const usable=save?play.dataset.phase==='play'&&play.dataset.step==='1':
     box&&!skip.disabled&&skip.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2))
    if(usable){mark('ready');watch.disconnect();return}
   }
  }
  requestAnimationFrame(poll)
 }
 requestAnimationFrame(poll)
}
function collect(){
 const {times,stages,longTasks}=window.startup,ready=times.ready||performance.now()
 times.firstPaint=Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime||0)
 const files=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]
  .filter(r=>r.name.startsWith(location.origin+'/')&&r.responseEnd&&r.responseEnd<=ready)
 const network={},records=[]
 for(const r of files){
  const path=new URL(r.name).pathname
  const kind=path==='/'?'html':path.split('.').at(-1)
  const bucket=network[kind]??={count:0,encodedBytes:0,rawBytes:0,firstStart:Infinity,lastEnd:0}
  bucket.count++;bucket.encodedBytes+=r.encodedBodySize;bucket.rawBytes+=r.decodedBodySize
  bucket.firstStart=Math.min(bucket.firstStart,Math.round(r.startTime))
  bucket.lastEnd=Math.max(bucket.lastEnd,Math.round(r.responseEnd))
  records.push({path,start:Math.round(r.startTime),end:Math.round(r.responseEnd),encodedBytes:r.encodedBodySize})
 }
 return {times,stages,requests:files.length,encodedBytes:files.reduce((a,r)=>a+r.encodedBodySize,0),
  network,longTasks:longTasks.filter(x=>x[0]<ready),records}
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
const network={offline:false,latency:80,downloadThroughput:1e6,uploadThroughput:1e6}
const data={root,label,chrome:browser.version(),network}
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const origin='http://127.0.0.1:'+server.address().port+'/'
 for(const mode of ['fresh','resume']){
  const save=mode==='resume'?{...start(),step:1,dialogue:'',phase:'talk',seen:['0','1']}:null
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,
   userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/'+browser.version().split('.')[0]+'.0.0.0 Mobile Safari/537.36'})
  const page=await context.newPage(),errors=[]
  try{
   const session=await context.newCDPSession(page)
   await session.send('Network.enable')
   await session.send('Network.emulateNetworkConditions',network)
   page.on('pageerror',e=>errors.push(e.message))
   page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,210))})
   page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
   page.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')errors.push(r.failure()?.errorText+' '+r.url().slice(0,150))})
   await page.addInitScript(probe,{key:autoSlot(false),save})
   await page.goto(origin+(save?'?intro=off':''),{waitUntil:'commit',timeout:90000})
   await page.waitForFunction(()=>!!window.startup?.times.ready,null,{timeout:90000})
  }catch(e){errors.push(e.message)}
  const result=await page.evaluate(collect).catch(e=>{errors.push(e.message);return {}})
  data[mode]={...result,errors}
  await context.close()
  writeFileSync(dest,JSON.stringify(data,null,2)+'\n')
  const {records,...summary}=data[mode]
  console.log(mode,JSON.stringify(summary))
  if(errors.length)process.exitCode=1
 }
}finally{await browser.close();server.close()}
