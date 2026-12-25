// Isolated browser check. The game entry, saves, and dist/ are never loaded.
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {openingLines,farewell,gateTalk,openingCaption} from '../src/prologue-lines.ts'

const capture=process.argv.includes('--capture')
const voice=process.argv.includes('--voice')
const fast=process.argv.includes('--fast')
const plugins=[{
 name:'test-clock',
 setup(api){
  // Only substitute the timestep in the throwaway bundle, never in src/.
  if(fast)api.onLoad({filter:/prologue\.ts$/},({path})=>({
   loader:'ts',contents:readFileSync(path,'utf8').replace(/let dt=reset\?0:.*/, 'let dt=reset?0:'+(voice?'.25':'.65'))
  }))
  if(voice)api.onLoad({filter:/audio-bank\.ts$/},()=>{
   const entries=['rice_help','rice_halt','rice_caught'].map(id=>[
    'akamatsu/ja/'+id,'data:audio/ogg;base64,'+readFileSync('src/audio/akamatsu/ja/'+id+'.ogg','base64')
   ])
   return {loader:'ts',contents:'export const bank='+JSON.stringify(Object.fromEntries(entries))}
  })
 }
}]
const entry=`
 import {prologue} from './src/prologue'
 import {View} from './src/view'
 import {start} from './src/game'
 const canvas=document.createElement('canvas')
 document.querySelector('main').append(canvas)
 const view=new View(canvas),state=start(),city=view.root.city
 city.visible=false
 window.borrowed=()=>city.parent&&city.parent!==view.scene&&city.visible&&!!city.getObjectByName('赤松御役所・御門')
 window.restored=()=>{
  const panel=city.getObjectByName('引き戸')
  return city.parent===view.scene&&!city.visible&&Math.abs(Math.abs(panel.parent.position.x)-1.015)<1e-6
 }
 window.playable=()=>{
  const count=city.children.length
  state.scene='city'
  view.draw(state,.016,false)
  return city===view.root.city&&city.visible&&count>0&&city.children.length===count
 }
 window.calls=0
 window.stages=[];window.lines=[];window.arrivalBubbles=0;window.frames=[];window.captions={}
 window.run=()=>prologue(document.querySelector('main'),()=>{calls++;return view.cityForOpening(state)})
 const obs=new MutationObserver(()=>{
   const layer=document.getElementById('prologue')
   const line=layer?.dataset.line
   if(line&&lines.at(-1)!==line)lines.push(line)
   const stage=layer?.dataset.stage
   const text=layer?.querySelector('.pg-bubble:not([hidden]),.pg-talk:not([hidden]) span,.street-talk:not([hidden])')
   if(line&&text)captions[line]=text.textContent
   if(stage)frames.push({stage,t:Number(layer.dataset.time),line,wait:layer.dataset.wait})
   if(stage&&stages.at(-1)!==stage)stages.push(stage)
   if(stage==='arrival')arrivalBubbles=Math.max(arrivalBubbles,document.querySelectorAll('.street-talk').length)
 })
 obs.observe(document.querySelector('main'),{subtree:true,attributes:true,attributeFilter:['data-stage','data-line','data-time']})
`
const result=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,write:false,
 plugins,loader:{'.css':'empty','.png':'dataurl','.mp3':'empty'},logLevel:'silent'})
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--autoplay-policy=no-user-gesture-required','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:360,height:640},hasTouch:true})
 p.setDefaultTimeout(120000)
 const errors=[]
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 await p.setContent('<!doctype html><meta charset=utf-8><main id="play"><div id="speech" hidden></div></main>')
 if(voice)await p.evaluate(light=>{
  // Exercise the real decoder on a faster animation clock. Rasterization
  // is the only part omitted in this timing test.
  if(light)for(const gl of [WebGLRenderingContext,WebGL2RenderingContext]){
   for(const op of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    if(gl.prototype[op])gl.prototype[op]=()=>{}
   }
  }
  window.takes=[]
  const play=HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play=function(...args){
   if(this.dataset.voice){
    const take={id:this.dataset.voice,start:performance.now()}
    window.takes.push(take)
    this.addEventListener('ended',()=>{take.end=performance.now()},{once:true})
   }
   return play.apply(this,args)
  }
 },fast&&!capture)
 for(const f of ['game','prologue','engine/roadside'])await p.addStyleTag({path:'src/'+f+'.css'})
 await p.addScriptTag({content:result.outputFiles[0].text})
 const start=()=>p.evaluate(()=>{window.done=window.run().catch(e=>{console.error(e.message);throw e})})
 const finish=async()=>{
  await p.evaluate(()=>window.done)
  assert.equal(await p.locator('#prologue').count(),0)
 }
 const act=key=>p.locator('#prologue [data-action="'+key+'"]')
 const read=async script=>{
  for(const [index,{id,zh}] of script.entries()){
   await p.waitForSelector('#prologue[data-line="'+id+'"][data-wait=talk]')
   assert.equal(await act('continue').locator('span').textContent(),zh)
   assert.equal(await act('continue').locator('i').textContent(),(index+1)+' / '+script.length)
   await snap(id)
   if(index===0)await p.touchscreen.tap(30,150)
   else if(index===1)await p.keyboard.press('Space')
   else await act('continue').tap()
  }
 }
 const snap=async key=>{
  if(!capture)return
  mkdirSync('.local/ui-review',{recursive:true})
  await p.screenshot({path:'.local/ui-review/pg-'+key+'.png'})
 }
 await start()
 await act('skip').tap()
 await finish()
 assert.equal(await p.evaluate(()=>calls),0)
 console.log('skip OK')
 await p.evaluate(()=>{stages.length=lines.length=frames.length=0;if(window.takes)window.takes.length=0})
 await start()
 for(const key of ['horse','capture']){
  await p.waitForSelector('#prologue[data-wait='+key+']')
  await act(key).evaluate(button=>{
   const canvas=document.querySelector('#prologue canvas')
   canvas.dispatchEvent(new PointerEvent('pointerdown',{isPrimary:true,bubbles:true}))
   button.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}))
  })
  await p.touchscreen.tap(33,504)
  await snap(key)
  assert.equal(await p.locator('#prologue').getAttribute('data-wait'),key)
  console.log(key,await act(key).boundingBox())
  await act(key).tap()
 }
 for(const [stage,at,name] of [['escort',7.11],['panorama',1],['arrival',7,'south'],['arrival',10.9,'water'],['arrival',16.4,'door'],['arrival',41.51]]){
  await p.waitForFunction(([stage,t])=>{
   const layer=document.querySelector('#prologue')
   return layer?.dataset.stage===stage&&Number(layer.dataset.time)>=t
  },[stage,at])
  if(stage!=='escort')assert.equal(await p.evaluate(()=>borrowed()),true)
  await snap(name||stage)
  if(stage==='escort')await read(farewell)
  if(stage==='panorama')assert.equal(await p.locator('.pg-narration').textContent(),openingCaption)
  if(name==='door')await read(gateTalk)
  console.log(stage,'OK')
 }
 if(process.argv.includes('--skip-gate')){
  await p.waitForFunction(()=>{
   const layer=document.querySelector('#prologue')
   if(!(Number(layer?.dataset.time)>43.4))return false
   layer.querySelector('[data-action=skip]').click()
   return true
  })
 }
 await finish()
 assert.deepEqual(await p.evaluate(()=>lines),openingLines.map(l=>l.id))
 assert.deepEqual(await p.evaluate(()=>captions),Object.fromEntries(openingLines.map(l=>[l.id,l.zh])))
 assert.deepEqual(await p.evaluate(()=>stages),['chase','escort','panorama','arrival'])
 const frames=await p.evaluate(()=>window.frames)
 for(const [stage,from,to] of [['escort',9.42,12.55],['arrival',18.36,19.53],['arrival',19.53,21.67]]){
  assert(frames.some(f=>f.stage===stage&&f.t>from&&f.t<to),'Skipped motion: '+stage+' '+from+'–'+to)
 }
 if(voice){
  const takes=await p.evaluate(()=>window.takes)
  assert.deepEqual(takes,[],'Old opening takes must not play over new dialogue')
 }
 assert.equal(await p.evaluate(()=>arrivalBubbles),3)
 assert.equal(await p.locator('.street-talk').count(),0)
 assert.equal(await p.evaluate(()=>calls),1)
 assert.equal(await p.evaluate(()=>restored()),true)
 assert.equal(await p.evaluate(()=>playable()),true)
 await snap('playable')
 assert.deepEqual(errors,[])
 console.log('prologue OK')
}finally{await b.close()}


