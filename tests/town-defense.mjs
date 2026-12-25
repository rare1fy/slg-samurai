// After: node tests/land-scenes.mjs --siege --preview
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {stories} from '../src/land-lines.ts'
import {siegeLines} from '../src/siege-lines.ts'
const fallback=process.argv.includes('--embedded')
const folder=fallback?'.local/defense-type/embedded':'.local/akamatsu-defense'
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:fallback?{width:360,height:640}:{width:405,height:720},offline:true,isMobile:true,hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 await page.addInitScript(()=>{
  let clock=500,queue=[]
  window.requestAnimationFrame=fn=>queue.push(fn)
  window.present=(seconds)=>{
   const jobs=queue
   queue=[]
   clock+=seconds*1000
   jobs.forEach(fn=>fn(clock))
  }
  // Advance poses at a known rate, drawing only the requested frames.
  for(const gl of [WebGLRenderingContext,WebGL2RenderingContext])for(const op of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
   const draw=gl.prototype[op]
   if(draw)gl.prototype[op]=function(...args){if(!window.cull)return draw.apply(this,args)}
  }
 })
 if(process.argv.includes('--capture'))await page.exposeFunction('captureBeat',
  async step=>{await page.screenshot({path:folder+'/'+step+'.png'})})
 await page.goto(pathToFileURL('dist/赤松保卫战.html').href)
 assert.deepEqual(errors,[])
 if(fallback){
  // Exercise a device without a system Kai face in a fully offline context.
  await page.addStyleTag({content:'#land-scene[data-scene=heir]{--script:"West Gate Kai",sans-serif!important}'})
  const loaded=await page.evaluate(async()=>{
   const faces=await document.fonts.load('700 18px "West Gate Kai"','守住西门！')
   return faces.length===1&&faces[0].status==='loaded'
  })
  assert(loaded,'Missing embedded Kai webfont')
 }
 await page.waitForTimeout(540)
 const [title,...beats]=stories.heir
 assert.equal(new Set(siegeLines.map(c=>c.id)).size,siegeLines.length)
 const heard=new Set()
 let exchanges=0,quiet=0
 await page.evaluate(()=>window.present(0))
 for(const [step,line,duration] of beats){
  const script=siegeLines.filter(c=>c.step===step)
  const status=await page.evaluate(async ([s,d,cues])=>{
   const stage=document.querySelector('#land-scene')
   if(!stage||stage.dataset.step!==s)return {actual:stage?.dataset.step}
   if(!stage.querySelector('.ld-page').hidden)throw Error('Old caption in '+s)
   const heard=new Set()
   let exchanges=0,quiet=0
   const pair=cues.length===2&&cues[1].at<cues[0].at+cues[0].span
   const shot=pair?(cues[1].at+cues[0].at+cues[0].span)/2:
    cues.length?cues[0].at+cues[0].span/2:.35
   const frames=Math.floor(((d||.71)-.02)/.07)
   for(let i=1;i<=frames;i++){
    window.cull=i!==Math.round(shot/.07)
    window.present(.07)
    if(!window.cull&&window.captureBeat)await window.captureBeat(s)
    const t=i*.07,active=[...stage.querySelectorAll('.siege-bubble')].filter(e=>
     !e.hidden&&Number(e.style.opacity)>.05)
    if(!active.length)quiet++
    if(active.length>2)throw Error('Crowded '+s)
    const rects=[]
    for(const b of active){
     const line=cues.find(c=>String(c.actor)===b.dataset.actor&&c.bubble===b.textContent)
     if(line&&line.bubble.length>7)throw Error('Long battle call '+s)
     if(line&&(b.dataset.side==='raiders')!==['deputy','thug'].includes(line.speaker))throw Error('Wrong faction '+s)
     if(!line||t<line.at-.01||t>line.at+line.span+.01)throw Error('Stale line '+s+' '+b.textContent)
     const r=b.getBoundingClientRect()
     if(r.height>innerWidth*.105)throw Error('Wrapped battle call '+s)
     if(!r.width||r.left<0||r.right>innerWidth||r.top<55||r.bottom>innerHeight)throw Error('Bubble clipped '+s)
     if(rects.some(a=>a.left<r.right&&a.right>r.left&&a.bottom>r.top&&a.top<r.bottom))throw Error('Overlap '+s)
     rects.push(r)
     if(Math.abs(t-line.at-line.span/2)<.08)heard.add(line.id)
    }
    if(active.length===2)exchanges++
   }
   window.cull=false
   const el=stage.querySelector('button[data-land-action="'+(d?'next':s)+'"]')
   const box=el.getBoundingClientRect()
   return {actual:stage.dataset.step,text:stage.innerText,heard:[...heard],exchanges,quiet,x:box.x+box.width/2,y:box.y+box.height/2}
  },[step,duration,script])
  assert.equal(status.actual,step)
  if(!duration)assert.ok(status.text.includes(line),status.text)
  status.heard.forEach(id=>heard.add(id))
  exchanges+=status.exchanges
  if(duration)quiet+=status.quiet
  const {width,height}=page.viewportSize()
  assert.ok(status.x>0&&status.x<width&&status.y>0&&status.y<height)
  if(step==='bind')assert(status.y>height*.79,'Prompt obscures villagers')
  console.log(step,Math.round(status.x),Math.round(status.y))
  await page.evaluate(s=>document.querySelector('#land-scene [data-land-action="'+s+'"]').click(),duration?'next':step)
 }
 assert.equal(await page.locator('#land-scene').count(),0)
 assert.deepEqual(errors,[])
 assert.equal(await page.evaluate(()=>localStorage.getItem('akamatsu-story-v2')),null)
 assert.deepEqual(heard,new Set(siegeLines.map(c=>c.id)))
 assert(exchanges>0&&quiet>0)
 console.log(title,beats.length,'beats,',heard.size,'lines,',exchanges,'overlapping and',quiet,'silent samples passed offline')
}finally{await browser.close()}
