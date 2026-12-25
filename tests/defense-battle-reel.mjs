// Run with an existing packaged story. The disposable profile starts at
// the post-rally checkpoint and receives exactly one input, "出阵".
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {existsSync,mkdirSync,statSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {demonstration} from '../src/game.ts'
import {beats,openStory} from '../src/land.ts'
import {createRoster} from '../src/battle/combat.ts'
import {autoSlot,battleSlot} from '../src/saves.ts'
import {init} from '../art/edo-ui/runtime/progression.mjs'

const input='dist/赤松奉行所-银川篇.html',original=statSync(input)
const fps=30,viewport={width:360,height:640},deviceScaleFactor=2
const deployFrames=Math.round(1.8*fps),reportFrames=2*fps
const out='.local/defense-motion/combat',take=out+'/take-'+Date.now()
const title='赤松保卫战-布阵至结算.mp4'
const movie=(existsSync(out+'/'+title)?take:out)+'/'+title
const ffmpeg=process.env.FFMPEG||(spawnSync('ffmpeg',['-version'],{windowsHide:true}).status===0?'ffmpeg':
 spawnSync('python',['-c','import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'],{encoding:'utf8',windowsHide:true}).stdout?.trim())
assert(ffmpeg,'Set FFMPEG to a local ffmpeg binary')
function encode(...args){
 const proc=spawnSync(ffmpeg,['-v','error','-nostdin',...args],{encoding:'utf8',windowsHide:true})
 if(proc.error)throw proc.error
 assert.equal(proc.status,0,proc.stderr)
 return proc.stdout
}
encode('-version')
const seed=demonstration(),roster=init(createRoster())
openStory(seed)
const cursor=beats.findIndex(b=>b.scene==='heir')
assert.ok(cursor>0)
seed.land.cursor=cursor
seed.land.done=beats.slice(0,cursor).filter(b=>b.id&&!b.part).map(b=>b.id)
seed.step+=seed.land.done.length
seed.land.rallied=true
seed.seen.push('alarm','allies')
roster.wins=[1,2,3]
assert.equal(roster.speed,1)
mkdirSync(take,{recursive:true})
let frames=0,renderer,previous,report,arrival
const chapters=[],errors=[]
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio','--autoplay-policy=no-user-gesture-required']})
try{
 const page=await browser.newPage({viewport,deviceScaleFactor,offline:true,isMobile:true,hasTouch:true})
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(({state,team,save,battle})=>{
  state.saved=Date.now()
  localStorage.setItem(save,JSON.stringify(state))
  localStorage.setItem(battle,JSON.stringify(team))
 },{state:seed,team:roster,save:autoSlot(false),battle:battleSlot()})
 await page.goto(pathToFileURL(input).href+'?intro=off&voice=off')
 await page.waitForSelector('#battle[data-phase="formation"] [data-battle="start"]:enabled')
 await page.waitForSelector('#loading',{state:'hidden'})
 renderer=await page.evaluate(async fps=>{
  await document.fonts.ready
  const stage=document.querySelector('#battle')
  const gl=stage.querySelector('canvas').getContext('webgl2')||stage.querySelector('canvas').getContext('webgl')
  const ext=gl.getExtension('WEBGL_debug_renderer_info')
  const nativeFrame=requestAnimationFrame.bind(window)
  const jobs=new Map(),birth=new WeakMap()
  let id=0,now=0
  // Hand off from the page's native startup frames. No pending gameplay
  // callback is dropped, nor is any simulation tick advanced by a screenshot.
  window.requestAnimationFrame=fn=>{jobs.set(++id,fn);return id}
  window.cancelAnimationFrame=key=>jobs.delete(key)
  const base=await new Promise(resolve=>nativeFrame(()=>nativeFrame(resolve)))
  now=base
  Object.defineProperty(performance,'now',{value:()=>now})
  window.battleFrame=(i,begin)=>{
   now=base+(i+1)*1000/fps
   if(begin)stage.querySelector('[data-battle="start"]').click()
   for(const [key,fn] of [...jobs])if(jobs.delete(key))fn(now)
   for(const a of document.getAnimations()){
    if(!birth.has(a)){
     const prior=i===0?Number(a.currentTime)||0:0
     a.pause();birth.set(a,now-prior)
    }
    a.currentTime=now-birth.get(a)
   }
   const phase=stage.dataset.phase
   return {phase,clock:stage.querySelector('.bt-time').textContent,
    arrival:!!stage.querySelector('.bt-float[data-kind="ally"]'),
    report:phase==='won'?stage.querySelector('.bt-mask').innerText:''}
  }
  return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'WebGL'
 },fps)
 console.log(renderer,take)
 const started=performance.now()
 while(frames<fps*40){
  const state=await page.evaluate(([i,begin])=>window.battleFrame(i,begin),[frames,frames===deployFrames])
  assert.deepEqual(errors,[])
  assert.notEqual(state.phase,'lost')
  if(state.phase!==chapters.at(-1)?.phase){
   chapters.push({phase:state.phase,frame:frames})
   console.log(frames,state.phase,state.clock)
  }
  if(state.arrival&&arrival===undefined)arrival=frames
  const bytes=await page.screenshot({type:'jpeg',quality:97})
  if(state.phase==='fighting')assert(!previous?.equals(bytes),'Repeated gameplay frame '+frames)
  previous=bytes
  writeFileSync(take+'/'+String(frames).padStart(4,'0')+'.jpg',bytes)
  if(++frames%90===0)console.log(frames,state.clock)
  if(state.phase==='won'&&frames-chapters.at(-1).frame===reportFrames){
   report=state.report
   break
  }
 }
 assert.deepEqual(chapters.map(c=>c.phase),['formation','fighting','won'])
 assert.equal(chapters[1].frame,deployFrames)
 assert.match(report,/首胜/)
 assert.match(report,/町田辰吉\s+[1-9]\d*/, 'Townsman did not hit')
 assert.doesNotMatch(report,/undefined|NaN/)
 assert.ok(arrival>deployFrames,'Missing townspeople reinforcement')
 const result=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),battleSlot())
 assert.deepEqual(result.wins,[1,2,3,0])
 assert.equal(result.speed,1)
 assert.equal(statSync(input).mtimeMs,original.mtimeMs,'Build changed while recording')
 console.log(frames,'frames captured in',((performance.now()-started)*.001).toFixed(2),'seconds')
}finally{await browser.close()}
encode('-framerate',String(fps),'-i',take+'/%04d.jpg','-map','0:v','-an','-c:v','libx264',
 '-crf','15','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart',movie)
const decoded=encode('-i',movie,'-map','0:v:0','-progress','pipe:1','-f','null','-')
assert.equal(Number([...decoded.matchAll(/^frame=(\d+)/gm)].at(-1)?.[1]),frames)
writeFileSync(take+'/index.json',JSON.stringify({movie,input,sourceDate:original.mtime,renderer,
 viewport,deviceScaleFactor,fps,frames,seconds:frames/fps,chapters,arrival,report},null,2))
console.log(movie,frames,'frames verified,',(frames/fps).toFixed(3),'seconds')
