// Production story plus responsive stress checks in an isolated Chrome profile.
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {demonstration} from '../src/game.ts'
import {mainQuestCount} from '../src/land.ts'
import {autoSlot} from '../src/saves.ts'
import {tapPx,pxScreen} from './touch-px.mjs'
const out=process.env.PXUI_CAPTURE||'art/edo-ui/experience/b-quality/transitions'
mkdirSync(out,{recursive:true})
const url=pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off&pxinspect=1'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const errors=[],rows=[]
const shot=(page,key)=>page.screenshot({path:out+'/'+key+'.png'})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
 page.on('pageerror',e=>errors.push(e.message))
 const s=demonstration()
 Object.assign(s,{scene:'city',step:17,line:0,dialogue:'17'})
 await page.addInitScript(({key,s})=>{
  localStorage.setItem(key,JSON.stringify({...s,saved:Date.now()}))
  const trace=[]
  window.seams=trace
  function sample(){
   const story=document.querySelector('#story:not([hidden])'),p=story?.querySelector('#speech'),i=story?.querySelector('.story-card img')
   const line=story?.querySelector('#say')
   if(i?.naturalWidth&&line?.textContent&&p?.offsetHeight){
    const rect=p.getBoundingClientRect()
    const n=Number.parseFloat(getComputedStyle(document.querySelector('#play')).width)
    const edge=(i.getBoundingClientRect().bottom-rect.top)/n*100
    if(trace.length<800)trace.push({cue:story.dataset.cue,n:line.textContent.length,edge:+edge.toFixed(2),h:p.offsetHeight,tail:line.dataset.unread?.length})
   }
   requestAnimationFrame(sample)
  }
  sample()
 },{key:autoSlot(),s})
 await page.goto(url,{timeout:100000})
 await page.waitForFunction(()=>document.querySelector('#loading')?.hidden,null,{timeout:60000})
 for(let i=0;i<3;i++){
  await page.waitForSelector('#story[data-cue="17_'+i+'"] .story-card img',{timeout:14000})
  await page.waitForFunction(()=>document.querySelector('#say').getAttribute('aria-busy')==='false')
  await page.waitForTimeout(120)
  await shot(page,'line-'+i)
  if(i<2)await page.touchscreen.tap(160,765)
 }
 const trace=await page.evaluate(()=>window.seams)
 writeFileSync(out+'/typing.json',JSON.stringify(trace))
 for(const cue of ['17_0','17_1','17_2']){
  const t=trace.filter(v=>v.cue===cue&&v.tail!==undefined)
  assert.ok(t.length>0,cue)
  assert.ok(t.every(a=>a.edge>=5),JSON.stringify(t.slice(-4)))
  assert.ok(Math.max(...t.map(a=>a.h))-Math.min(...t.map(a=>a.h))<=1,'typing reflow '+cue)
 }
 // Reuse the loaded styles and portraits with controlled text lengths. This
 // portion is a layout fixture, not a second playthrough of the campaign.
 await page.evaluate(()=>{
  const play=document.querySelector('#play')
  const host=play.cloneNode(false),copy=play.querySelector('#story').cloneNode(true)
  host.append(copy);host.style.cssText='position:absolute;inset:0;margin:auto;z-index:400;background:#374d48'
  play.removeAttribute('id');document.body.append(host)
  copy.classList.add('ready')
  copy.querySelector('#say').dataset.unread=''
  window.stage=host
 })
 const {build}=await import('esbuild')
 const {outputFiles}=await build({entryPoints:['src/speech-fit.ts'],format:'iife',globalName:'speechProbe',write:false,bundle:true})
 await page.addScriptTag({content:outputFiles[0].text})
 for(const [width,height] of [[320,568],[390,844],[412,732],[540,900]]){
  await page.setViewportSize({width,height})
  await page.evaluate(()=>{stage.style.setProperty('--sab','18px');stage.style.setProperty('--sat','22px')})
  for(const kind of ['main','prologue','film','battle']){
   const data=await page.evaluate(async kind=>{
    const host=stage,story=host.querySelector('#story')
    host.querySelector('.fixture')?.remove();story.hidden=kind!=='main'
    const portrait=story.querySelector('.story-card img')
    let a=portrait,p=story.querySelector('#speech'),l=story.querySelector('#say')
    if(kind!=='main'){
     const wrap=document.createElement('div')
     wrap.className='fixture';wrap.style.cssText='position:absolute;inset:0;height:100%;display:block'
     if(kind==='prologue'){wrap.id='prologue';wrap.innerHTML='<button class="pg-talk" style="position:absolute"><img><b><strong>赤松景久</strong></b><span></span><small></small></button>'}
     if(kind==='battle'){wrap.id='battle';wrap.innerHTML='<button class="bt-exchange sake-exchange" data-side="left"><img><strong>赤松景久</strong><span></span></button>'}
     if(kind==='film')wrap.innerHTML='<div class="film-speech" data-actor="141" style="position:absolute"><img><div><strong>赤松景久</strong><p></p></div></div>'
     host.append(wrap)
     a=wrap.querySelector('img');a.src=portrait.src;await a.decode()
     l=wrap.querySelector('span,p')
     p=kind==='battle'?l:l.parentElement
    }
    await new Promise(r=>setTimeout(r,310))
    const {fitSpeech}=window.speechProbe
    const result=[],unit=host.clientWidth/100
    for(const count of [1,3,5]){
     const full='乡亲们已经在桥头等着我们了。'.repeat(count)
     for(const ratio of [0,.23,.63,1]){
      const split=Math.floor(ratio*full.length)
      if(kind==='prologue'&&ratio!==1)continue
      l.dataset.unread=full.slice(split);l.textContent=full.slice(0,split)
      fitSpeech(l,full)
      await Promise.resolve()
      const r=a.getBoundingClientRect(),paper=p.getBoundingClientRect()
      result.push({count,ratio,size:+(parseFloat(getComputedStyle(l).fontSize)/unit).toFixed(2),height:p.offsetHeight,bleed:+((r.bottom-paper.top)/unit).toFixed(2),top:Math.floor(r.top-host.getBoundingClientRect().top),overflow:p.scrollHeight-p.clientHeight})
     }
    }
    return result
   },kind)
   rows.push({width,height,kind,data})
   if(width===320||width===390)await shot(page,'fixture-'+kind+'-'+width)
  }
 }
 writeFileSync(out+'/fit.json',JSON.stringify(rows,null,2))
 for(const row of rows){
  assert.equal(new Set(row.data.map(d=>d.height)).size,1,'paper moved between sentences '+row.kind)
  assert.ok(row.data.find(d=>d.count===1).size>=4.48&&row.data.find(d=>d.count===5).size<4.48,'standard / overflow '+row.kind)
  for(const count of [1,3,5]){
   const v=row.data.filter(x=>x.count===count)
   assert.ok(v.every(x=>x.bleed>=4&&x.top>=0&&x.overflow<=2),JSON.stringify(row))
   assert.ok(Math.max(...v.map(x=>x.height))-Math.min(...v.map(x=>x.height))<=1,JSON.stringify(row))
  }
 }
 await page.close()
 const town=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
 town.on('pageerror',e=>errors.push(e.message))
 const main=demonstration();main.step=mainQuestCount;main.campaign.cleared=10;main.guards=0
 await town.addInitScript(({key,s})=>localStorage.setItem(key,JSON.stringify({...s,saved:Date.now()})),{key:autoSlot(),s:main})
 await town.goto(url,{timeout:100000})
 await town.waitForFunction(()=>document.querySelector('#loading')?.hidden,null,{timeout:60000})
 for(const place of ['world','city']){
  await tapPx(town,'home_to_'+place)
  await town.waitForSelector('#wipe:not([hidden])',{timeout:5000})
  await town.evaluate(()=>{for(const a of document.querySelector('#wipe').getAnimations({subtree:true})){a.pause();a.currentTime=680}})
  await shot(town,'to-'+place)
  await town.waitForSelector('#wipe[hidden]',{state:'attached'})
  await pxScreen(town,'home_'+place)
 }
 assert.deepEqual(errors,[])
 console.log(trace.length,'frames,',rows.length,'dialogue layouts, two live scene changes, no page errors')
}finally{await browser.close()}
