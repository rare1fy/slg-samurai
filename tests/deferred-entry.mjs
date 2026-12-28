// node tests/deferred-entry.mjs [dist/mobile]
// Hold the full game fonts until the scene and fallback HUD are already live.
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {resolve} from 'node:path'
import {chromium} from 'playwright-core'
import {start} from '../src/game.ts'
import {autoSlot} from '../src/saves.ts'

const root=resolve(process.argv[2]||'dist/mobile')
const base='http://127.0.0.1:3881/games/samurai/'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio','--enable-unsafe-swiftshader']})

function observe({key,save}){
 if(save)localStorage.setItem(key,JSON.stringify({...save,saved:Date.now()}))
 const hud=window.hudFonts={fallback:new Set(),redrawn:new Set()}
 hud.ready=()=>[...document.fonts].filter(f=>/Akamatsu|West Gate Kai/.test(f.family)&&f.status==='loaded').length===4
 // Watch detached HUD glyph canvases. An existing glyph must be rasterised
 // again after font arrival, not just a new piece of text on another page.
 const proto=CanvasRenderingContext2D.prototype,paint=proto.fillText
 proto.fillText=function(ch,...args){
  if(!this.canvas.isConnected&&ch.length===1&&/Akamatsu|West Gate Kai/.test(this.font)){
   const id=this.font+' '+ch
   if(!hud.ready())hud.fallback.add(id)
   else if(hud.fallback.has(id))hud.redrawn.add(id)
  }
  return paint.call(this,ch,...args)
 }
}

async function check(resume){
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:3,
  userAgent:'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/142.0.0.0 Mobile Safari/537.36'})
 const errors=[],requests=new Set(),held=new Set(),gate=Promise.withResolvers()
 page.setDefaultTimeout(45000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
 await page.route('**/*',async r=>{
  const url=r.request().url(),file=url.slice(base.length)||'index.html'
  if(!url.startsWith(base)||!/^([\w.-]+|assets\/[\w.-]+)$/.test(file)){
   errors.push('Unexpected URL '+url);return r.abort()
  }
  const path=resolve(root,file)
  requests.add(url)
  if(file.endsWith('.woff')&&statSync(path).size>100000){
   held.add(file)
   await gate.promise
  }
  await r.fulfill({path})
 })
 const save=resume?{...start(),step:1,dialogue:'',phase:'talk',seen:['0','1']}:null
 await page.addInitScript(observe,{key:autoSlot(false),save})
 try{
  await page.goto(base,{waitUntil:'commit'})
  await page.locator('#loading').waitFor({state:'attached'})
  await page.waitForFunction(()=>document.getElementById('loading').hidden)
  if(resume){
   await page.locator('main[data-scene=prison][data-phase=play][data-step="1"]').waitFor()
   assert.equal(await page.locator('#prologue').count(),0)
  }else{
   await page.waitForFunction(()=>Number(document.querySelector('#prologue[data-stage=chase]')?.dataset.time)>.2)
  }
  assert.equal(held.size,4)
  assert.ok(!requests.has(base+'assets/0729bd24df187aacdd9a9796.ogg'),'arrival music requested on startup')
  const defs=await page.locator('#defs image').evaluateAll(images=>images.map(el=>({
   id:el.closest('[id]').id,url:new URL(el.dataset.src||el.getAttribute('href'),location.href).href,
   pending:el.hasAttribute('data-src')
  })))
  const eager=new Set(defs.filter(d=>requests.has(d.url)).map(d=>d.url))
  assert.ok(defs.length>50&&eager.size<defs.length/2,'SVG images downloaded in bulk')
  if(!resume){
   const alias=defs.find(d=>d.id==='edo-items'),tile=defs.find(d=>d.id.startsWith('site-img-')&&d.pending&&!requests.has(d.url))
   assert.ok(alias?.pending&&tile&&!requests.has(alias.url))
   // Exercise both insertion of a nested reference and a later href change.
   for(const [id,image] of [['shogun-hero',alias],[tile.id,tile]]){
    await Promise.all([page.waitForRequest(image.url),page.evaluate(id=>{
     let svg=document.getElementById('probe-use')
     if(!svg){
      svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
      svg.id='probe-use'
      svg.innerHTML='<use href="#'+id+'"/>'
      document.getElementById('play').append(svg)
     }else svg.firstChild.setAttribute('href','#'+id)
    },id)])
   }
   await page.locator('#probe-use').evaluate(el=>el.remove())
   await page.locator('#prologue [data-action=skip]').tap()
   await page.locator('main[data-scene=prison][data-talk="0"] #pass').tap()
  }
  await page.waitForFunction(()=>window.hudFonts.fallback.size>0)
  assert.equal(await page.evaluate(()=>window.hudFonts.ready()),false)
  gate.resolve()
  await page.waitForFunction(()=>window.hudFonts.ready()&&window.hudFonts.redrawn.size>0)
  assert.deepEqual(errors,[])
  console.log(resume?'Resume':'Fresh',eager.size,'initial SVG assets,',await page.evaluate(()=>window.hudFonts.redrawn.size),'HUD glyphs refreshed')
 }finally{gate.resolve();await page.close()}
}
try{await check(false);await check(true)}finally{await browser.close()}
