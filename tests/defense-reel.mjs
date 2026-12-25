// From the project directory, after the standalone siege page has been built:
//   node tests/defense-reel.mjs                 full silent take
//   node tests/defense-reel.mjs --short         four two-second excerpts
//   node tests/defense-reel.mjs --probe         twelve frames to time the pipeline
//   node tests/defense-reel.mjs --bubbles       full take with an actor and speech index
// FFMPEG can point at a local binary. No browser recording, frame resampling or GPU mocks.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdirSync,writeFileSync,statSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'

const fps=24, hold=Math.round(.7*fps), viewport={width:540,height:960}
const probe=process.argv.includes('--probe'),short=process.argv.includes('--short')
const bubbles=process.argv.includes('--bubbles')
const script=bubbles?(await import('../src/siege-lines.ts')).siegeLines:[]
const mode=probe?'probe':short?'short':'full'
const input='dist/赤松保卫战.html',original=statSync(input)
const out='.local/defense-motion/'+(bubbles?'气泡-':'')+mode+'-'+Date.now()
const titles={
 order:'西门告急',intercept:'鸣锣迎敌',pursuit:'官差迎战',halt:'两巷来援',answer:'乡亲集结',
 bind:'接应乡亲',rice:'乡亲上前',timber:'木匠守门',arrest:'合力还击',counter:'赤鬼众动摇',
 breach:'冲散敌阵',flee:'西门对峙',rout:'鬼头撤走'
}
const keys=Object.keys(titles)
const excerpts=probe?['halt']:['pursuit','halt','rice','breach']
const sheets=['pursuit','halt','rice','breach','rout']
const ffmpeg=process.env.FFMPEG||(spawnSync('ffmpeg',['-version'],{windowsHide:true}).status===0?'ffmpeg':
 spawnSync('python',['-c','import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'],{encoding:'utf8',windowsHide:true}).stdout?.trim())
assert(ffmpeg,'Set FFMPEG to the path of a local ffmpeg binary')
function encode(...args){
 const command=spawnSync(ffmpeg,['-v','error','-nostdin',...args],{encoding:'utf8',windowsHide:true})
 if(command.error)throw command.error
 assert.equal(command.status,0,command.stderr)
 return command.stdout
}
encode('-version')
mkdirSync(out+'/frames',{recursive:true})
const chapters=[],errors=[]
let frame=0,started,renderer,prior
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio','--autoplay-policy=no-user-gesture-required']})
try{
 const p=await browser.newPage({viewport,offline:true,isMobile:true,hasTouch:true})
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(fps=>{
  // Advance the actual game's requestAnimationFrame and CSS clocks in lockstep.
  // All simulation, scene updates, draw calls and text stay in the packaged page.
  let id=0,tick=0,pending=new Map(),seed=438724
  Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  window.requestAnimationFrame=fn=>{pending.set(++id,fn);return id}
  window.cancelAnimationFrame=i=>pending.delete(i)
  const origin=new WeakMap()
  window.presentSiegeFrame=action=>{
   const stage=document.querySelector('#land-scene[data-scene=heir]')
   if(!stage)throw Error('Missing siege stage')
   const press=key=>{
    const button=stage.querySelector('button[data-land-action="'+key+'"]:not([hidden])')
    if(!button)throw Error('Missing control '+key)
    button.click()
   }
   if(action?.skipTo){
    for(let i=0;stage.isConnected&&stage.dataset.step!==action.skipTo&&i<15;i++){
     press(stage.querySelector('[data-land-action=next]').hidden?stage.dataset.step:'next')
    }
    if(!stage.isConnected||stage.dataset.step!==action.skipTo)throw Error('Missing '+action.skipTo)
   }else if(action?.click)press(action.click)
   const jobs=pending
   pending=new Map()
   for(const fn of jobs.values())fn(1000+tick*1000/fps)
   if(!stage.isConnected)return null
   for(const a of document.getAnimations()){
    if(!origin.has(a)){a.pause();origin.set(a,tick)}
    a.currentTime=(tick-origin.get(a)+1)*1000/fps
   }
   tick++
   const button=stage.querySelector('.ld-hit:not([hidden])')
   const speech=[...stage.querySelectorAll('.siege-bubble')].filter(el=>
    el.checkVisibility({opacityProperty:true,visibilityProperty:true})
   ).map(el=>({actor:el.dataset.actor,text:el.textContent.trim()}))
   const caption=button||stage.querySelector('.ld-page:not([hidden]) p')
   return {step:stage.dataset.step,caption:caption?.innerText.trim()||'',speech}
  }
 },fps)
 await p.goto(pathToFileURL(input).href+'?voice=off')
 assert.deepEqual(errors,[])
 renderer=await p.evaluate(async()=>{
  await document.fonts.ready
  const c=document.querySelector('#land-scene canvas')
  const gl=c.getContext('webgl2')||c.getContext('webgl')
  const ext=gl.getExtension('WEBGL_debug_renderer_info')
  return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'WebGL'
 })
 console.log(renderer,out)
 const advance=action=>p.evaluate(a=>window.presentSiegeFrame(a),action)
 async function record(state){
  if(chapters.at(-1)?.step!==state.step){
   assert(titles[state.step],state.step)
   chapters.push({step:state.step,caption:state.caption,title:titles[state.step],start:frame,end:frame,speech:[]})
   console.log(frame,(frame/fps).toFixed(3),state.step,state.caption)
  }
  // A chapter can open in silence or contain several short exchanges. Record
  // half-open frame ranges so a silent interval stays visible in index.json.
  const chapter=chapters.at(-1)
  for(const {actor,text} of state.speech){
   assert.match(actor??'',/^(0|[1-9]\d*)$/,'Missing bubble actor on frame '+frame)
   assert(text,'Empty bubble on frame '+frame)
   const last=chapter.speech.find(c=>c.end===frame&&c.actor===Number(actor)&&c.text===text)
   if(last)last.end++
   else{
    chapter.speech.push({actor:Number(actor),text,start:frame,end:frame+1})
    console.log(frame,(frame/fps).toFixed(3),'#'+actor,text)
   }
  }
  started??=performance.now()
  const bytes=await p.screenshot({type:'jpeg',quality:96})
  assert(!prior||!bytes.equals(prior),'Duplicate browser frame '+frame)
  prior=bytes
  writeFileSync(out+'/frames/'+String(frame).padStart(4,'0')+'.jpg',bytes)
  chapters.at(-1).end=++frame
 }
 if(probe||short){
  // The excerpt cuts use the game's own skip and prompted-action controls.
  for(const step of excerpts){
   await advance({skipTo:step})
   const leadIn=step==='breach'?29:16
   for(let i=0;i<leadIn;i++)await advance()
   for(let i=0;i<(probe?12:2*fps);i++){
    const state=await advance()
    assert.equal(state?.step,step)
    await record(state)
   }
  }
 }else{
  // Timed beats advance automatically. A prompt is visible for 17 presented
  // frames (708 ms) before the page receives its normal action click.
  while(frame<fps*65){
   const last=chapters.at(-1)
   const click=last&&['intercept','bind'].includes(last.step)&&frame-last.start===hold?last.step:null
   const state=await advance({click})
   if(!state)break
   await record(state)
  }
  assert.equal(await p.locator('body').getAttribute('data-result'),'done')
  for(const c of chapters.filter(c=>['intercept','bind'].includes(c.step)))assert.equal(c.end-c.start,hold)
  if(bubbles){
   assert(script.length,'Missing siege dialogue')
   for(const cue of script){
    const chapter=chapters.find(c=>c.step===cue.step)
    const mid=chapter.start+Math.round((cue.at+cue.span/2)*fps)
    assert(chapter.speech.some(c=>c.actor===cue.actor&&c.text===cue.bubble&&c.start<=mid&&mid<c.end),
     'Missing bubble at frame '+mid+' in '+cue.step+': '+cue.bubble)
   }
  }
 }
 assert.deepEqual(errors,[])
 assert.deepEqual(chapters.map(c=>c.step),probe||short?excerpts:keys)
 assert.equal(statSync(input).mtimeMs,original.mtimeMs,'Page rebuilt during capture')
 console.log((1000*frame/(performance.now()-started)).toFixed(2),'captured fps')
}finally{await browser.close()}

const meta=out+'/chapters.ffmeta',movie=out+(bubbles?'/赤松保卫战-气泡.mp4':'/赤松保卫战.mp4')
writeFileSync(meta,';FFMETADATA1\n'+chapters.map(c=>
 '[CHAPTER]\nTIMEBASE=1/'+fps+'\nSTART='+c.start+'\nEND='+c.end+'\ntitle='+c.title+'\n').join(''))
const sequence=out+'/frames/%04d.jpg'
encode('-framerate',String(fps),'-i',sequence,'-i',meta,'-map','0:v','-map_chapters','1','-an',
 '-c:v','libx264','-preset','fast','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',movie)
const decoded=encode('-i',movie,'-map','0:v:0','-progress','pipe:1','-f','null','-')
assert.equal(Number([...decoded.matchAll(/^frame=(\d+)/gm)].at(-1)?.[1]),frame,'Decoded frame count')
for(const c of chapters.filter(c=>sheets.includes(c.step))){
 // Preserve twelve consecutive frames from each footwork sample. Extract a
 // central strip for the sheet. The uncropped originals remain in frames/.
 c.sample=c.start+Math.max(0,Math.floor((c.end-c.start)*.42)-6)
 const y=['breach','rout'].includes(c.step)?240:410
 encode('-framerate',String(fps),'-start_number',String(c.sample),'-i',sequence,
  '-vf','crop=540:320:0:'+y+',tile=3x4:padding=3:color=0x192330','-frames:v','1',out+'/'+c.step+'.png')
}
writeFileSync(out+'/index.json',JSON.stringify({input,sourceDate:original.mtime,renderer,viewport,
 fps,frames:frame,seconds:frame/fps,chapters},null,2))
console.log(movie,frame,'frames verified,',(frame/fps).toFixed(3),'s')
