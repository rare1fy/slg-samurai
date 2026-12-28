// node tests/mobile-performance.mjs .local/perf-base/dist dist/mobile
// Set MOBILE_SCENES=prison,city,battle to include the farm encounter.
// Optional MOBILE_CPU=4 asks Chrome to slow down the main thread for a
// stress run. This cannot emulate handset graphics bandwidth or thermals.
// Android viewport on host Chrome. Frame intervals are real scene submissions,
// not GPU timings or a prediction of handset FPS. Keep the host idle for A/B.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {dirname,basename,resolve,extname,relative,isAbsolute} from 'node:path'
import {readFileSync,statSync,mkdirSync,writeFileSync,readdirSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {demonstration,start} from '../src/game.ts'
import {mainQuestCount} from '../src/land.ts'
import {autoSlot,battleSlot} from '../src/saves.ts'
import {createRoster} from '../src/battle/combat.ts'
import {tapPx} from './touch-px.mjs'

const output='.local/mobile-qa'
const slowdown=Number(process.env.MOBILE_CPU||1)
assert.ok(Number.isFinite(slowdown)&&slowdown>=1&&slowdown<=20)
mkdirSync(output,{recursive:true})
const mime={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',
 webp:'image/webp',png:'image/png',jpg:'image/jpeg',svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2',
 mp3:'audio/mpeg',ogg:'audio/ogg',wav:'audio/wav',wasm:'application/wasm'}
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio','--enable-unsafe-swiftshader']})
const android=(await browser.version()).split('.')[0]
let root,entry
const cached=new Map()
function cache(file){
 const type=extname(file).slice(1),compress=/^(html|m?js|css|json|svg)$/.test(type)
 const raw=readFileSync(file)
 cached.set(file,{body:compress?gzipSync(raw):raw,headers:{'Content-Type':mime[type]||'application/octet-stream',...(compress?{'Content-Encoding':'gzip'}:{})}})
}
const server=createServer((req,res)=>{
 try{
  const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||entry
  const file=resolve(root,name),rel=relative(root,file)
  if(rel.startsWith('..')||isAbsolute(rel))throw Error('Invalid path')
  if(!cached.has(file))cache(file)
  const {body,headers}=cached.get(file)
  res.writeHead(200,{...headers,'Content-Length':body.length,'Cache-Control':'public, max-age=3600'})
  res.end(body)
 }catch{res.writeHead(404).end()}
})

function probe({key,state,scene,team,teamKey}){
 if(state)localStorage.setItem(key,JSON.stringify({...state,saved:Date.now()}))
 if(team)localStorage.setItem(teamKey,JSON.stringify(team))
 performance.setResourceTimingBufferSize(8192)
 const raf=requestAnimationFrame.bind(window)
 const m=window.perfProbe={times:[],cpu:[],ready:0,start:0,frames:0,sizes:[]}
 const fight=scene==='battle',label=fight?'战场':'Samurai War'
 const gl=WebGL2RenderingContext.prototype,bind=gl.bindFramebuffer,clear=gl.clear
 const destination=new WeakMap()
 gl.bindFramebuffer=function(target,fb){
  if(target!==this.READ_FRAMEBUFFER)destination.set(this,fb)
  return bind.call(this,target,fb)
 }
 gl.clear=function(mask){
  if((mask&this.COLOR_BUFFER_BIT)&&!destination.get(this)&&this.canvas.getAttribute?.('aria-label')===label){
   m.frames++
   const {width,height}=this.canvas,prev=m.sizes.at(-1)
   if(!prev||prev.width!==width||prev.height!==height)m.sizes.push({width,height,ms:Math.round(performance.now())})
  }
  return clear.call(this,mask)
 }
 window.requestAnimationFrame=fn=>raf(t=>{
  const n=m.frames,start=performance.now()
  fn(t)
  if(n===m.frames)return
  const end=performance.now()
  if(!m.ready&&document.querySelector('#loading')?.hidden&&
    (fight?document.querySelector('#battle[data-phase="formation"]'):document.querySelector('#play')?.dataset.scene===scene))m.ready=end
  if(m.ready&&!m.start&&(!fight||document.querySelector('#battle[data-phase="fighting"]')))m.start=end
  if(m.start&&end>m.start+1000){
   m.times.push(end)
   m.cpu.push(end-start)
  }
 })
}

async function measure(scene){
 const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,hasTouch:true,isMobile:true,
  userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/'+android+'.0.0.0 Mobile Safari/537.36'})
 const page=await context.newPage(),errors=[]
 if(slowdown>1){
  const session=await context.newCDPSession(page)
  await session.send('Emulation.setCPUThrottlingRate',{rate:slowdown})
 }
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,300))})
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url().slice(0,180))})
 const state=scene==='prison'?null:scene==='city'?demonstration():start()
 let team
 if(scene==='city'){state.step=mainQuestCount;state.campaign.cleared=10}
 if(scene==='battle'){
  Object.assign(state,{scene:'city',step:32,dialogue:'',phase:'talk',seen:['shortage','32','farm'],
   cells:6,guards:7,released:2,pos:[0,21.58]})
  Object.assign(state.stock,{coin:9000,food:3000,wood:1200,iron:120,jade:100})
  Object.assign(state.levels,{mill:1,prison:2})
  state.assigned.mill=true
  team=createRoster();team.wins=[1]
 }
 await page.addInitScript(probe,{key:autoSlot(false),state,scene,team,teamKey:battleSlot()})
 try{
  await page.goto('http://127.0.0.1:'+server.address().port+'/'+encodeURIComponent(entry)+'?intro=off'+(scene==='battle'?'&pxinspect=1':''),{waitUntil:'commit',timeout:90000})
  if(scene==='battle'){
   await page.locator('#loading').waitFor({state:'hidden',timeout:90000})
   await page.locator('#markers [data-act="开战"]').first().tap({timeout:60000})
   await tapPx(page,'road_deploy_auto')
  }
  await page.waitForFunction(()=>window.perfProbe?.ready>0,null,{timeout:90000})
  if(scene==='battle')await tapPx(page,'road_deploy_start')
  await page.waitForFunction(()=>window.perfProbe.start&&performance.now()>window.perfProbe.start+5000)
  const result=await page.evaluate(scene=>{
   const {times,cpu,ready,sizes}=window.perfProbe
   const canvas=document.querySelector(scene==='battle'?'#battle canvas':'#play>canvas'),gl=canvas.getContext('webgl2')
   const ext=gl.getExtension('WEBGL_debug_renderer_info')
   const resources=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]
    .filter(r=>r.name.startsWith(location.origin+'/')&&r.responseEnd&&r.responseEnd<=ready)
   const network={}
   for(const r of resources){
    const ext=new URL(r.name).pathname.split('.').pop()
    const item=network[ext]??={count:0,encodedBytes:0,rawBytes:0}
    item.count++;item.encodedBytes+=r.encodedBodySize;item.rawBytes+=r.decodedBodySize
   }
   const round=n=>Math.round(n*100)/100
   const gaps=times.slice(1).map((t,i)=>t-times[i])
   const stats=a=>{
    a.sort((a,b)=>a-b)
    return {p50:round(a[Math.floor(a.length*.50)]),p95:round(a[Math.floor(a.length*.95)])}
   }
   return {gpu:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),buffer:[canvas.width,canvas.height],sizes,
    firstPaintMs:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime||0),
    readyMs:Math.round(ready),requests:resources.length,encodedBytes:resources.reduce((s,r)=>s+r.encodedBodySize,0),network,
    frames:times.length,submitsPerSec:round(1000*gaps.length/(times.at(-1)-times[0])),intervalMs:stats(gaps),
    over50ms:gaps.filter(t=>t>50).length,callbackMs:stats(cpu)}
  },scene)
  assert.ok(result.frames>=3,'No scene submission samples')
  assert.deepEqual(errors,[])
  return result
 }catch(e){console.error(errors);throw e}
 finally{await context.close()}
}
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const args=process.argv.slice(2)
 for(const arg of args.length?args:['dist/mobile']){
  const file=statSync(arg).isDirectory()?resolve(arg,'index.html'):resolve(arg)
  root=dirname(file);entry=basename(file);cached.clear()
  cache(file)
  // Prepare gzip outside startup timing for the split build too.
  for(const f of readdirSync(root))if(/\.(m?js|css|json|svg)$/.test(f))cache(resolve(root,f))
  if(statSync(resolve(root,'assets'),{throwIfNoEntry:false})?.isDirectory()){
   for(const f of readdirSync(resolve(root,'assets'),{recursive:true}))if(/\.(m?js|css|json|svg)$/.test(f))cache(resolve(root,'assets',f))
  }
  const dest=output+'/'+[arg,process.env.MOBILE_SCENES,slowdown>1&&('cpu'+slowdown)].filter(Boolean).join('-').replace(/[^a-zA-Z0-9]+/g,'-')+'.json'
  const data={build:arg,chrome:browser.version(),slowdown,htmlBytes:statSync(file).size}
  for(const scene of (process.env.MOBILE_SCENES||'prison,city').split(',')){
   assert.ok(['prison','city','battle'].includes(scene))
   data[scene]=await measure(scene)
   console.log(arg,scene,JSON.stringify(data[scene]))
   writeFileSync(dest,JSON.stringify(data,null,2)+'\n')
  }
 }
}finally{await browser.close();server.close()}
