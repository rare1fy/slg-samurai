// node tests/quest-camera.mjs [dist/online]
import assert from 'node:assert/strict'
import {start,targetPost} from '../src/game.ts'
import {distance,posts} from '../src/design.ts'
import {questPan} from '../src/quest-camera.ts'
import {autoSlot} from '../src/saves.ts'

const close=(a,b)=>assert.ok(a&&distance(a,b)<.0001,JSON.stringify({a,b}))
const save=(step,leg,pos)=>({...start(),step,leg,pos,phase:'talk',dialogue:'',seen:['0','1',String(step)]})
const s=save(4,1,[6,16.1]),target=posts[targetPost(s)].gate
assert.equal(targetPost(s),'record')
for(const hz of [30,60,90,120]){
 const before=structuredClone(s),home=[6,16.3],pan=questPan(s,home,target)
 close(pan(s,0,home),home)
 for(let frame=1;frame<=2*hz;frame++){
  const p=pan(s,1/hz,home),time=frame/hz
  if(time>=.45&&time<=1.30)close(p,target)
  if(time>1.75)assert.equal(p,undefined)
 }
 assert.deepEqual(s,before)
}
for(const interrupt of [x=>x.step++,x=>x.leg++,x=>x.scene='city',x=>x.pos[0]+=.1,x=>x.dialogue='4']){
 const state=structuredClone(s),pan=questPan(state,state.pos,target)
 interrupt(state)
 assert.equal(pan(state,.1,state.pos),undefined)
}
const room={...s,scene:'room',land:{cursor:12},wingPos:[1,2]}
const pan=questPan(room,[4,5],[7,11])
close(pan(room,.8,[4,5]),[7,11])
room.wingPos[1]+=.1
assert.equal(pan(room,.1,[4,5]),undefined)
console.log('Quest camera timing, interruption and read-only state passed.')

// Observe the projected marker so an inert task button or an overwritten
// camera goal cannot pass on the interpolation test alone.
if(process.argv[2]){
 const {preview}=await import('vite'),{resolve}=await import('node:path')
 const {chromium}=await import('playwright-core'),{tapPx}=await import('./touch-px.mjs')
 const server=await preview({configFile:false,build:{outDir:resolve(process.argv[2])},preview:{host:'127.0.0.1',port:0}})
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
 try{
  for(const state of [save(1,0,[13.58,16.12]),s,save(26,0,[.7,-5.04])]){
   const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
   const errors=[]
   page.on('pageerror',err=>errors.push(err.message))
   await page.addInitScript(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[autoSlot(false),state])
   await page.goto(server.resolvedUrls.local[0]+'?intro=off',{waitUntil:'commit'})
   await page.waitForFunction(()=>document.getElementById('loading')?.hidden&&document.querySelector('main')?.dataset.phase==='play'&&window.PXUI?.isShown('home_quest'))
   await page.waitForTimeout(1100)
   const sample=()=>page.evaluate(()=>{
    const b=document.querySelector('#markers [data-act="令"]').getBoundingClientRect()
    const {position,step,post}=document.querySelector('main').dataset
    return {xy:[b.x+b.width/2,b.y+b.height/2],position,step,post}
   })
   const from=await sample()
   assert.equal(from.post,targetPost(state))
   await tapPx(page,'home_quest_action')
   await page.waitForFunction(()=>{
    const b=document.querySelector('#markers [data-act="令"]')?.getBoundingClientRect()
    return b&&Math.abs(b.x+b.width/2-195)<5&&Math.abs(b.y+b.height/2-422)<35
   },null,{timeout:5000})
   const peek=await sample()
   assert.ok(distance(peek.xy,from.xy)>40)
   assert.equal(peek.position,from.position)
   await page.waitForFunction(([x,y])=>{
    const b=document.querySelector('#markers [data-act="令"]')?.getBoundingClientRect()
    return b&&Math.hypot(b.x+b.width/2-x,b.y+b.height/2-y)<3
   },from.xy,{timeout:6000})
   const back=await sample()
   assert.equal(back.step,from.step)
   assert.equal(back.position,from.position)
   assert.deepEqual(errors,[])
   console.log(from.post,from.xy,peek.xy,back.xy)
   await page.close()
  }
 }finally{await browser.close();server.httpServer.closeAllConnections();server.httpServer.close()}
}
