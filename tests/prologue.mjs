// Isolated browser check. The game entry, saves, and dist/ are never loaded.
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {openingLines,pursuit,farewell,gateTalk} from '../src/prologue-lines.ts'

const capture=process.argv.includes('--capture')
const voice=process.argv.includes('--voice')
const fast=process.argv.includes('--fast')
const plugins=[{
 name:'test-clock',
 setup(api){
  // Only substitute the timestep in the throwaway bundle, never in src/.
  if(fast&&!voice)api.onLoad({filter:/prologue\.ts$/},({path})=>({
   loader:'ts',contents:readFileSync(path,'utf8').replace(/let dt=reset\?0:.*/, 'let dt=reset?0:.65')
  }))
  if(voice)api.onLoad({filter:/audio-bank\.ts$/},()=>{
   const entries=pursuit.map(({id})=>[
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
   if(stage)frames.push({stage,shot:layer.dataset.shot||'',t:Number(layer.dataset.time),line,wait:layer.dataset.wait})
   if(stage&&stages.at(-1)!==stage)stages.push(stage)
   if(stage==='arrival')arrivalBubbles=Math.max(arrivalBubbles,document.querySelectorAll('.street-talk').length)
 })
 obs.observe(document.querySelector('main'),{subtree:true,attributes:true,attributeFilter:['data-stage','data-shot','data-line','data-time']})
`
const result=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,write:false,
 plugins,loader:{'.css':'empty','.png':'dataurl','.mp3':'empty'},logLevel:'silent'})
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--autoplay-policy=no-user-gesture-required',...(voice?['--enable-gpu']:['--use-angle=swiftshader','--enable-unsafe-swiftshader'])]})
try{
 const p=await b.newPage({viewport:{width:360,height:640},hasTouch:true})
 p.setDefaultTimeout(120000)
 const errors=[]
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 await p.setContent('<!doctype html><meta charset=utf-8><main id="play"><div id="speech" hidden></div></main>')
 if(voice)await p.evaluate(light=>{
  // Audio tests always use real time, including with --fast. Rasterization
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
    const take={id:this.dataset.voice,language:this.dataset.language,start:performance.now()}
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
 // Verify relative shot progression rather than fixed source-timeline seconds.
 for(const [stage,shotName,name] of [['escort','押上囚车'],['arrival','入城','south'],['arrival','穿过关卡','water'],['arrival','停驾','door'],['arrival','入所']]){
  await p.waitForFunction(([stage,shotName])=>{
   const layer=document.querySelector('#prologue')
   return layer?.dataset.stage===stage&&layer.dataset.shot===shotName
  },[stage,shotName])
  if(stage!=='escort')assert.equal(await p.evaluate(()=>borrowed()),true)
  await snap(name||stage)
  if(stage==='escort')await read(farewell)
  if(name==='door')await read(gateTalk)
  console.log(stage,shotName,'OK')
 }
 if(process.argv.includes('--skip-gate')){
  await p.waitForFunction(()=>{
   const layer=document.querySelector('#prologue')
   if(!(layer?.dataset.stage==='arrival'&&layer.dataset.shot==='入所'))return false
   layer.querySelector('[data-action=skip]').click()
   return true
  })
 }
 await finish()
 assert.deepEqual(await p.evaluate(()=>lines),openingLines.map(l=>l.id))
 assert.deepEqual(await p.evaluate(()=>captions),Object.fromEntries(openingLines.map(l=>[l.id,l.zh])))
 assert.deepEqual(await p.evaluate(()=>stages),['chase','escort','arrival'])
 const frames=await p.evaluate(()=>window.frames)
 // Verify monotonic motion continuity and non-skipped walking/greeting/entering beats in each stage.
 for(const [stage,shotName] of [['escort','交代案情'],['escort','启程'],['arrival','停驾'],['arrival','核对文书'],['arrival','入所']]){
  const seg=frames.filter(f=>f.stage===stage&&f.shot===shotName)
  assert(seg.length>=2,'Skipped or empty shot: '+stage+' '+shotName)
  const times=seg.map(f=>f.t)
  for(let i=1;i<times.length;i++)assert(times[i]>=times[i-1]-1e-4,'Time went backwards in '+stage+' '+shotName)
 }
 if(voice){
  const takes=await p.evaluate(()=>window.takes)
  assert.deepEqual(takes.map(t=>t.id),pursuit.map(line=>line.id),'Expected each current chase take exactly once')
  for(const [i,take] of takes.entries()){
   assert.equal(take.language,'ja')
   assert.ok(take.end>take.start,'Interrupted recording '+take.id)
   if(i)assert.ok(take.start>=takes[i-1].end,'Overlapping recording '+take.id)
  }
 }
 assert.equal(await p.evaluate(()=>arrivalBubbles),7)
 assert.equal(await p.locator('.street-talk').count(),0)
 assert.equal(await p.evaluate(()=>calls),1)
 assert.equal(await p.evaluate(()=>restored()),true)
 assert.equal(await p.evaluate(()=>playable()),true)
 await snap('playable')
 assert.deepEqual(errors,[])
 console.log('prologue OK')
}finally{await b.close()}


