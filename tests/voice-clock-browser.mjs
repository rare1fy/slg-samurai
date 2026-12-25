// Check the bundled subtitle clock and ensure archived positional takes stay silent.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {start} from '../src/game.ts'
import {scenes} from '../src/story.ts'
import {existsSync} from 'node:fs'

const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--autoplay-policy=no-user-gesture-required','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const url=pathToFileURL(process.cwd()+'/dist/index.html').href
async function fixture(seed){
 const page=await browser.newPage({offline:true,viewport:{width:360,height:640}})
 page.setDefaultTimeout(55000)
 page.on('pageerror',e=>console.error(e.message))
 await page.addInitScript(state=>{
  if(state)localStorage.setItem('akamatsu-story-v2',JSON.stringify({...state,saved:Date.now()}))
  // Keep all scene and audio updates. Skip GPU rasterization in this test.
  for(const gl of [WebGLRenderingContext,WebGL2RenderingContext]){
   for(const op of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    if(gl.prototype[op])gl.prototype[op]=()=>{}
   }
  }
  const frame=window.requestAnimationFrame.bind(window)
  let last=performance.now(),clock=last
  window.requestAnimationFrame=fn=>frame(t=>{
   if(t>last){clock+=Math.min(135,(t-last)*3);last=t}
   fn(clock)
  })
  const play=HTMLMediaElement.prototype.play
  window.takes=[]
  HTMLMediaElement.prototype.play=function(...args){
   const id=this.dataset.voice
   if(id){
    const take={id,requested:performance.now()}
    window.takes.push(take)
    frame(()=>{take.frame=performance.now()})
    this.addEventListener('playing',()=>{take.playing=performance.now()},{once:true})
    this.addEventListener('ended',()=>{take.ended=performance.now()},{once:true})
    this.addEventListener('error',()=>{take.failed=true},{once:true})
   }
   return play.apply(this,args)
  }
 },seed)
 await page.goto(url+(seed?'?intro=off':''),{waitUntil:'domcontentloaded',timeout:90000})
 return page
}
const recorded=id=>['mp3','ogg'].some(ext=>existsSync('src/audio/akamatsu/ja/'+id+'.'+ext))
async function verify(page,ids){
 const takes=await page.evaluate(()=>window.takes)
 const expected=ids.filter(recorded)
 assert.deepEqual(takes.filter(t=>ids.includes(t.id)).map(t=>t.id),expected)
 for(let i=0;i<takes.length;i++){
  const take=takes[i],next=takes[i+1]
  assert(recorded(take.id),'Archived take leaked into new dialogue: '+take.id)
  if(!ids.includes(take.id))continue
  assert(take.playing&&take.ended&&!take.failed,JSON.stringify(takes))
  if(next)assert(take.ended<=next.requested,JSON.stringify(takes))
 }
 await page.close()
}
try{
 const opening=await fixture()
 await opening.waitForSelector('#prologue[data-wait=horse]')
 await opening.keyboard.press('Escape')
 await opening.waitForSelector('main[data-step="0"][data-phase=play][data-post=office]')
 await verify(opening,['0_0'])
 for(const step of [3,37]){
  const key=String(step)
  const page=await fixture({...start(),step,guards:1,scene:step===3?'prison':'city',dialogue:key,phase:'talk'})
  await page.waitForSelector('#story.ready[data-cue="'+key+'_0"]')
  assert.equal(await page.locator('#say').textContent(),scenes[key].lines[0][1])
  await page.waitForSelector('#story.ready[data-cue="'+key+'_1"]')
  assert.equal(await page.locator('#say').textContent(),scenes[key].lines[1][1])
  await verify(page,[key+'_0'])
 }
 console.log('Opening and automatic dialogue clocks passed. No archived voice played.')
}finally{await browser.close()}
